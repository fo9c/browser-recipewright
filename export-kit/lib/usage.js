// Stand-alone project: no usage counting or reminders (those belong to the full tool's batch mode).
export function recordUsage(_profile, _items) {}

/** Items a run returned: array length, 1 for any other non-empty output, 0 when it failed. */
export function itemsOf(status, output) {
  if (status !== 'success' || output == null) return 0;
  return Array.isArray(output) ? output.length : 1;
}
