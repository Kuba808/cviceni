import { EXERCISES, HOLD_OPTIONS, SAFETY, BAND_SAFETY, DAY_NAMES, dayPlan, dateKey, parseKey, setsFor, weekKeys } from './plan.js';
import * as S from './session.js';
import * as store from './store.js';
import { createVideo } from './video.js';

const view = document.getElementById('view');
const live = document.getElementById('live');
let data = store.load();
let short = false;
let cleanup = () => {};

// Jen při vývoji: ?den=2027-01-05 předstírá jiné datum.
const fake = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('den');
const todayKey = () => (/^\d{4}-\d{2}-\d{2}$/.test(fake || '') ? fake : dateKey(new Date()));

// ---------- pomocné ----------
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
const fmtDate = (key, opts = { day: 'numeric', month: 'numeric' }) => parseKey(key).toLocaleDateString('cs-CZ', opts);
const fmtNum = (n) => (n === null ? '–' : n.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }));
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const plural = (n) => (n === 1 ? '1 série' : `${n} série`);
const watchUrl = (v) => `https://www.youtube.com/watch?v=${v.id}&t=${Math.floor(v.start)}s`;

function commit(next) {
  data = next;
  if (!store.save(data)) alert('Data se nepodařilo uložit. Prohlížeč nejspíš blokuje úložiště.');
}

