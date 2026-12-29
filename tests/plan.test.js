import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, dayPlan, dateKey, setsFor, weekKeys } from '../js/plan.js';

test('každý den má správné cviky, s gumou i bez', () => {
  const withBand = [[], ['A1', 'C1', 'A3'], ['B1', 'B2', 'B3'], ['C1', 'C2', 'C3'], ['A1', 'A2', 'A3'], ['B1', 'B2', 'B3'], ['C1', 'C2', 'C3']];
  const without = [[], ['A1', 'C1n', 'A3'], ['B1', 'B2', 'B3'], ['C1n', 'C2n', 'C3'], ['A1', 'A2', 'A3'], ['B1', 'B2', 'B3'], ['C1n', 'C2n', 'C3']];
  for (let d = 0; d < 7; d++) {
    assert.deepEqual(dayPlan(d, true).ids, withBand[d]);
    assert.deepEqual(dayPlan(d, false).ids, without[d]);
  }
});

test('do 4. 1. 2027 dvě série, od 5. 1. tři, krátká verze jedna', () => {
  assert.equal(setsFor('2026-12-29'), 2);
  assert.equal(setsFor('2027-01-04'), 2);
  assert.equal(setsFor('2027-01-05'), 3);
  assert.equal(setsFor('2027-01-05', true), 1);
});

test('den se mění o místní půlnoci', () => {
  assert.equal(dateKey(new Date(2027, 0, 4, 23, 59, 59)), '2027-01-04');
  assert.equal(dateKey(new Date(2027, 0, 5, 0, 0, 0)), '2027-01-05');
});

test('týden začíná pondělím a jde přes konec roku', () => {
  const week = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];
  assert.deepEqual(weekKeys('2026-12-29'), week);
  assert.deepEqual(weekKeys('2027-01-03'), week);
  assert.equal(weekKeys('2027-01-04')[0], '2027-01-04');
});

test('tlaky a tahy jsou při třech sériích vyrovnané', () => {
  const all = [1, 2, 3, 4, 5, 6].flatMap((d) => dayPlan(d, true).ids);
  const n = (...ids) => all.filter((id) => ids.includes(id)).length * 3;
  assert.equal(n('A1', 'A2'), 9);
  assert.equal(n('C1'), 9);
});

test('11 cviků má úplné texty a video', () => {
  const list = Object.values(EXERCISES);
  assert.equal(list.length, 11);
  assert.equal(new Set(list.map((e) => e.video.id)).size, 11);
  for (const e of list) {
    assert.match(e.video.id, /^[\w-]{11}$/);
    assert.ok(e.video.end - e.video.start > 5);
    assert.equal(e.steps.length, 3);
    assert.ok(e.mistakes.length && e.easier && e.harder && e.amount && e.video.author);
  }
});
