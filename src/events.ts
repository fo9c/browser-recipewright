/**
 * Run data format v1: the event stream every run writes to runs/<id>/events.jsonl.
 *
 * This is the one contract between the executor and any viewer plugin. Plugins are separate programs that
 * only READ these files; the executor never depends on a plugin being present. See docs/run-data-format.md.
 *
 * Rules the writer keeps (and readers may rely on):
 *  - one JSON object per line, appended in order, each line ends with "\n";
 *  - every event has the envelope { v, seq, t, ms, type } (seq starts at 1 and has no gaps);
 *  - the first event is "run.start", the last one (if the process was not killed) is "run.end";
 *  - a run that stops at a breakpoint ends with "run.pause" instead; when the agent answers, the same file
 *    continues with "run.resume" (seq and ms carry on), and the run later ends with "run.end" as usual;
 *  - new event types and new fields may be added within v1: readers must ignore what they do not know.
 */
import fs from 'node:fs';
import path from 'node:path';

export const RUN_FORMAT = 'recipewright.run';
export const RUN_FORMAT_VERSION = 1;
export const EVENTS_FILE = 'events.jsonl';

export interface RunEvent {
  v: number;
  seq: number;
  t: string;
  ms: number;
  type: string;
  [k: string]: any;
}

export type EventListener = (e: RunEvent) => void;

/** Process-wide listeners: the in-process hook a future live viewer (e.g. a local SSE server) can attach to. */
const globalListeners = new Set<EventListener>();
export function onRunEvent(fn: EventListener): () => void {
  globalListeners.add(fn);
  return () => globalListeners.delete(fn);
}

/** Appends events to events.jsonl. Never throws: a viewer problem must never break a run. */
export class RunEvents {
  readonly file: string;
  private seq = 0;
  private t0 = Date.now();
  private listeners = new Set<EventListener>();
  private broken = false;
  constructor(runDir: string, opts: { append?: boolean } = {}) {
    this.file = path.join(runDir, EVENTS_FILE);
    try {
      if (opts.append && fs.existsSync(this.file)) {
        // continuing a paused run: keep numbering and the time origin of the existing stream
        const prev = readEvents(runDir);
        const last = prev[prev.length - 1];
        if (last) {
          this.seq = last.seq;
          this.t0 = Date.parse(prev[0].t);
        }
      } else fs.writeFileSync(this.file, '');
    } catch {
      this.broken = true;
    }
  }
  subscribe(fn: EventListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emit(type: string, data: Record<string, any> = {}): RunEvent {
    const now = Date.now();
    if (this.seq === 0) this.t0 = now;
    const e: RunEvent = { v: RUN_FORMAT_VERSION, seq: ++this.seq, t: new Date(now).toISOString(), ms: now - this.t0, type, ...stripEnvelope(data) };
    if (!this.broken) {
      try {
        fs.appendFileSync(this.file, JSON.stringify(e) + '\n');
      } catch {
        this.broken = true;
      }
    }
    for (const fn of [...this.listeners, ...globalListeners]) {
      try {
        fn(e);
      } catch {}
    }
    return e;
  }
}

function stripEnvelope(d: Record<string, any>) {
  const { v, seq, t, ms, type, ...rest } = d;
  return rest;
}

/** A short, JSON-safe preview of extracted data for "data" events (the full data stays in output.json). */
export function preview(value: any, maxItems = 3, maxChars = 400): any {
  const one = (x: any) => {
    const s = JSON.stringify(x ?? null);
    if (s.length <= maxChars) return x ?? null;
    return { _truncated: s.slice(0, maxChars) };
  };
  if (Array.isArray(value)) return value.slice(-maxItems).map(one);
  return one(value);
}

/** A compact outline of the template's steps, so a viewer can draw the whole recipe before it runs. */
export function stepOutline(steps: any[], prefix = ''): any[] {
  return (steps || []).map((s) => {
    const p = prefix ? `${prefix}.${s.id}` : s.id;
    const node: any = { id: s.id, path: p, action: s.action };
    if (s.description) node.description = s.description;
    if (s.optional) node.optional = true;
    if (s.action === 'recipe') node.recipe = s.recipe;
    if (s.action === 'forEach' || s.action === 'while') node.loop = true;
    const kids: Record<string, any[]> = {};
    for (const k of ['steps', 'do', 'then', 'else']) if (Array.isArray(s[k])) kids[k] = stepOutline(s[k], s.action === 'forEach' || s.action === 'while' ? `${p}[*]` : p);
    if (Object.keys(kids).length) node.children = kids;
    return node;
  });
}

// ---------------- reading & checking (for plugins, tests and `check-run`) ----------------

/** Read events.jsonl. A last line without "\n" is still being written and is skipped. */
export function readEvents(runDir: string): RunEvent[] {
  const f = path.join(runDir, EVENTS_FILE);
  if (!fs.existsSync(f)) return [];
  const text = fs.readFileSync(f, 'utf8');
  const lines = text.split('\n');
  lines.pop(); // "" after the final newline, or an unfinished line
  return lines.filter(Boolean).map((l) => JSON.parse(l));
}

// Checking a run dir against the format (zod schemas, `check-run`) lives in run-check.ts, so the run-time core
// (and exported stand-alone projects) do not need zod.
