import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession, completeSet, startHold, skipRest, skipExercise, goBack, tick, secondsLeft, isValidSession } from '../js/session.js';

const make = (ids = ['B1', 'B2', 'B3'], sets = 2) => createSession({ date: '2026-12-29', weekday: 2, ids, sets, short: false, hold: 20, now: 0 });

test('celý trénink: 3 cviky po 2 sériích', () => {
  let s = make();
  const seen = [];
  while (s.phase !== 'done') {
    seen.push(`${s.ids[s.i]}/${s.set}`);
    s = completeSet(s, 0);
    if (s.phase === 'rest') s = skipRest(s);
  }
  assert.deepEqual(seen, ['B1/1', 'B1/2', 'B2/1', 'B2/2', 'B3/1', 'B3/2']);
});

test('pauza trvá 45 s podle času, ne podle tiků', () => {
  const s = completeSet(make(), 1000);
  assert.equal(secondsLeft(s, 1000), 45);
  assert.equal(tick(s, 45999).phase, 'rest');
  assert.equal(tick(s, 46000).phase, 'work');
  assert.equal(tick(s, 46000).set, 2);
});

test('výdrž: příprava, strana 1, vystřídání, strana 2, pauza', () => {
  let s = startHold(make(['A3', 'A1']), 0);
  assert.equal(s.phase, 'ready');
  s = tick(s, 5000);
  assert.deepEqual([s.phase, s.side], ['hold', 1]);
  s = tick(s, 25000);
  assert.deepEqual([s.phase, s.side], ['switch', 1]);
  s = tick(s, 30000);
  assert.deepEqual([s.phase, s.side], ['hold', 2]);
  s = tick(s, 50000);
  assert.deepEqual([s.phase, s.set, s.side], ['rest', 2, 1]);
});

test('po dlouhém uspání dožene všechny fáze', () => {
  const s = tick(startHold(make(['A3', 'A1']), 0), 600000);
  assert.deepEqual([s.phase, s.set], ['work', 2]);
});

test('výdrž na konci tréninku skončí', () => {
  assert.equal(tick(startHold(make(['A3'], 1), 0), 50000).phase, 'done');
});

test('zpět a přeskočení cviku', () => {
  let s = skipExercise(make());
  assert.deepEqual([s.i, s.set], [1, 1]);
  s = goBack(s);
  assert.deepEqual([s.i, s.set], [0, 2]);
  s = goBack(goBack(s));
  assert.deepEqual([s.i, s.set], [0, 1]);
  assert.equal(skipExercise({ ...make(), i: 2 }).phase, 'done');
  assert.equal(goBack({ ...startHold(make(['A3']), 0), set: 2 }).set, 2);
});

test('zpět z pauzy vrátí právě dokončenou sérii', () => {
  const s = goBack(completeSet(make(), 0));
  assert.deepEqual([s.phase, s.i, s.set], ['work', 0, 1]);
});

test('poškozený uložený trénink se odmítne', () => {
  assert.ok(isValidSession(make()));
  assert.ok(!isValidSession(null));
  assert.ok(!isValidSession({ ...make(), ids: ['X'] }));
  assert.ok(!isValidSession({ ...make(), set: 9 }));
});