// ---------- zvuk a displej ----------
let audio = null;
function unlockAudio() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch { /* bez zvuku */ }
}
function beep(times = 2) {
  if (!audio || audio.state !== 'running') return;
  for (let i = 0; i < times; i++) {
    const t = audio.currentTime + i * 0.25;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}
let wake = null;
async function keepAwake(on) {
  try {
    if (on && !document.hidden) wake = await navigator.wakeLock.request('screen');
    else { await wake?.release(); wake = null; }
  } catch { /* nepodporováno */ }
}

// ---------- společné části ----------
function videoBlock() {
  const frame = h('div', { class: 'frame' });
  const msg = h('div', { class: 'video-msg' });
  const pause = h('button', { class: 'plain', type: 'button', onclick: () => player.toggle() }, 'Pauza');
  const slow = h('button', {
    class: 'plain', type: 'button', 'aria-pressed': 'false', onclick: () => {
      const on = slow.getAttribute('aria-pressed') !== 'true';
      slow.setAttribute('aria-pressed', String(on));
      player.slow(on);
    },
  }, 'Zpomalit');
  const credit = h('a', { target: '_blank', rel: 'noopener' });
  const player = createVideo(frame, (state) => {
    const bad = state === 'error';
    msg.hidden = !bad && state !== 'loading';
    msg.textContent = bad ? 'Video se nenačetlo. Cvič podle pokynů níže.' : 'Načítám video…';
    pause.textContent = state === 'paused' ? 'Přehrát' : 'Pauza';
    pause.disabled = slow.disabled = bad;
  });
  return {
    el: h('div', {}, h('div', { class: 'video' }, frame, msg), h('div', { class: 'video-bar' }, pause, slow, credit)),
    show(ex) {
      credit.href = watchUrl(ex.video);
      credit.textContent = `Video: ${ex.video.author}`;
      player.show(ex.video);
    },
    destroy: () => player.destroy(),
  };
}

const stepsList = (ex) => h('ol', { class: 'steps' }, ex.steps.map((s) => h('li', {}, s)));

const details = (ex) => [
  h('div', {}, h('h2', {}, 'Časté chyby'), h('p', {}, `${ex.mistakes.map((m, i) => (i ? lower(m) : m)).join(', ')}.`)),
  h('div', {}, h('h2', {}, 'Lehčí varianta'), h('p', {}, ex.easier)),
  h('div', {}, h('h2', {}, 'Těžší varianta'), h('p', {}, ex.harder)),
  h('p', { class: 'warn' }, SAFETY),
  ex.band && h('p', { class: 'warn' }, BAND_SAFETY),
];

const exerciseRow = (id) => {
  const ex = EXERCISES[id];
  return h('li', {}, h('a', { class: 'row', href: `#cvik-${id}` },
    h('img', { class: 'thumb', src: `https://i.ytimg.com/vi/${ex.video.id}/mq2.jpg`, alt: '', onerror: (e) => e.target.removeAttribute('src') }),
    h('div', {}, h('strong', {}, ex.name), h('span', { class: 'sub' }, ex.amount, ex.note ? ` ${ex.note}` : ''))));
};

const toggle = (label, hint, checked, onchange) => h('label', { class: 'switch' },
  h('span', {}, label, h('small', {}, hint)),
  h('input', { type: 'checkbox', role: 'switch', checked, onchange: (e) => onchange(e.target.checked) }));

const bandToggle = () => toggle('Mám gumu', 'Bez ní se ukážou náhradní cviky', data.settings.band, (on) => {
  commit({ ...data, settings: { ...data.settings, band: on } });
  render(false);
});

// ---------- obrazovky ----------
function dayScreen(weekday) {
  const today = todayKey();
  const isToday = parseKey(today).getDay() === weekday;
  const plan = dayPlan(weekday, data.settings.band);
  const heading = isToday
    ? h('p', { class: 'sub' }, `Dnes, ${fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}`)
    : h('p', { class: 'sub' }, `${plan.name}${plan.ids.length ? ', dá se odcvičit i dnes' : ''}`);

  if (!plan.ids.length) {
    return h('div', { class: 'stack' }, h('header', {}, heading, h('h1', {}, 'Volno')),
      h('p', {}, 'V neděli se necvičí. Hodí se procházka.'),
      h('p', {}, 'Ráno si změř pas v úrovni pupku a zapiš ho k váze.'),
      h('a', { class: 'btn main', href: '#mereni' }, 'Zapsat měření'));
  }
  const sets = setsFor(today, short);
  const finished = data.done.some((d) => d.date === today && d.weekday === weekday);
  const saved = resumable();
  return h('div', { class: 'stack' },
    h('header', {}, heading, h('h1', {}, plan.title)),
    finished && h('p', { class: 'done-note' }, 'Hotovo. Dnešní cvičení máš za sebou.'),
    h('ul', { class: 'list' }, plan.ids.map(exerciseRow)),
    saved && h('a', { class: 'btn main', href: '#cviceni' }, 'Pokračovat v rozcvičeném'),
    h('button', { class: saved ? 'btn' : 'main', type: 'button', style: 'width:100%', onclick: () => begin(plan) },
      `${finished ? 'Cvičit znovu' : 'Začít'}, ${plural(sets)}${short ? '' : ' od každého'}`),
    toggle('Krátká verze', 'Jedna série od každého cviku', short, (on) => { short = on; render(false); }),
    plan.usesBand && bandToggle());
}

function weekScreen() {
  const today = todayKey();
  const keys = weekKeys(today);
  return h('div', { class: 'stack' },
    h('header', {}, h('h1', {}, 'Týden'), h('p', { class: 'sub' }, `${fmtDate(keys[0])} – ${fmtDate(keys[6])}`)),
    h('ul', { class: 'list' }, keys.map((key) => {
      const plan = dayPlan(parseKey(key).getDay(), data.settings.band);
      const done = data.done.some((d) => d.weekday === plan.weekday && keys.includes(d.date));
      return h('li', { class: key === today && 'today' }, h('a', { class: 'row', href: `#den-${plan.weekday}` },
        h('div', {}, h('strong', {}, plan.name, key === today ? ' (dnes)' : ''),
          h('span', { class: 'sub' }, plan.ids.map((id) => EXERCISES[id].name).join(', ') || 'Volno nebo procházka')),
        done && h('span', { class: 'mark' }, 'Hotovo')));
    })),
    bandToggle(),
    h('ul', { class: 'list' },
      h('li', {}, h('a', { class: 'row', href: '#cviky' }, h('strong', {}, 'Všechny cviky s videi'))),
      h('li', {}, h('a', { class: 'row', href: '#pripominky' }, h('strong', {}, 'Připomínky v kalendáři')))));
}

const remindersScreen = () => h('div', { class: 'stack' },
  h('a', { class: 'link', href: '#tyden' }, 'Zpět na týden'),
  h('header', {}, h('h1', {}, 'Připomínky'), h('p', { class: 'sub' }, 'Upozornění pošle kalendář v telefonu, i když je aplikace zavřená.')),
  h('div', {}, h('h2', {}, 'Cvičení a měření'), h('p', {}, 'Pondělí až sobota v 11:30, v neděli v 8:00 změřit pas a váhu.')),
  h('a', { class: 'btn main', href: 'pripominky-cviceni.ics' }, 'Přidat cvičení'),
  h('div', {}, h('h2', {}, 'Chůze po obědě'), h('p', {}, 'Pondělí až pátek ve 12:15.')),
  h('a', { class: 'btn', style: 'display:block', href: 'pripominky-chuze.ics' }, 'Přidat chůzi'),
  h('p', { class: 'sub' }, 'Čas změníš přímo v kalendáři. U opakované události zvol úpravu všech budoucích. Přidávej jen jednou, jinak se události můžou zdvojit.'));

const libraryScreen = () => h('div', { class: 'stack' },
  h('a', { class: 'link', href: '#tyden' }, 'Zpět na týden'),
  h('h1', {}, 'Všechny cviky'),
  h('ul', { class: 'list' }, Object.keys(EXERCISES).map(exerciseRow)));

function exerciseScreen(id) {
  const ex = EXERCISES[id];
  const video = videoBlock();
  video.show(ex);
  cleanup = () => video.destroy();
  return h('div', { class: 'stack' },
    h('button', { class: 'plain', type: 'button', onclick: () => (history.length > 1 ? history.back() : (location.hash = '#dnes')) }, 'Zpět'),
    h('header', {}, h('h1', {}, ex.name), h('p', { class: 'sub' }, ex.amount, ex.note ? ` ${ex.note}` : '',
      ex.replaces ? `, náhrada za ${EXERCISES[ex.replaces].name.toLowerCase()}` : '')),
    video.el, stepsList(ex), details(ex));
}

// ---------- trénink ----------
function resumable() {
  const s = store.loadSession();
  // Rozcvičené starší než 3 hodiny už nenabízet.
  return S.isValidSession(s) && Date.now() - s.startedAt < 3 * 3600e3 ? s : null;
}

function begin(plan) {
  unlockAudio();
  store.saveSession(S.createSession({
    date: todayKey(), weekday: plan.weekday, ids: plan.ids, sets: setsFor(todayKey(), short), short, hold: data.settings.hold, now: Date.now(),
  }));
  location.hash = '#cviceni';
}

function trainingScreen() {
  let s = resumable();
  if (!s) { location.replace('#dnes'); return h('div'); }

  const video = videoBlock();
  const progress = h('span', { class: 'sub' });
  const name = h('h1');
  const setText = h('span');
  const big = h('p', { class: 'big' });
  const extra = h('div');
  const main = h('button', { class: 'main', type: 'button', onclick: () => press() });
  const back = h('button', { class: 'plain', type: 'button', onclick: () => update(S.goBack(s)) }, 'Zpět');
  const skip = h('button', { class: 'plain', type: 'button', onclick: () => update(S.skipExercise(s)) }, 'Přeskočit cvik');
  const sheet = h('dialog', { onclick: (e) => e.target === sheet && sheet.close() });
  const more = h('button', { class: 'plain', type: 'button', onclick: () => {
    const ex = EXERCISES[s.ids[s.i]];
    sheet.replaceChildren(h('div', { class: 'stack' }, h('h1', {}, ex.name), stepsList(ex), details(ex),
      h('button', { class: 'main', type: 'button', onclick: () => sheet.close() }, 'Zavřít')));
    sheet.showModal();
    sheet.scrollTop = 0;
  } }, 'Chyby a varianty');
  const body = h('div', { class: 'body' });
  const steps = h('div');
  body.append(h('div', { class: 'head' }, name, setText), big, extra, steps,
    h('div', { class: 'actions' }, main, h('div', { class: 'sub-actions' }, back, more, skip)));

  const press = () => {
    unlockAudio(); // po obnovení stránky čeká zvuk na první klepnutí
    const ex = EXERCISES[s.ids[s.i]];
    if (s.phase === 'rest') update(S.skipRest(s));
    else if (s.phase !== 'work') update(S.skipRest(s));
    else if (ex.hold) update(S.startHold(s, Date.now()));
    else update(S.completeSet(s, Date.now()));
  };

  function update(next) {
    const before = s;
    s = next;
    if (s.phase === 'done') { finish(); return; }
    store.saveSession(s);
    draw(before);
  }

  function drawClock() {
    if (s.endsAt === null) return;
    const text = String(S.secondsLeft(s, Date.now()));
    if (big.firstChild.nodeValue !== text) big.firstChild.nodeValue = text;
  }

  function draw(before) {
    const ex = EXERCISES[s.ids[s.i]];
    const label = { ready: 'zaujmi polohu', hold: s.side === 1 ? 'první strana' : 'druhá strana', switch: 'otoč se na druhou stranu', rest: 'sekund pauza' };
    body.classList.toggle('resting', ['rest', 'ready', 'switch'].includes(s.phase));
    progress.textContent = `Cvik ${s.i + 1} ze ${s.ids.length}`;
    name.textContent = s.phase === 'rest' ? `Pak: ${lower(ex.name)}` : ex.name;
    setText.textContent = `Série ${s.set} z${s.sets === 1 ? '' : 'e'} ${s.sets}`;
    const value = s.phase === 'work' ? (ex.hold ? `${s.hold} s` : ex.amount) : String(S.secondsLeft(s, Date.now()));
    const note = s.phase === 'work' ? ex.note : label[s.phase];
    big.replaceChildren(value, h('small', {}, note ? ` ${note}` : ''));
    extra.replaceChildren(ex.hold && s.phase === 'work' ? h('div', { class: 'choice', role: 'group', 'aria-label': 'Délka výdrže' },
      HOLD_OPTIONS.map((n) => h('button', { type: 'button', 'aria-pressed': String(n === s.hold), onclick: () => {
        commit({ ...data, settings: { ...data.settings, hold: n } });
        update({ ...s, hold: n });
      } }, `${n} s`))) : '');
    if (!before || before.i !== s.i) { steps.replaceChildren(stepsList(ex)); video.show(ex); }
    main.textContent = { work: ex.hold ? 'Spustit odpočet' : 'Hotovo', ready: 'Zastavit', hold: 'Zastavit', switch: 'Zastavit', rest: 'Přeskočit pauzu' }[s.phase];
    back.disabled = s.phase === 'work' && s.i === 0 && s.set === 1;
    back.style.visibility = back.disabled ? 'hidden' : '';
    if (before && (before.phase !== s.phase || before.i !== s.i || before.set !== s.set)) {
      live.textContent = s.phase === 'rest' ? `Pauza. Pak ${ex.name}, série ${s.set}.` : `${ex.name}, série ${s.set}. ${note || ''}`;
    }
  }

  function finish() {
    commit(store.addDone(data, { date: s.date, weekday: s.weekday, short: s.short }));
    store.saveSession(null);
    beep(3);
    location.replace('#hotovo');
  }

  const timer = setInterval(() => {
    const next = S.tick(s, Date.now());
    if (next !== s) {
      if (next.phase !== 'done') beep(next.phase === 'rest' ? 1 : 2);
      update(next);
    } else drawClock();
  }, 200);
  const onVisible = () => { if (!document.hidden) keepAwake(true); };
  document.addEventListener('visibilitychange', onVisible);
  keepAwake(true);
  document.body.classList.add('training');
  cleanup = () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
    keepAwake(false);
    video.destroy();
    if (sheet.open) sheet.close();
    document.body.classList.remove('training');
  };

  const fragment = h('div', { style: 'display:contents' },
    h('div', { class: 'top' }, h('a', { class: 'btn plain', href: '#dnes' }, 'Přerušit'), progress),
    video.el, body, sheet);
  draw(null);
  return fragment;
}

