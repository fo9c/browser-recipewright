/**
 * Checking a run dir against run data format v1 (`check-run`, `schema --run-events`, tests).
 * Kept apart from events.ts so the run-time core does not load zod.
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { RUN_FORMAT, RUN_FORMAT_VERSION, readEvents, type RunEvent } from './events.js';

const ISO = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'ISO date-time');
const Envelope = z.looseObject({
  v: z.literal(RUN_FORMAT_VERSION),
  seq: z.number().int().min(1),
  t: ISO,
  ms: z.number().int().min(0),
  type: z.string().regex(/^[a-z][a-zA-Z]*(\.[a-z][a-zA-Z]*)*$/),
});
const Err = z.looseObject({ code: z.string(), message: z.string() });
const StepStatus = z.enum(['ok', 'failed', 'soft-failed', 'skipped', 'paused']);

/** Payload schemas of the event types defined in v1. Unknown types are allowed (forward compatible). */
export const EVENT_SCHEMAS: Record<string, z.ZodTypeAny> = {
  'run.start': z.looseObject({ runId: z.string(), templateId: z.string(), templateVersion: z.string(), steps: z.array(z.any()) }),
  'run.end': z.looseObject({ status: z.enum(['success', 'failed']), durationMs: z.number(), error: Err.nullable().optional() }),
  'step.start': z.looseObject({ step: z.number().int(), path: z.string(), stepId: z.string(), action: z.string() }),
  'step.retry': z.looseObject({ step: z.number().int(), path: z.string(), attempt: z.number().int(), error: Err }),
  'step.end': z.looseObject({ step: z.number().int(), path: z.string(), stepId: z.string(), action: z.string(), status: StepStatus, durationMs: z.number() }),
  'loop.iteration': z.looseObject({ path: z.string(), index: z.number().int().min(0) }),
  data: z.looseObject({ path: z.string(), mode: z.enum(['save', 'append', 'collect']), added: z.number().int().min(0) }),
  'page.navigated': z.looseObject({ url: z.string() }),
  'page.viewport': z.looseObject({ width: z.number(), height: z.number() }),
  'pointer.move': z.looseObject({ x: z.number(), y: z.number() }),
  'pointer.click': z.looseObject({ x: z.number(), y: z.number() }),
  'pointer.wheel': z.looseObject({ dy: z.number() }),
  'key.type': z.looseObject({ chars: z.number().int().min(0) }),
  'handoff.start': z.looseObject({ reason: z.string(), code: z.string() }),
  'handoff.end': z.looseObject({ waitedMs: z.number(), resolved: z.boolean() }),
  artifact: z.looseObject({ path: z.string(), kind: z.string() }),
  // a JS dialog (alert / confirm / prompt / beforeunload) popped up and was answered by the dialogs policy (additive)
  dialog: z.looseObject({ dialogType: z.string(), message: z.string(), action: z.enum(['accept', 'dismiss']) }),
  // breakpoints (added in v1, additive): the agent decides something in the middle of a run
  'ask.start': z.looseObject({ step: z.number().int(), path: z.string(), stepId: z.string(), question: z.string(), answerType: z.string() }),
  'ask.answered': z.looseObject({ step: z.number().int(), path: z.string(), stepId: z.string(), source: z.enum(['agent', 'default']) }),
  'run.pause': z.looseObject({ path: z.string(), stepId: z.string(), reason: z.literal('ask') }),
  'run.resume': z.looseObject({ path: z.string() }),
  // fragments: a recipe step runs another recipe inside this run; its steps follow with paths "<path>.<stepId>"
  'recipe.enter': z.looseObject({ path: z.string(), recipeId: z.string(), recipeVersion: z.string() }),
};

export interface RunCheck {
  ok: boolean;
  format: string | null;
  events: number;
  finished: boolean;
  errors: string[];
  warnings: string[];
}

