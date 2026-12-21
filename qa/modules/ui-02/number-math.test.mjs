import assert from 'node:assert/strict';
import test from 'node:test';
import { dragNumber, dragPixelDelta, parseNumberText } from '../../../src/modules/ui-02/number-math.mjs';

test('parses whole decimals and scientific notation, normalizing negative zero', () => {
  for (const [raw, value] of [[' +.5 ', .5], ['-12.', -12], ['2.5e-3', .0025], ['-0.0', 0], ['001e+1', 10]]) {
    assert.deepEqual(parseNumberText(raw), { ok: true, value }, raw);
  }
});
test('rejects partial input and nondecimals', () => {
  for (const raw of ['', '  ', '+', '-', '.', '1e', '1e-', 'Infinity', 'NaN', '0xff', '0b10', '2x', '1 2', '1,5', '.4.2']) {
    assert.deepEqual(parseNumberText(raw), { ok: false, reason: 'syntax' }, raw);
  }
});
test('reports out-of-range, overflow, and noninteger text', () => {
  const limits = { min: -3, max: 3 };
  assert.deepEqual(parseNumberText('3', limits), { ok: true, value: 3 });
  for (const raw of ['-3.1', '3.1', '1e999']) assert.deepEqual(parseNumberText(raw, limits), { ok: false, reason: 'range' });
  assert.deepEqual(parseNumberText('1.1', { integer: true }), { ok: false, reason: 'integer' });
  assert.deepEqual(parseNumberText('2e0', { integer: true }), { ok: true, value: 2 });
});
test('performs repeated exact decimal motion without binary tails', () => {
  assert.equal(dragNumber(.1, .2), .3);
  assert.equal(dragNumber(.3, -.2), .1);
  assert.equal(dragNumber(1e-8, 2e-8), 3e-8);
  let n = 0;
  for (let i = 0; i < 100; i++) n = dragNumber(n, .1);
  assert.equal(n, 10);
  for (let i = 0; i < 100; i++) n = dragNumber(n, -.1);
  assert.equal(n, 0);
});
test('clamps signed changes and overflow without rounding native base precision', () => {
  const limits = { min: -.35, max: .85 };
  assert.equal(dragNumber(.8, .2, limits), .85);
  assert.equal(dragNumber(-.3, -.2, limits), -.35);
  assert.equal(dragNumber(.8, .015, limits), .815);
  assert.equal(dragNumber(Number.MAX_VALUE, Number.MAX_VALUE), Number.MAX_VALUE);
  assert.equal(dragNumber(-Number.MAX_VALUE, -Number.MAX_VALUE), -Number.MAX_VALUE);
  assert.equal(dragNumber(.8999999761581421, 0), .8999999761581421);
  assert.equal(dragNumber(.8999999761581421, .1), .9999999761581421);
});
test('rounds integral motion within integral endpoints', () => {
  assert.equal(dragNumber(1, .75, { integer: true }), 2);
  assert.equal(dragNumber(1, 10, { integer: true, max: 2.2 }), 2);
  assert.equal(dragNumber(1, -10, { integer: true, min: -2.2 }), -2);
  assert.equal(dragNumber(0, -.4, { integer: true }), 0);
  assert.throws(() => dragNumber(1, 1, { integer: true, min: .2, max: .4 }), RangeError);
  assert.throws(() => dragNumber(1, Infinity), TypeError);
});

test('pixel motion is independent of pointer event subdivision', () => {
  assert.equal(dragPixelDelta(6, .1), .075);
  assert.equal(dragPixelDelta(-2.5, .01), -.003125);
  const route = [5, 6, 4, 11, 6, 7, 9, 16];
  assert.equal(route.reduce((n, dx) => dragNumber(n, dragPixelDelta(dx, .1)), 0), .8);
  assert.equal(dragPixelDelta(80, Number.MAX_VALUE), Number.MAX_VALUE);
});
