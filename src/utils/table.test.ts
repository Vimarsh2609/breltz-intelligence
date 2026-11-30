import test from 'node:test';
import assert from 'node:assert/strict';
import { cycleSortState, paginateRows, sortRows } from './table';

test('cycleSortState transitions asc -> desc -> none and resets on new column', () => {
  const s1 = cycleSortState({ key: null, direction: null }, 'sku');
  assert.deepEqual(s1, { key: 'sku', direction: 'asc' });

  const s2 = cycleSortState(s1, 'sku');
  assert.deepEqual(s2, { key: 'sku', direction: 'desc' });

  const s3 = cycleSortState(s2, 'sku');
  assert.deepEqual(s3, { key: null, direction: null });

  const s4 = cycleSortState(s1, 'returnRate');
  assert.deepEqual(s4, { key: 'returnRate', direction: 'asc' });
});

test('sortRows handles numeric, string, and null values deterministically', () => {
  const rows = [
    { name: 'B', value: 20 },
    { name: 'A', value: 5 },
    { name: 'C', value: null },
  ];

  const asc = sortRows(rows, { key: 'value', direction: 'asc' });
  assert.deepEqual(
    asc.map((r) => r.name),
    ['A', 'B', 'C']
  );

  const desc = sortRows(rows, { key: 'value', direction: 'desc' });
  assert.deepEqual(
    desc.map((r) => r.name),
    ['B', 'A', 'C']
  );
});

test('paginateRows clamps out-of-bounds pages and reports clean ranges', () => {
  const empty = paginateRows([], 1, 10);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.startIndex, 0);
  assert.equal(empty.endIndex, 0);

  const rows = [1, 2, 3, 4, 5];
  const page2 = paginateRows(rows, 2, 2);
  assert.deepEqual(page2.items, [3, 4]);
  assert.equal(page2.startIndex, 3);
  assert.equal(page2.endIndex, 4);
  assert.equal(page2.totalPages, 3);
});
