/**
 * `export`: turn one recipe into a small stand-alone project that another skill can carry around.
 *
 * The project holds the recipe (plus any recipes it calls and page scripts it runs), the run-time core of this
 * tool (the same engine, browser launcher and human-like input, copied from dist/), and two entry points:
 * run.mjs (run once, print JSON) and login.mjs (log in by hand once). Its only dependency is patchright.
 *
 * What is left out: the CLI, batch / multi-account runs, task journals, heal / patch, usage reminders,
 * import-login, the schema validator (zod; the recipe is validated here, before export) and the template library.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PKG_ROOT, RecipeError, ensureDir, writeJson, readJson, safeName } from './util.js';
import { loadTemplate, type LoadedTemplate } from './library.js';
import { validateTemplate, type Issue } from './validate.js';
import { resolveRecipe, checkRecipeCalls } from './flow.js';
import { loadScripts } from './scripts.js';

/** Where the kit (entry points, lite replacements for library / validate / usage) lives in this package. */
export const kitDir = () => path.join(PKG_ROOT, 'export-kit');
const distDir = () => path.join(PKG_ROOT, 'dist');

/** dist modules the entry points import directly; everything they import is followed from here. */
const ROOTS = ['engine.js', 'browser.js', 'render.js', 'conditions.js', 'locator.js', 'util.js'];
/** dist modules replaced by a small file from the kit (they would pull in zod or the user's library). */
const REPLACED = ['library.js', 'validate.js', 'usage.js'];
/** The only packages the exported project may import. */
const ALLOWED_PACKAGES = new Set(['patchright']);

export interface ExportOptions {
  out?: string;
  force?: boolean;
  name?: string;
}

export interface ExportResult {
  status: 'ok';
  dir: string;
  recipe: string;
  recipes: string[];
  scripts: string[];
  lib: string[];
  files: number;
  bytes: number;
  warnings: string[];
  next: string[];
}

function walkSteps(steps: any[], fn: (s: any) => void) {
  for (const s of steps || []) {
    if (!s || typeof s !== 'object') continue;
    fn(s);
    for (const k of ['do', 'then', 'else', 'steps']) if (Array.isArray(s[k])) walkSteps(s[k], fn);
  }
}

