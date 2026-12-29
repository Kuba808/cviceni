// Tréninkový plán a texty cviků. Zdroj: zadani-aplikace.md
// Výměna videa: změnit id a úsek start–end (v sekundách).

export const REST_SECONDS = 45;
export const READY_SECONDS = 5; // čas zaujmout polohu před výdrží
export const SWITCH_SECONDS = 5;
export const HOLD_OPTIONS = [20, 30, 40];
export const TWO_SETS_UNTIL = '2027-01-04'; // včetně

export const SAFETY = 'Když to bolí v kyčli, kříži nebo koleni, přestaň a dej lehčí variantu.';
export const BAND_SAFETY = 'Cvič na straně, kam se dveře neotvírají. Dveře zamkni a gumu před cvičením zkontroluj.';

export const EXERCISES = {
  A1: {
    name: 'Klik',
    amount: '6–15×',
    video: { id: 'WDIpL0pjun0', start: 3.9, end: 10.6, author: 'NASM' },
    steps: [
      'Dlaně pod rameny, tělo rovné od hlavy po paty.',
      'Lokty šikmo dozadu, hrudník těsně nad zem.',
      'Zpevni břicho, ať se nepropadne kříž.',
    ],
    mistakes: ['Propadlý kříž', 'Zvednutý zadek', 'Lokty do stran'],
    easier: 'Ruce o stůl nebo o zeď.',
    harder: 'Pomaleji dolů, nohy na stupínku.',
  },
  A2: {
    name: 'Úzký klik o stůl',
    amount: '6–12×',
    video: { id: 'XARFPzMnEJU', start: 25, end: 41, author: 'Live Lean TV' },
    steps: [
      'Ruce na hraně stolu na šířku ramen, tělo šikmo a rovné.',
      'Hrudník k hraně, lokty podél těla.',
      'Předem ověř, že stůl neklouže.',
    ],
    mistakes: ['Lokty od těla', 'Prohnutá záda', 'Stůl, který klouže'],
    easier: 'Postav se blíž ke stolu.',
    harder: 'Na zemi.',
  },
  A3: {
    name: 'Boční prkno',
    amount: '20–40 s',
    note: 'na každou stranu',
    hold: true,
    video: { id: 'kiVFaQAyZAE', start: 27, end: 37, author: 'CCGI' },
    steps: [
      'Lehni si na bok, loket pod ramenem.',
      'Zvedni boky, tělo v přímce, a drž.',
      'Dýchej a nenech boky klesnout.',
    ],
    mistakes: ['Propadlé boky', 'Rameno u ucha', 'Zadržený dech'],
    easier: 'Opora o pokrčená kolena.',
    harder: 'Zvedni horní nohu.',
  },
  B1: {
    name: 'Dřep k židli',
    amount: '10–15×',
    note: 'pomalu dolů (3 s)',
    video: { id: '7LpLZOdz68A', start: 18, end: 32.5, author: 'Physio Plus Fitness' },
    steps: [
      'Stoj na šířku ramen, židle za tebou, ruce před tělem.',
      'Pomalu dolů, zadkem se sedáku jen dotkni.',
      'Kolena směřují za špičkami, paty zůstávají na zemi.',
    ],
    mistakes: ['Kolena padají dovnitř', 'Dosednutí plnou vahou', 'Zvednuté paty'],
    easier: 'Vyšší sedák.',
    harder: 'Nižší sedák, výdrž dole.',
  },
  B2: {
    name: 'Most na jedné noze',
    amount: '8–12×',
    note: 'levá noha, pak pravá',
    video: { id: 'AVAXhy6pl7o', start: 12, end: 22.5, author: 'MedStar Health' },
    steps: [
      'Lehni si na záda, jedno chodidlo na zemi, druhá noha natažená.',
      'Zvedni boky do přímky od ramen ke kolenu.',
      'Nahoře krátce zatni zadek, neprohýbej bedra.',
    ],
    mistakes: ['Prohnutí v bedrech', 'Pokles jedné strany pánve'],
    easier: 'Obě nohy na zemi.',
    harder: 'Výdrž 3 sekundy nahoře.',
  },
  B3: {
    name: 'Bird dog',
    amount: '8×',
    note: 'na každou stranu, střídavě',
    video: { id: 'xEDnlOxeJH4', start: 44, end: 73, author: 'Hinge Health' },
    steps: [
      'Na čtyři: ruce pod rameny, kolena pod boky.',
      'Natáhni pravou ruku a levou nohu, drž 2–3 sekundy. Pak naopak.',
      'Nohu zvedni nejvýš do roviny se zády.',
    ],
    mistakes: ['Noha moc vysoko', 'Prohnutá bedra', 'Vytočená pánev'],
    easier: 'Zvedej jen nohu.',
    harder: 'Delší výdrž.',
  },
  C1: {
    name: 'Přítah s gumou',
    amount: '10–15×',
    band: true,
    alt: 'C1n',
    video: { id: 'hUtRh4bfu8U', start: 7, end: 27, author: 'OrthoIndy' },
    steps: [
      'Čelem ke dveřím, guma ve výšce hrudníku lehce napnutá.',
      'Lokty podél těla dozadu, lopatky k sobě.',
      'Zpátky pomalu, ramena drž dole.',
    ],
    mistakes: ['Ramena u uší', 'Zaklánění trupu', 'Rychlé pouštění'],
    easier: 'Slabší guma nebo blíž ke dveřím.',
    harder: 'Silnější guma.',
  },
  C1n: {
    name: 'Obrácený anděl',
    amount: '8–12×',
    replaces: 'C1',
    video: { id: 'R4iO4gXC_TY', start: 6, end: 35, author: 'Advanced Spine & Sports Care' },
    steps: [
      'Lehni si na břicho, čelo na zemi.',
      'Paže těsně nad zemí veď od boků nad hlavu a zpět.',
      'Pohyb je pomalý, ramena dál od uší.',
    ],
    mistakes: ['Zvednutá hlava', 'Ramena u uší', 'Prohnutá bedra'],
    easier: 'Menší rozsah pohybu.',
    harder: 'Pomaleji, krátká výdrž nad hlavou.',
  },
  C2: {
    name: 'Zanožování s gumou',
    amount: '12×',
    note: 'levá noha, pak pravá',
    band: true,
    alt: 'C2n',
    video: { id: 'UHQt49fxraQ', start: 0, end: 28, author: 'Rehab My Patient' },
    steps: [
      'Čelem ke dveřím, ruce opřené, popruh na kotníku.',
      'Nataženou nohu veď kousek dozadu, zatni zadek.',
      'Trup se nehýbe, žádný švih.',
    ],
    mistakes: ['Předklon', 'Prohnutá bedra', 'Švih'],
    easier: 'Slabší guma.',
    harder: 'Silnější guma, výdrž vzadu.',
  },
  C2n: {
    name: 'Zanožování na čtyřech',
    amount: '12×',
    note: 'levá noha, pak pravá',
    replaces: 'C2',
    video: { id: 'ZhCk_yBXsec', start: 4, end: 18, author: 'Your Rehab Physio' },
    steps: [
      'Na čtyři: ruce pod rameny, kolena pod boky.',
      'Zvedni pokrčenou nohu, stehno nejvýš do roviny se zády.',
      'Bedra se neprohýbají, pohyb jde z kyčle.',
    ],
    mistakes: ['Noha moc vysoko', 'Prohnutá bedra', 'Švih'],
    easier: 'Menší rozsah pohybu.',
    harder: 'Výdrž 2 sekundy nahoře.',
  },
  C3: {
    name: 'Dead bug',
    amount: '8×',
    note: 'na každou stranu, střídavě',
    video: { id: 'BZYaCzbP09M', start: 0, end: 18, author: 'E3 Rehab' },
    steps: [
      'Lehni si na záda, ruce ke stropu, kolena v pravém úhlu.',
      'Pravou ruku za hlavu a levou nohu natáhni nízko nad zem. Pak naopak.',
      'Bedra drž celou dobu přitisknutá k zemi.',
    ],
    mistakes: ['Odlepená bedra', 'Rychlý pohyb', 'Zadržený dech'],
    easier: 'Jen nohy, pata klouže po zemi.',
    harder: 'Pomaleji.',
  },
};

