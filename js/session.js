// Průběh tréninku jako čisté funkce. Čas je vždy absolutní (endsAt),
// takže odpočet sedí i po uspání telefonu nebo obnovení stránky.
import { EXERCISES, READY_SECONDS, REST_SECONDS, SWITCH_SECONDS } from './plan.js';

export function createSession({ date, weekday, ids, sets, short, hold = 20, now }) {
  return { date, weekday, ids, sets, short, hold, startedAt: now, i: 0, set: 1, side: 1, phase: 'work', endsAt: null };
}

const next = (s) => {
  if (s.set < s.sets) return { i: s.i, set: s.set + 1 };
  if (s.i < s.ids.length - 1) return { i: s.i + 1, set: 1 };
  return null;
};

// Dokončená série: pauza (už ukazuje na další sérii), nebo konec.
export function completeSet(s, now) {
  const n = next(s);
  if (!n) return { ...s, phase: 'done', endsAt: null };
  return { ...s, ...n, side: 1, phase: 'rest', endsAt: now + REST_SECONDS * 1000 };
}

export function startHold(s, now) {
  return { ...s, side: 1, phase: 'ready', endsAt: now + READY_SECONDS * 1000 };
}

export function skipRest(s) {
  return { ...s, phase: 'work', side: 1, endsAt: null };
}

export function skipExercise(s) {
  if (s.i >= s.ids.length - 1) return { ...s, phase: 'done', endsAt: null };
  return { ...s, i: s.i + 1, set: 1, side: 1, phase: 'work', endsAt: null };
}

export function goBack(s) {
  // Z rozběhnuté výdrže jen na začátek téže série.
  if (['ready', 'hold', 'switch'].includes(s.phase)) return skipRest(s);
  if (s.set > 1) return { ...skipRest(s), set: s.set - 1 };
  if (s.i > 0) return { ...skipRest(s), i: s.i - 1, set: s.sets };
  return skipRest(s);
}

// Posune stav, pokud odpočet doběhl. Navazuje na předchozí endsAt,
// takže po probuzení dožene i několik fází najednou.
export function tick(s, now) {
  while (s.endsAt !== null && now >= s.endsAt) {
    const at = s.endsAt;
    if (s.phase === 'rest') s = skipRest(s);
    else if (s.phase === 'ready') s = { ...s, phase: 'hold', endsAt: at + s.hold * 1000 };
    else if (s.phase === 'switch') s = { ...s, side: 2, phase: 'hold', endsAt: at + s.hold * 1000 };
    else if (s.phase === 'hold' && s.side === 1) s = { ...s, phase: 'switch', endsAt: at + SWITCH_SECONDS * 1000 };
    else s = completeSet(s, at);
  }
  return s;
}

export function secondsLeft(s, now) {
  return s.endsAt === null ? 0 : Math.max(0, Math.ceil((s.endsAt - now) / 1000));
}

export function isValidSession(s) {
  return !!s && Array.isArray(s.ids) && s.ids.length > 0 && s.ids.every((id) => EXERCISES[id])
    && s.i >= 0 && s.i < s.ids.length && s.set >= 1 && s.set <= s.sets
    && ['work', 'ready', 'hold', 'switch', 'rest'].includes(s.phase);
}
