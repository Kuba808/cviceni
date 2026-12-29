import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitize, load, save, addDone, addMeasure, parseNumber } from '../js/store.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};

test('data přežijí uložení, export a import', () => {
  const st = memory();
  let d = addDone(load(st), { date: '2026-12-29', weekday: 2, short: false });
  d = addMeasure(d, { date: '2027-01-03', weight: 80.1, waist: null });
  save(d, st);
  assert.deepEqual(load(st), d);
  assert.deepEqual(sanitize(JSON.parse(JSON.stringify(d))), d);
});

test('stejný den se nezdvojí a doplní se chybějící hodnota', () => {
  let d = load(memory());
  d = addDone(addDone(d, { date: '2026-12-29', weekday: 2, short: true }), { date: '2026-12-29', weekday: 2, short: false });
  assert.equal(d.done.length, 1);
  d = addMeasure(addMeasure(d, { date: '2027-01-03', weight: 80, waist: null }), { date: '2027-01-03', weight: null, waist: 85 });
  assert.deepEqual(d.measures, [{ date: '2027-01-03', weight: 80, waist: 85 }]);
});

test('import odmítne cizí soubor a vyhodí neplatné položky', () => {
  assert.throws(() => sanitize({}));
  assert.throws(() => sanitize(null));
  const d = sanitize({ version: 1, done: [{ date: 'x', weekday: 2 }, null], measures: [{ date: '2027-01-03', weight: '<b>' }] });
  assert.deepEqual([d.done, d.measures], [[], []]);
});

test('poškozené úložiště nespadne', () => {
  assert.equal(load({ getItem: () => '{oops' }).done.length, 0);
});

test('čísla s čárkou i tečkou', () => {
  assert.equal(parseNumber('80,5', 30, 250), 80.5);
  assert.equal(parseNumber(' 80.5 ', 30, 250), 80.5);
  assert.equal(parseNumber('', 30, 250), null);
  assert.ok(Number.isNaN(parseNumber('7a', 30, 250)));
  assert.ok(Number.isNaN(parseNumber('805', 30, 250)));
});
