// Stand-alone project: the recipes in this folder were fully validated by `browser-recipewright export`,
// so the run-time check is skipped here (that keeps the big schema library, zod, out of this project).
// To change a recipe, edit it in the full browser-recipewright and export again.

/** @returns {{ ok: boolean, errors: any[], warnings: any[] }} */
export function validateTemplate(_tpl) {
  return { ok: true, errors: [], warnings: [] };
}