export const DAY_NAMES = ['Neděle', 'Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota'];

const B = { title: 'Nohy a záda', ids: ['B1', 'B2', 'B3'] };
const C = { title: 'Tahy a kyčle', ids: ['C1', 'C2', 'C3'] };
const WEEK = {
  0: { title: 'Volno', ids: [] },
  1: { title: 'Tlak, tah a střed těla', ids: ['A1', 'C1', 'A3'] },
  2: B,
  3: C,
  4: { title: 'Tlaky a střed těla', ids: ['A1', 'A2', 'A3'] },
  5: B,
  6: C,
};

export function dayPlan(weekday, hasBand = false) {
  const { title, ids } = WEEK[weekday];
  return {
    weekday,
    name: DAY_NAMES[weekday],
    title,
    usesBand: ids.some((id) => EXERCISES[id].band),
    ids: ids.map((id) => (!hasBand && EXERCISES[id].alt) || id),
  };
}

// Klíč dne podle místního času, ne UTC.
export function dateKey(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function setsFor(key, short = false) {
  if (short) return 1;
  return key <= TWO_SETS_UNTIL ? 2 : 3;
}

// Sedm klíčů Po–Ne týdne, do kterého den patří.
export function weekKeys(key) {
  const d = parseKey(key);
  const monday = d.getDate() - ((d.getDay() + 6) % 7);
  return [0, 1, 2, 3, 4, 5, 6].map((i) => dateKey(new Date(d.getFullYear(), d.getMonth(), monday + i, 12)));
}
