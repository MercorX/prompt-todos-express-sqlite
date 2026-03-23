var assert = require('assert');
var { parsePriority, parseDueDate, VALID_PRIORITIES } = require('../lib/validate');

// --- parsePriority ---

// Valid explicit values
VALID_PRIORITIES.forEach(function(p) {
  assert.strictEqual(parsePriority(p), p, 'should accept priority: ' + p);
});

// Empty / missing defaults to 'medium'
assert.strictEqual(parsePriority(''), 'medium', 'empty string should default to medium');
assert.strictEqual(parsePriority(undefined), 'medium', 'undefined should default to medium');
assert.strictEqual(parsePriority(null), 'medium', 'null should default to medium');

// Invalid values return null
assert.strictEqual(parsePriority('urgent'), null, '"urgent" should be invalid');
assert.strictEqual(parsePriority('HIGH'), null, 'case-sensitive: "HIGH" should be invalid');
assert.strictEqual(parsePriority(' high'), null, 'leading space should be invalid');

// --- parseDueDate ---

// Empty / missing returns null (no due date)
assert.strictEqual(parseDueDate(''), null, 'empty string should return null');
assert.strictEqual(parseDueDate(undefined), null, 'undefined should return null');
assert.strictEqual(parseDueDate(null), null, 'null should return null');

// Valid dates return the string unchanged
assert.strictEqual(parseDueDate('2024-06-15'), '2024-06-15', 'valid date should round-trip');
assert.strictEqual(parseDueDate('2000-01-01'), '2000-01-01', 'valid date should round-trip');

// Wrong format returns false
assert.strictEqual(parseDueDate('15-06-2024'), false, 'DD-MM-YYYY should be invalid');
assert.strictEqual(parseDueDate('2024/06/15'), false, 'slash separator should be invalid');
assert.strictEqual(parseDueDate('2024-6-15'), false, 'single-digit month should be invalid');
assert.strictEqual(parseDueDate('not-a-date'), false, 'non-date string should be invalid');

// Logically impossible dates return false
assert.strictEqual(parseDueDate('2024-02-30'), false, 'Feb 30 should be invalid');
assert.strictEqual(parseDueDate('2024-13-01'), false, 'month 13 should be invalid');

console.log('All validation tests passed.');
