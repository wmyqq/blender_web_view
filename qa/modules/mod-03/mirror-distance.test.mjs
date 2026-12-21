import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mirrorDistanceDragMax } from '../../../src/modules/mod-03/mirror-distance.mjs';

test('Mirror distance uses the nominal drag ceiling up to and including 1', () => {
  for (const value of [0, -0, Number.MIN_VALUE, 0.95, 1]) {
    assert.equal(mirrorDistanceDragMax(value), 1);
  }
});

test('loaded Mirror distance expands the soft ceiling at inclusive 1/2/5 steps', () => {
  for (const [value, expected] of [
    [1 + Number.EPSILON, 2], [1.25, 2], [2, 2], [2.1, 5],
    [5, 5], [5.01, 10], [10, 10], [10.01, 20],
    [20, 20], [20.01, 50], [50, 50], [50.01, 100], [100, 100],
  ]) {
    const ceiling = mirrorDistanceDragMax(value);
    assert.equal(ceiling, expected);
    assert.ok(ceiling >= value && ceiling <= 100);
  }
});

test('invalid values use the nominal ceiling and finite overflow is capped', () => {
  for (const value of [undefined, null, '', '1.25', [], true, -1, NaN, Infinity, -Infinity]) {
    assert.equal(mirrorDistanceDragMax(value), 1);
  }
  for (const value of [100.01, Number.MAX_VALUE]) {
    assert.equal(mirrorDistanceDragMax(value), 100);
  }
});