/** Relative imports and package imports of one compiled module. */
export function importsOf(code: string): { local: string[]; packages: string[] } {
  const local = new Set<string>();
  const packages = new Set<string>();
  const re = /(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;
  for (const m of code.matchAll(re)) {
    const spec = m[1] || m[2] || m[3];
    if (spec.startsWith('./')) local.add(spec.slice(2));
    else if (!spec.startsWith('node:')) packages.add(spec.split('/')[0].startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);
  }
  return { local: [...local], packages: [...packages] };
}

/** The dist modules the exported project needs: ROOTS and what they import, with REPLACED taken from the kit. */
export function runtimeFiles(): { name: string; from: string }[] {
  const out = new Map<string, string>();
  const queue = [...ROOTS];
  while (queue.length) {
    const name = queue.shift()!;
    if (out.has(name)) continue;
    const from = REPLACED.includes(name) ? path.join(kitDir(), 'lib', name) : path.join(distDir(), name);
    if (!fs.existsSync(from)) throw new RecipeError('EXPORT_FAILED', `missing ${from}${from.startsWith(distDir()) ? ' (run npm run build first)' : ''}`);
    out.set(name, from);
    const { local, packages } = importsOf(fs.readFileSync(from, 'utf8'));
    const bad = packages.filter((p) => !ALLOWED_PACKAGES.has(p));
    if (bad.length) throw new RecipeError('EXPORT_FAILED', `${name} imports ${bad.join(', ')}; the stand-alone runtime may only use ${[...ALLOWED_PACKAGES].join(', ')}`);
    queue.push(...local);
  }
  return [...out].map(([name, from]) => ({ name, from })).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Collect the recipe and every recipe it calls. `recipe` steps are rewritten to call by id, because the
 * exported project looks recipes up by id in its recipes/ folder.
 */
function collectRecipes(main: LoadedTemplate) {
  const subs = new Map<string, { file: string; template: any }>();
  const usedNames = new Set<string>();
  const rewrite = (tpl: any, fromPath: string): any => {
    const copy = JSON.parse(JSON.stringify(tpl));
    walkSteps(copy.steps, (s) => {
      if (s.action !== 'recipe') return;
      if (typeof s.recipe !== 'string' || s.recipe.includes('{{')) {
        throw new RecipeError('EXPORT_FAILED', `step "${s.id}" calls a recipe chosen at run time (${JSON.stringify(s.recipe)}); only fixed recipe references can be exported`);
      }
      const sub = resolveRecipe(s.recipe, fromPath);
      const id = sub.template.id;
      if (id === main.template.id) throw new RecipeError('EXPORT_FAILED', `step "${s.id}" calls the main recipe itself`);
      if (!subs.has(id)) {
        let file = safeName(id.replace(/\//g, '__')) + '.json';
        for (let i = 2; usedNames.has(file); i++) file = `${safeName(id.replace(/\//g, '__'))}-${i}.json`;
        usedNames.add(file);
        subs.set(id, { file, template: null });
        subs.get(id)!.template = rewrite(sub.template, sub.path);
      }
      s.recipe = id;
    });
    return copy;
  };
  const recipe = rewrite(main.template, main.path);
  return { recipe, subs };
}

function readme(tpl: any, o: { name: string; recipes: string[]; scripts: string[]; asks: string[]; hasLogin: boolean }) {
  const inputs = Object.entries<any>(tpl.inputs || {});
  const inputRows = inputs.length
    ? ['| input | type | default | description |', '| --- | --- | --- | --- |', ...inputs.map(([k, d]) => `| \`${k}\` | ${d.type || 'string'} | ${d.default !== undefined ? '`' + JSON.stringify(d.default) + '`' : d.required === false ? '(optional)' : '**required**'} | ${(d.description || '').replace(/\|/g, '\\|')} |`)]
    : ['This recipe takes no inputs.'];
  const example = inputs.length ? ` --input ${inputs[0][0]}=...` : '';
  return `# ${o.name}

${tpl.title || tpl.id}${tpl.description ? `\n\n${tpl.description}` : ''}

A stand-alone browser task exported by [browser-recipewright](https://github.com/fo9c/browser-recipewright) from recipe \`${tpl.id}\` (version ${tpl.version}).
It opens a real Chrome, does the steps in \`recipe.json\` with human-like mouse and keyboard input, and prints the result as JSON.

## Use

\`\`\`bash
npm install            # only dependency: patchright (uses the Chrome already installed on this computer)
${o.hasLogin ? 'node login.mjs         # first time only: log in by hand in the window that opens\n' : ''}node run.mjs${example}
\`\`\`

stdout is one JSON object; progress goes to stderr:

\`\`\`json
{ "status": "success", "output": "…the data…", "error": null, "runDir": "data/runs/…", "dossier": null }
\`\`\`

Exit codes: \`0\` success · \`1\` a step failed on the page · \`2\` bad input · \`3\` needs a human (login, captcha) or the browser failed.

Options: \`--input key=value\` (repeatable) · \`--inputs '{"k":"v"}'\` or \`--inputs @file.json\` · \`--headless\` · \`--keep-open\` · \`--no-handoff\` · \`--profile site/account\` · \`--out result.json\` · \`--quiet\` · \`--help\`.

## Inputs

${inputRows.join('\n')}

## When it fails

Every run is recorded in \`data/runs/<run id>/\`: \`steps.jsonl\` (each step, which locator matched, timing), a screenshot of the failing step,
and \`dossier.md\` (what failed, the page at that moment, hints). The JSON on stdout names the failing step in \`error\` and points to \`dossier\`.
An agent can read the dossier, fix the recipe in the full browser-recipewright, and export again.

## What is in here

| path | what |
| --- | --- |
| \`recipe.json\` | the recipe (already validated) |
${o.recipes.length ? `| \`recipes/\` | recipes it calls: ${o.recipes.map((r) => `\`${r}\``).join(', ')} |\n` : ''}${o.scripts.length ? `| \`scripts/\` | whitelisted page scripts it runs: ${o.scripts.map((s) => `\`${s}\``).join(', ')} |\n` : ''}| \`run.mjs\` | run once, print JSON |
| \`login.mjs\` | open the browser profile to log in by hand |
| \`lib/\` | the run-time core of browser-recipewright (engine, browser launcher, human-like input, step records), readable JavaScript |
| \`data/\` | created on first run: logins (\`profiles/\`) and run records (\`runs/\`). Keep it out of git |
${o.asks.length ? `\n## Breakpoints\n\nThis recipe has ask steps (${o.asks.map((a) => `\`${a}\``).join(', ')}). Here they always take their default answer; a breakpoint without a default fails the run.\n` : ''}
Left out on purpose (use the full tool for these): batch and multi-account runs, breakpoints that wait for an agent, task journals, heal / patch, usage reminders, import-login, recipe editing and validation.

Licensed Apache-2.0 (the files in \`lib/\` come from browser-recipewright, see https://github.com/fo9c/browser-recipewright).
`;
}

/** Size of the exported files (not node_modules/ or data/, which belong to the user of the project). */
function dirSize(dir: string, top = true): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const n of fs.readdirSync(dir)) {
    if (top && (n === 'node_modules' || n === 'data')) continue;
    const p = path.join(dir, n);
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      const r = dirSize(p, false);
      files += r.files;
      bytes += r.bytes;
    } else {
      files++;
      bytes += st.size;
    }
  }
  return { files, bytes };
}