const doneScreen = () => h('div', { class: 'stack' },
  h('h1', {}, 'Hotovo'),
  h('p', {}, 'Dnešní cvičení máš za sebou. Teď oběd s bílkovinou a pak čtvrt hodiny chůze.'),
  h('a', { class: 'btn main', href: '#tyden' }, 'Zobrazit týden'));

// ---------- měření ----------
function measureScreen() {
  const error = h('p', { class: 'error', role: 'alert' });
  const date = h('input', { type: 'date', value: todayKey(), max: todayKey(), required: true });
  const weight = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off' });
  const waist = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off' });
  const form = h('form', { class: 'stack', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const w = store.parseNumber(weight.value, 30, 250);
    const p = store.parseNumber(waist.value, 40, 200);
    if (!date.value) error.textContent = 'Vyber datum.';
    else if (Number.isNaN(w)) error.textContent = 'Váhu zadej v kilogramech, třeba 80,5.';
    else if (Number.isNaN(p)) error.textContent = 'Pas zadej v centimetrech, třeba 85.';
    else if (w === null && p === null) error.textContent = 'Vyplň váhu nebo pas.';
    else { commit(store.addMeasure(data, { date: date.value, weight: w, waist: p })); render(false); live.textContent = 'Měření uloženo.'; }
  } },
  h('div', { class: 'fields' },
    h('label', { class: 'f wide' }, 'Datum', date),
    h('label', { class: 'f' }, 'Váha (kg)', weight),
    h('label', { class: 'f' }, 'Pas (cm)', waist)),
  error, h('button', { class: 'main', type: 'submit' }, 'Uložit'));

  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => importFile(file.files[0], error) });
  return h('div', { class: 'stack' },
    h('header', {}, h('h1', {}, 'Měření'), h('p', { class: 'sub' }, 'Pas v neděli ráno v úrovni pupku, váha 2–3× týdně ráno.')),
    form,
    data.measures.length
      ? h('table', {},
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Datum'), h('th', { scope: 'col' }, 'Váha'), h('th', { scope: 'col' }, 'Pas'), h('th', {}, h('span', { class: 'sr' }, 'Akce')))),
        h('tbody', {}, data.measures.map((m) => h('tr', {},
          h('td', {}, fmtDate(m.date, { day: 'numeric', month: 'numeric', year: 'numeric' })), h('td', {}, fmtNum(m.weight)), h('td', {}, fmtNum(m.waist)),
          h('td', {}, h('button', { class: 'plain', type: 'button', 'aria-label': `Smazat měření ${fmtDate(m.date)}`, onclick: () => {
            if (!confirm(`Smazat měření z ${fmtDate(m.date)}?`)) return;
            commit({ ...data, measures: data.measures.filter((x) => x !== m) });
            render(false);
          } }, 'Smazat'))))))
      : h('p', { class: 'sub' }, 'Zatím tu nic není. První měření se bude hodit k porovnání.'),
    h('div', {}, h('h2', {}, 'Záloha'), h('p', { class: 'sub' }, 'Data jsou jen v tomto zařízení. Občas si je ulož do souboru.')),
    h('div', { class: 'pair' },
      h('button', { type: 'button', onclick: exportFile }, 'Uložit zálohu'),
      h('button', { type: 'button', onclick: () => file.click() }, 'Načíst zálohu')), file);
}