/** Check a run directory against the run data format. Used by `browser-recipewright check-run` and tests. */
export function checkRunDir(runDir: string): RunCheck {
  const errors: string[] = [];
  const warnings: string[] = [];
  const res = (format: string | null, events: number, finished: boolean): RunCheck => ({ ok: errors.length === 0, format, events, finished, errors, warnings });
  const runFile = path.join(runDir, 'run.json');
  if (!fs.existsSync(runFile)) {
    errors.push('run.json is missing (not a run directory)');
    return res(null, 0, false);
  }
  let run: any;
  try {
    run = JSON.parse(fs.readFileSync(runFile, 'utf8'));
  } catch (e: any) {
    errors.push(`run.json is not valid JSON: ${e.message}`);
    return res(null, 0, false);
  }
  const format = run.format ? `${run.format.name}/${run.format.version}` : null;
  if (!run.format) {
    warnings.push('run.json has no "format": a run from before v1. Readers should fall back to steps.jsonl.');
    return res(null, 0, run.status !== 'running');
  }
  if (run.format.name !== RUN_FORMAT) errors.push(`run.json format.name is "${run.format.name}", expected "${RUN_FORMAT}"`);
  if (run.format.version !== RUN_FORMAT_VERSION) warnings.push(`run.json format.version is ${run.format.version}; this checker knows v${RUN_FORMAT_VERSION}`);
  for (const k of ['runId', 'templateId', 'status', 'startedAt']) if (run[k] == null) errors.push(`run.json: "${k}" is missing`);
  if (!fs.existsSync(path.join(runDir, 'steps.jsonl'))) errors.push('steps.jsonl is missing');

  let events: RunEvent[] = [];
  try {
    events = readEvents(runDir);
  } catch (e: any) {
    errors.push(`events.jsonl has a line that is not JSON: ${e.message}`);
    return res(format, 0, false);
  }
  if (!events.length) errors.push('events.jsonl is missing or empty');
  const openSteps = new Map<number, string>();
  events.forEach((e, i) => {
    const where = `events.jsonl line ${i + 1}`;
    const env = Envelope.safeParse(e);
    if (!env.success) {
      errors.push(`${where}: ${env.error.issues.map((x) => `${x.path.join('.') || '(root)'} ${x.message}`).join('; ')}`);
      return;
    }
    if (e.seq !== i + 1) errors.push(`${where}: seq is ${e.seq}, expected ${i + 1}`);
    if (i > 0 && e.ms < events[i - 1].ms) errors.push(`${where}: ms goes backwards`);
    const sch = EVENT_SCHEMAS[e.type];
    if (sch) {
      const p = sch.safeParse(e);
      if (!p.success) errors.push(`${where} (${e.type}): ${p.error.issues.map((x) => `${x.path.join('.')} ${x.message}`).join('; ')}`);
    }
    if (e.type === 'step.start') openSteps.set(e.step, e.path);
    if (e.type === 'step.end') {
      if (!openSteps.has(e.step) && e.stepId !== '_login-check') warnings.push(`${where}: step.end for step ${e.step} without a step.start`);
      openSteps.delete(e.step);
    }
  });
  if (events.length && events[0].type !== 'run.start') errors.push('the first event must be "run.start"');
  const finished = events.length > 0 && events[events.length - 1].type === 'run.end';
  const paused = events.length > 0 && events[events.length - 1].type === 'run.pause';
  if (run.status === 'paused' && !paused) warnings.push('run.json says "paused" but the last event is not "run.pause"');
  if (!finished && !paused && run.status !== 'running') warnings.push('no "run.end" event: the process was probably killed');
  if ((finished || paused) && openSteps.size) warnings.push(`${openSteps.size} step(s) started but never ended: ${[...openSteps.values()].slice(0, 5).join(', ')}`);
  return res(format, events.length, finished);
}

/** JSON Schema of one events.jsonl line, for plugins written in other languages (schema/run-events.v1.json). */
export function buildRunEventsJsonSchema(): any {
  const conv = (sch: z.ZodTypeAny) => {
    const j = z.toJSONSchema(sch, { unrepresentable: 'any', io: 'input' }) as any;
    delete j.$schema;
    return j;
  };
  const known = Object.keys(EVENT_SCHEMAS);
  const defs: Record<string, any> = { envelope: conv(Envelope) };
  for (const [type, sch] of Object.entries(EVENT_SCHEMAS)) defs[type] = { ...conv(sch), properties: { ...conv(sch).properties, type: { const: type } } };
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://raw.githubusercontent.com/fo9c/browser-recipewright/main/schema/run-events.v1.json',
    title: `browser-recipewright run event (${RUN_FORMAT} v${RUN_FORMAT_VERSION}), one line of events.jsonl`,
    description: 'Every line matches the envelope. Lines whose "type" is listed also match that type. Unknown types and extra fields are allowed: ignore them.',
    allOf: [
      { $ref: '#/$defs/envelope' },
      ...known.map((t) => ({ if: { properties: { type: { const: t } }, required: ['type'] }, then: { $ref: `#/$defs/${t}` } })),
    ],
    $defs: defs,
  };
}