export function exportProject(ref: string, opts: ExportOptions = {}): ExportResult {
  const main = loadTemplate(ref);
  const tpl = main.template;
  const v = validateTemplate(tpl);
  const calls = checkRecipeCalls(tpl, main.path);
  const errors: Issue[] = [...v.errors, ...calls.filter((i) => i.level === 'error')];
  if (errors.length) {
    throw new RecipeError('TEMPLATE_INVALID', `recipe has ${errors.length} error(s), fix them before exporting (browser-recipewright validate ${main.path}): ${errors.slice(0, 3).map((e) => `${e.path}: ${e.message}`).join('; ')}`);
  }
  const warnings: string[] = [...v.warnings, ...calls.filter((i) => i.level === 'warning')].map((w) => `${w.path}: ${w.message}`);

  const name = opts.name || safeName(String(tpl.id).replace(/\//g, '-')).toLowerCase();
  const dir = path.resolve(opts.out || name);
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) {
    if (!opts.force) throw new RecipeError('EXPORT_FAILED', `${dir} is not empty; choose another --out or pass --force to overwrite the exported files`);
  }

  const { recipe, subs } = collectRecipes(main);
  const all = [recipe, ...[...subs.values()].map((s) => s.template)];

  // page scripts (runScript) and breakpoints (ask), across all recipes
  const scriptNames = new Set<string>();
  const asks: string[] = [];
  for (const t of all) {
    walkSteps(t.steps, (s) => {
      if (s.action === 'runScript' && typeof s.script === 'string') scriptNames.add(s.script);
      if (s.action === 'ask') {
        asks.push(`${t.id}:${s.id}`);
        if (s.default === undefined) warnings.push(`${t.id} step "${s.id}" is a breakpoint without a default: in the exported project it fails the run`);
      }
    });
  }
  const lib = runtimeFiles();

  // write the project (only the files we own; data/ and node_modules/ are left alone)
  ensureDir(dir);
  for (const old of ['lib', 'recipes', 'scripts']) fs.rmSync(path.join(dir, old), { recursive: true, force: true });
  writeJson(path.join(dir, 'recipe.json'), recipe);
  for (const { file, template } of subs.values()) writeJson(path.join(dir, 'recipes', file), template);
  if (scriptNames.size) {
    const known = loadScripts();
    const manifest: Record<string, any> = {};
    for (const s of scriptNames) {
      const e = known[s];
      if (!e) throw new RecipeError('EXPORT_FAILED', `page script "${s}" is not in any whitelist manifest`);
      ensureDir(path.join(dir, 'scripts'));
      fs.copyFileSync(path.join(e.dir, e.file), path.join(dir, 'scripts', e.file));
      const { dir: _d, ...entry } = e;
      manifest[s] = entry;
    }
    writeJson(path.join(dir, 'scripts', 'manifest.json'), { scripts: manifest });
  }
  ensureDir(path.join(dir, 'lib'));
  for (const f of lib) fs.copyFileSync(f.from, path.join(dir, 'lib', f.name));
  fs.copyFileSync(path.join(kitDir(), 'lib', 'project.js'), path.join(dir, 'lib', 'project.js'));
  for (const f of ['run.mjs', 'login.mjs']) fs.copyFileSync(path.join(kitDir(), f), path.join(dir, f));
  fs.copyFileSync(path.join(kitDir(), 'gitignore.txt'), path.join(dir, '.gitignore'));

  const pkg = readJson(path.join(PKG_ROOT, 'package.json'));
  // pin the exact patchright this tool runs with: the engine uses patchright-only call shapes (isolated-world
  // evaluate) that a newer patchright can change, and the exported project should behave like the tool did
  let patchright = String(pkg.dependencies.patchright).replace(/^[\^~]/, '');
  try {
    patchright = readJson(path.join(path.dirname(createRequire(import.meta.url).resolve('patchright/package.json')), 'package.json')).version;
  } catch {}
  writeJson(path.join(dir, 'package.json'), {
    name,
    version: tpl.version || '0.1.0',
    private: true,
    description: tpl.title || tpl.id,
    type: 'module',
    license: 'Apache-2.0',
    engines: pkg.engines,
    scripts: { start: 'node run.mjs', login: 'node login.mjs' },
    dependencies: { patchright },
    recipewright: { exportedFrom: tpl.id, recipeVersion: tpl.version, toolVersion: pkg.version, exportedAt: new Date().toISOString() },
  });
  const hasLogin = !!(tpl.account?.loginUrl || tpl.account?.loginCheck || tpl.account?.checkUrl);
  fs.writeFileSync(path.join(dir, 'README.md'), readme(tpl, { name, recipes: [...subs.keys()], scripts: [...scriptNames], asks, hasLogin }));
  fs.copyFileSync(path.join(PKG_ROOT, 'LICENSE'), path.join(dir, 'LICENSE'));

  const size = dirSize(dir);
  const rel = path.relative(process.cwd(), dir) || '.';
  return {
    status: 'ok', dir, recipe: tpl.id, recipes: [...subs.keys()], scripts: [...scriptNames], lib: [...lib.map((f) => f.name), 'project.js'],
    files: size.files, bytes: size.bytes, warnings,
    next: [`cd ${rel}`, 'npm install', ...(hasLogin ? ['node login.mjs'] : []), 'node run.mjs --help', 'node run.mjs'],
  };
}