async function exportFile() {
  const file = new File([JSON.stringify(data, null, 2)], `cviceni-${todayKey()}.json`, { type: 'application/json' });
  // Na telefonu nabídnout sdílení (Soubory), jinak běžné stažení.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function importFile(file, error) {
  if (!file) return;
  try {
    const next = store.sanitize(JSON.parse(await file.text()));
    if (!confirm(`Nahradit data v zařízení? Záloha obsahuje tréninky: ${next.done.length}, měření: ${next.measures.length}.`)) return;
    commit(next);
    render(false);
    live.textContent = 'Záloha načtena.';
  } catch {
    error.textContent = 'Tenhle soubor není záloha z aplikace.';
  }
}

// ---------- navigace ----------
let shownDay = todayKey();
function render(move = true) {
  cleanup();
  cleanup = () => {};
  shownDay = todayKey();
  const hash = location.hash.slice(1) || 'dnes';
  const [, day] = hash.match(/^den-([0-6])$/) || [];
  const [, ex] = hash.match(/^cvik-(\w+)$/) || [];
  let el;
  let tab = 'dnes';
  if (day !== undefined) { el = dayScreen(Number(day)); tab = 'tyden'; }
  else if (ex && Object.hasOwn(EXERCISES, ex)) { el = exerciseScreen(ex); tab = ''; }
  else if (hash === 'tyden') { el = weekScreen(); tab = hash; }
  else if (hash === 'cviky') { el = libraryScreen(); tab = 'tyden'; }
  else if (hash === 'pripominky') { el = remindersScreen(); tab = 'tyden'; }
  else if (hash === 'mereni') { el = measureScreen(); tab = hash; }
  else if (hash === 'cviceni') { el = trainingScreen(); tab = ''; }
  else if (hash === 'hotovo') el = doneScreen();
  else el = dayScreen(parseKey(todayKey()).getDay());
  view.replaceChildren(el);
  for (const a of document.querySelectorAll('#tabs a')) {
    if (a.hash === `#${tab}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (move) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
}

addEventListener('hashchange', () => render());
// Aplikace otevřená přes půlnoc: po návratu ukázat správný den.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && todayKey() !== shownDay && !document.body.classList.contains('training')) render();
});
render(false);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
