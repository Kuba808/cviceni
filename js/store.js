// Data jen v zařízení (localStorage). Export a import JSON.
const KEY = 'cviceni-v1';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const empty = () => ({ version: 1, settings: { band: false, hold: 20 }, done: [], measures: [] });
const num = (v, min, max) => (typeof v === 'number' && v >= min && v <= max ? v : null);

// Propustí jen známá a platná pole, ať poškozený soubor nerozbije aplikaci.
export function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== 1) throw new Error('Neznámý formát souboru');
  const out = empty();
  out.settings.band = raw.settings?.band === true;
  if ([20, 30, 40].includes(raw.settings?.hold)) out.settings.hold = raw.settings.hold;
  for (const d of Array.isArray(raw.done) ? raw.done : []) {
    if (d && DATE.test(d.date) && Number.isInteger(d.weekday) && d.weekday >= 1 && d.weekday <= 6) {
      out.done.push({ date: d.date, weekday: d.weekday, short: d.short === true });
    }
  }
  for (const m of Array.isArray(raw.measures) ? raw.measures : []) {
    if (!m || !DATE.test(m.date)) continue;
    const weight = num(m.weight, 30, 250);
    const waist = num(m.waist, 40, 200);
    if (weight !== null || waist !== null) out.measures.push({ date: m.date, weight, waist });
  }
  out.measures.sort((a, b) => b.date.localeCompare(a.date));
  return out;
}

export function load(storage = localStorage) {
  try {
    const text = storage.getItem(KEY);
    return text ? sanitize(JSON.parse(text)) : empty();
  } catch {
    return empty();
  }
}

export function save(data, storage = localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function addDone(data, entry) {
  const rest = data.done.filter((d) => !(d.date === entry.date && d.weekday === entry.weekday));
  return { ...data, done: [...rest, entry] };
}

export function addMeasure(data, entry) {
  const old = data.measures.find((m) => m.date === entry.date);
  const merged = { date: entry.date, weight: entry.weight ?? old?.weight ?? null, waist: entry.waist ?? old?.waist ?? null };
  const measures = [...data.measures.filter((m) => m.date !== entry.date), merged];
  return { ...data, measures: measures.sort((a, b) => b.date.localeCompare(a.date)) };
}

// „80,5“ i „80.5“. Prázdné = null, nesmysl nebo hodnota mimo rozsah = NaN.
export function parseNumber(text, min, max) {
  const t = text.trim().replace(',', '.');
  if (!t) return null;
  if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
  const n = Number(t);
  return n >= min && n <= max ? n : NaN;
}

const SESSION = 'cviceni-session';
export const loadSession = () => {
  try { return JSON.parse(localStorage.getItem(SESSION)); } catch { return null; }
};
export const saveSession = (s) => {
  try {
    if (s) localStorage.setItem(SESSION, JSON.stringify(s));
    else localStorage.removeItem(SESSION);
  } catch { /* bez úložiště jen nepůjde navázat po obnovení */ }
};
