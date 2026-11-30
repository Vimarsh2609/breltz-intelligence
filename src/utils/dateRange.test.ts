import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPresetDateRange,
  formatDateRangeSummary,
  formatDisplayDate,
  validateCustomDateRange,
} from './dateRange';

test('buildPresetDateRange computes accurate 7-day, 30-day, QTD, and YTD windows', () => {
  const ref = new Date(2026, 10, 27); // 27 Nov 2026

  const seven = buildPresetDateRange('last-7d', ref);
  assert.equal(seven.startDate, '2026-11-21');
  assert.equal(seven.endDate, '2026-11-27');

  const thirty = buildPresetDateRange('last-30d', ref);
  assert.equal(thirty.startDate, '2026-10-29');
  assert.equal(thirty.endDate, '2026-11-27');

  const qtd = buildPresetDateRange('qtd', ref);
  assert.equal(qtd.startDate, '2026-10-01');
  assert.equal(qtd.endDate, '2026-11-27');

  const ytd = buildPresetDateRange('ytd', ref);
  assert.equal(ytd.startDate, '2026-01-01');
  assert.equal(ytd.endDate, '2026-11-27');
});

test('validateCustomDateRange rejects inverted or invalid dates', () => {
  const inverted = validateCustomDateRange('2026-11-20', '2026-11-10');
  assert.equal(inverted.valid, false);

  const invalidCalendar = validateCustomDateRange('2026-02-30', '2026-03-05');
  assert.equal(invalidCalendar.valid, false);

  const valid = validateCustomDateRange('2026-10-01', '2026-11-27');
  assert.equal(valid.valid, true);
  if (valid.valid) {
    assert.equal(valid.selection.presetId, 'custom');
    assert.equal(formatDateRangeSummary(valid.selection), '01 Oct 2026 – 27 Nov 2026');
  }
});

test('formatDisplayDate formats ISO strings cleanly', () => {
  assert.equal(formatDisplayDate('2026-04-05'), '05 Apr 2026');
});

test('validateCustomDateRange rejects out-of-coverage windows and surfaces partial overlap warnings', () => {
  const outOfRange = validateCustomDateRange('2024-01-01', '2024-01-31');
  assert.equal(outOfRange.valid, false);
  if (!outOfRange.valid) {
    assert.ok(outOfRange.error.includes('2025-12-01'));
  }

  const partial = validateCustomDateRange('2026-10-01', '2026-11-27');
  assert.equal(partial.valid, true);
  if (partial.valid) {
    assert.ok(Boolean(partial.coverageWarning));
  }

  const exactInside = validateCustomDateRange('2026-09-01', '2026-11-26');
  assert.equal(exactInside.valid, true);
  if (exactInside.valid) {
    assert.equal(exactInside.coverageWarning, undefined);
  }
});

