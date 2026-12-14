#!/usr/bin/env node
// Run this project's recipe once and print the result as JSON on stdout (progress goes to stderr).
//
//   node run.mjs                                  run with the default inputs
//   node run.mjs --input keyword=shoes            set an input (repeatable)
//   node run.mjs --inputs '{"keyword":"shoes"}'   inputs as JSON (or --inputs @inputs.json)
//   node run.mjs --headless                       no window (then a login / captcha cannot be handed to you)
//   node run.mjs --out result.json                also write the data to a file
//   node run.mjs --help
import fs from 'node:fs';
import { MAIN_RECIPE, parseArgs, inputsFrom, exitCodeFor, print } from './lib/project.js';

const o = parseArgs(process.argv.slice(2), ['input']);
if (o.help) {
  const tpl = JSON.parse(fs.readFileSync(MAIN_RECIPE, 'utf8'));
  const inputs = Object.entries(tpl.inputs || {}).map(([k, d]) => `  ${k}${d.default !== undefined ? ` (default: ${JSON.stringify(d.default)})` : d.required === false ? ' (optional)' : ' (required)'}${d.description ? ` — ${d.description}` : ''}`);
  process.stderr.write(`${tpl.title || tpl.id}\n\nusage: node run.mjs [--input key=value]... [--inputs JSON|@file] [--profile site/account] [--headless] [--keep-open] [--no-handoff] [--out file] [--quiet]\n\ninputs:\n${inputs.join('\n') || '  (none)'}\n`);
  process.exit(0);
}

const { Runner } = await import('./lib/engine.js');
const { RecipeError, log } = await import('./lib/util.js');
const { loadTemplate } = await import('./lib/library.js');
if (o.quiet) log.quiet = true;

try {
  const runner = new Runner({
    loaded: loadTemplate(MAIN_RECIPE),
    inputs: await inputsFrom(o, RecipeError),
    profile: typeof o.profile === 'string' ? o.profile : undefined,
    headless: o.headless === true,
    keepOpen: o['keep-open'] === true,
    handoff: o['no-handoff'] ? 'never' : 'auto',
    onAsk: 'default', // a breakpoint uses its default answer here; without one the run fails at that step
  });
  const res = await runner.run();
  if (res.status === 'success' && typeof o.out === 'string') fs.writeFileSync(o.out, JSON.stringify(res.output, null, 2) + '\n');
  print({ status: res.status, output: res.output ?? null, error: res.error ?? null, runDir: res.runDir, dossier: res.dossier ?? null });
  process.exitCode = res.status === 'success' ? 0 : exitCodeFor(res.error?.code) || 1;
} catch (e) {
  print({ status: 'failed', output: null, error: { code: e.code || 'ERROR', message: String(e.message || e) } });
  process.exitCode = exitCodeFor(e.code) || 1;
}
