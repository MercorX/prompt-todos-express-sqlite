var VALID_PRIORITIES = ['low', 'medium', 'high'];

/**
 * Parse and validate a priority value.
 * Returns the priority string, 'medium' if empty, or null if invalid.
 */
function parsePriority(value) {
  if (!value || value === '') return 'medium';
  if (VALID_PRIORITIES.indexOf(value) === -1) return null;
  return value;
}

/**
 * Parse and validate a due_date value (YYYY-MM-DD).
 * Returns null if empty, false if malformed, or the date string if valid.
 */
function parseDueDate(value) {
  if (!value || value === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  var d = new Date(value + 'T00:00:00Z');
  if (isNaN(d.getTime())) return false;
  // Verify the date round-trips (rejects values like 2024-02-30)
  var iso = d.toISOString().slice(0, 10);
  if (iso !== value) return false;
  return value;
}

module.exports = { parsePriority, parseDueDate, VALID_PRIORITIES };
