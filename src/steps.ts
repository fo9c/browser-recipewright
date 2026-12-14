/** Small helpers about the shape of a step tree, shared by the validator and the engine (no zod here). */

/** Names of all list variables filled by `appendTo` anywhere in the steps. */
export function appendTargets(steps: any[], acc = new Set<string>()): Set<string> {
  for (const s of steps || []) {
    if (s.appendTo) acc.add(typeof s.appendTo === 'string' ? s.appendTo : s.appendTo.var);
    for (const k of ['do', 'then', 'else', 'steps']) if (Array.isArray(s[k])) appendTargets(s[k], acc);
  }
  return acc;
}
