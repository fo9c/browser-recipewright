// Shared by run.mjs and login.mjs: keep every file this project writes inside its own data/ folder.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// logins (profiles/), run records (runs/), browser sessions: all under data/ (override with BROWSER_RECIPEWRIGHT_HOME)
if (!process.env.BROWSER_RECIPEWRIGHT_HOME) process.env.BROWSER_RECIPEWRIGHT_HOME = path.join(PROJECT_ROOT, 'data');

export const MAIN_RECIPE = path.join(PROJECT_ROOT, 'recipe.json');

/** Tiny argument parser: --flag, --key value, --key=value; repeatable keys collect into arrays. */
export function parseArgs(argv, repeatable = []) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    let [k, v] = a.slice(2).split(/=(.*)/s, 2);
    if (v === undefined) v = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    if (repeatable.includes(k)) (o[k] ||= []).push(v);
    else o[k] = v;
  }
  return o;
}

/** --inputs '{"k":"v"}' or --inputs @file.json, plus --input k=v (repeatable). */
export async function inputsFrom(o, RecipeError) {
  const fs = await import('node:fs');
  let base = {};
  if (typeof o.inputs === 'string') {
    try {
      base = JSON.parse(o.inputs.startsWith('@') ? fs.readFileSync(o.inputs.slice(1), 'utf8') : o.inputs);
    } catch (e) {
      throw new RecipeError('INPUT_INVALID', `--inputs must be JSON or @file.json: ${e.message}`);
    }
  }
  for (const p of o.input || []) {
    const i = String(p).indexOf('=');
    if (i < 1) throw new RecipeError('INPUT_INVALID', `--input expects key=value, got "${p}"`);
    base[p.slice(0, i)] = p.slice(i + 1);
  }
  return base;
}

/** 0 ok · 1 the recipe failed on the page · 2 bad input · 3 needs a human (login, captcha) or the browser failed */
export function exitCodeFor(code) {
  if (!code) return 0;
  if (['LOGIN_REQUIRED', 'CHALLENGE_DETECTED', 'HANDOFF_REQUIRED', 'BROWSER_ERROR'].includes(code)) return 3;
  if (['INPUT_INVALID', 'TEMPLATE_INVALID', 'TEMPLATE_NOT_FOUND'].includes(code)) return 2;
  return 1;
}

export function print(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n');
}
