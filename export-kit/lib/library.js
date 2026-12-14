// Stand-alone project: recipes come only from this folder.
//   recipe.json      the main recipe
//   recipes/*.json   recipes it calls with a `recipe` step (looked up by id)
import fs from 'node:fs';
import path from 'node:path';
import { PKG_ROOT, readJson, RecipeError } from './util.js';

/** @typedef {{ template: any, path: string, source: 'file' }} LoadedTemplate */

const recipesDir = () => path.join(PKG_ROOT, 'recipes');

/** @returns {LoadedTemplate} */
export function loadTemplate(ref) {
  if (fs.existsSync(ref) && fs.statSync(ref).isFile()) return { template: readJson(ref), path: path.resolve(ref), source: 'file' };
  const files = [path.join(PKG_ROOT, 'recipe.json')];
  if (fs.existsSync(recipesDir())) for (const n of fs.readdirSync(recipesDir())) if (n.endsWith('.json')) files.push(path.join(recipesDir(), n));
  for (const f of files) {
    try {
      const t = readJson(f);
      if (t.id === ref) return { template: t, path: f, source: 'file' };
    } catch {}
  }
  throw new RecipeError('TEMPLATE_NOT_FOUND', `recipe "${ref}" is not in this project (recipe.json, recipes/)`);
}
