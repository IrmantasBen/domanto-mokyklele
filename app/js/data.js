// Žaidimo turinys: raidės, žodžiai, skaičiai, figūros, spalvos, šeima.
// Kiekviena įgarsinama frazė turi ID, kurio tekstas yra data/phrases.json.

export const FAMILY = {
  tetis:    { id: 'tetis',    name: 'TĖTIS',    full: 'IRMANTAS', say: 'fam:tetis' },
  mama:     { id: 'mama',     name: 'MAMA',     full: 'SIMONA',   say: 'fam:mama' },
  domantas: { id: 'domantas', name: 'DOMANTAS', full: 'DOMANTAS', say: 'fam:domantas' },
  azuolas:  { id: 'azuolas',  name: 'ĄŽUOLAS',  full: 'ĄŽUOLAS',  say: 'fam:azuolas' },
  senelis:  { id: 'senelis',  name: 'SENELIS',  full: 'DANAS',    say: 'fam:senelis' },
  mociute:  { id: 'mociute',  name: 'MOČIUTĖ',  full: 'SANDRA',   say: 'fam:mociute' },
  mikas:    { id: 'mikas',    name: 'MIKAS',    full: 'MIKAS',    say: 'fam:mikas' },
  benas:    { id: 'benas',    name: 'BENAS',    full: 'BENAS',    say: 'fam:benas' },
};
// Pilni vardai tėvų zonai
export const PERSON_TITLES = {
  tetis: 'Tėtis Irmantas', mama: 'Mama Simona', domantas: 'Domantas', azuolas: 'Ąžuolas',
  senelis: 'Senelis Danas', mociute: 'Močiutė Sandra', mikas: 'Mikas (darželis)', benas: 'Benas (darželis)',
};
export const FAMILY_IDS = Object.keys(FAMILY);

// pic: emoji arba '@asmuo' (šeimos portretas)
export const LETTERS = [
  { ch: 'A', lo: 'a', word: 'ARBŪZAS', pic: '🍉' },
  { ch: 'Ą', lo: 'ą', word: 'ĄŽUOLAS', pic: '@azuolas' },
  { ch: 'B', lo: 'b', word: 'BENAS', pic: '@benas' },
  { ch: 'C', lo: 'c', word: 'CITRINA', pic: '🍋' },
  { ch: 'Č', lo: 'č', word: 'ČIULPINUKAS', pic: '🍭' },
  { ch: 'D', lo: 'd', word: 'DOMANTAS', pic: '@domantas' },
  { ch: 'E', lo: 'e', word: 'EGLĖ', pic: '🌲' },
  { ch: 'Ę', lo: 'ę', word: 'ŽVAIGŽDĘ', pic: '⭐', inner: true },
  { ch: 'Ė', lo: 'ė', word: 'ĖRIUKAS', pic: '🐑' },
  { ch: 'F', lo: 'f', word: 'FLAMINGAS', pic: '🦩' },
  { ch: 'G', lo: 'g', word: 'GĖLĖ', pic: '🌸' },
  { ch: 'H', lo: 'h', word: 'HIPOPOTAMAS', pic: '🦛' },
  { ch: 'I', lo: 'i', word: 'IRMANTAS', pic: '@tetis' },
  { ch: 'Į', lo: 'į', word: 'ĮRANKIAI', pic: '🛠️' },
  { ch: 'Y', lo: 'y', word: 'VYNUOGĖ', pic: '🍇', inner: true },
  { ch: 'J', lo: 'j', word: 'JAUTIS', pic: '🐂' },
  { ch: 'K', lo: 'k', word: 'KATĖ', pic: '🐱' },
  { ch: 'L', lo: 'l', word: 'LAPĖ', pic: '🦊' },
  { ch: 'M', lo: 'm', word: 'MAMA', pic: '@mama' },
  { ch: 'N', lo: 'n', word: 'NAMAS', pic: '🏠' },
  { ch: 'O', lo: 'o', word: 'OBUOLYS', pic: '🍎' },
  { ch: 'P', lo: 'p', word: 'PELĖ', pic: '🐭' },
  { ch: 'R', lo: 'r', word: 'RAKETA', pic: '🚀' },
  { ch: 'S', lo: 's', word: 'SIMONA', pic: '@mama' },
  { ch: 'Š', lo: 'š', word: 'ŠUO', pic: '🐶' },
  { ch: 'T', lo: 't', word: 'TĖTIS', pic: '@tetis' },
  { ch: 'U', lo: 'u', word: 'UOGA', pic: '🍓' },
  { ch: 'Ų', lo: 'ų', word: 'MEDŲ', pic: '🍯', inner: true },
  { ch: 'Ū', lo: 'ū', word: 'ŪDRA', pic: '🦦' },
  { ch: 'V', lo: 'v', word: 'VARLĖ', pic: '🐸' },
  { ch: 'Z', lo: 'z', word: 'ZUIKIS', pic: '🐰' },
  { ch: 'Ž', lo: 'ž', word: 'ŽUVIS', pic: '🐟' },
];
export const LETTER = Object.fromEntries(LETTERS.map(l => [l.ch, l]));
// Panašios raidės – sunkesniam lygiui
export const SIMILAR = {
  A: 'ĄRH', Ą: 'AĘ', C: 'ČGO', Č: 'CŠ', E: 'ĖĘF', Ė: 'EĘ', Ę: 'EĖ', I: 'ĮYJ', Į: 'IY', Y: 'IV',
  S: 'ŠZ', Š: 'SŽČ', Z: 'ŽS', Ž: 'ZŠ', U: 'ŲŪV', Ų: 'UŪ', Ū: 'UŲ', O: 'CQ', P: 'RB', R: 'PB', B: 'PR',
  M: 'NW', N: 'MH', K: 'H', V: 'UY', D: 'O', T: 'I', L: 'I', H: 'N', F: 'E', G: 'C',
};

// Skaitymo žodžiai (pic: emoji arba šeimos portretas)
export const WORDS = [
  ['MAMA', '@mama'], ['TĖTIS', '@tetis'], ['DOMANTAS', '@domantas'], ['ĄŽUOLAS', '@azuolas'],
  ['SIMONA', '@mama'], ['IRMANTAS', '@tetis'],
  ['SENELIS', '@senelis'], ['MOČIUTĖ', '@mociute'], ['DANAS', '@senelis'], ['SANDRA', '@mociute'], ['MIKAS', '@mikas'], ['BENAS', '@benas'],
  ['TELEFONAS', '📱'], ['KROKODILAS', '🐊'], ['ANANASAS', '🍍'], ['AUTOBUSAS', '🚌'], ['POMIDORAS', '🍅'], ['DINOZAURAS', '🦖'],
  ['ŽIRAFA', '🦒'], ['BEŽDŽIONĖ', '🐵'], ['VĖŽLYS', '🐢'], ['LEDAI', '🍦'], ['MORKA', '🥕'],
  ['ŠUO', '🐶'], ['KATĖ', '🐱'], ['PELĖ', '🐭'], ['LAPĖ', '🦊'], ['BITĖ', '🐝'], ['OŽYS', '🐐'],
  ['ANTIS', '🦆'], ['ŽUVIS', '🐟'], ['VARLĖ', '🐸'], ['ZUIKIS', '🐰'], ['MEŠKA', '🐻'], ['VILKAS', '🐺'],
  ['KARVĖ', '🐮'], ['KIAULĖ', '🐷'], ['ARKLYS', '🐴'], ['VIŠTA', '🐔'], ['GAIDYS', '🐓'], ['LIŪTAS', '🦁'],
  ['DRAMBLYS', '🐘'], ['PINGVINAS', '🐧'], ['JAUTIS', '🐂'], ['ĖRIUKAS', '🐑'], ['ŪDRA', '🦦'],
  ['FLAMINGAS', '🦩'], ['HIPOPOTAMAS', '🦛'],
  ['UOGA', '🍓'], ['OBUOLYS', '🍎'], ['BANANAS', '🍌'], ['CITRINA', '🍋'], ['ARBŪZAS', '🍉'], ['SŪRIS', '🧀'],
  ['PIENAS', '🥛'], ['TORTAS', '🎂'], ['GRYBAS', '🍄'], ['ČIULPINUKAS', '🍭'], ['VYNUOGĖ', '🍇'],
  ['NAMAS', '🏠'], ['MEDIS', '🌳'], ['SAULĖ', '☀️'], ['MĖNULIS', '🌙'], ['ŽVAIGŽDĖ', '⭐'], ['GĖLĖ', '🌸'],
  ['EGLĖ', '🌲'], ['LAIVAS', '⛵'], ['MAŠINA', '🚗'], ['RAKETA', '🚀'], ['LĖKTUVAS', '✈️'], ['TRAUKINYS', '🚂'],
  ['DVIRATIS', '🚲'], ['KAMUOLYS', '⚽'], ['KNYGA', '📕'], ['LOVA', '🛏️'], ['BATAS', '👟'], ['KEPURĖ', '🧢'],
  ['ROBOTAS', '🤖'], ['AKIS', '👁️'], ['NOSIS', '👃'], ['RANKA', '✋'], ['KOJA', '🦶'], ['ĮRANKIAI', '🛠️'],
].map(([w, pic]) => ({ w, pic, len: [...w].length, family: pic.startsWith('@') }));
export const WORD = Object.fromEntries(WORDS.map(x => [x.w, x]));

// Žodžiai, suskaidyti skiemenimis („Kiek skiemenų?“)
export const CLAP_WORDS = ['ŠUO',
  'MA-MA', 'TĖ-TIS', 'DA-NAS', 'SAN-DRA', 'MI-KAS', 'BE-NAS', 'KA-TĖ', 'LA-PĖ', 'PE-LĖ', 'BI-TĖ', 'NA-MAS', 'ME-DIS', 'BA-TAS',
  'LO-VA', 'KO-JA', 'RAN-KA', 'GĖ-LĖ', 'VAR-LĖ', 'MEŠ-KA', 'SAU-LĖ', 'UO-GA', 'LE-DAI', 'MOR-KA', 'VĖŽ-LYS',
  'DO-MAN-TAS', 'SI-MO-NA', 'IR-MAN-TAS', 'SE-NE-LIS', 'MO-ČIU-TĖ', 'BA-NA-NAS', 'RA-KE-TA', 'MA-ŠI-NA', 'KE-PU-RĖ', 'MĖ-NU-LIS',
  'RO-BO-TAS', 'KA-MUO-LYS', 'O-BUO-LYS', 'ŽI-RA-FA', 'DVI-RA-TIS',
  'TE-LE-FO-NAS', 'KRO-KO-DI-LAS', 'A-NA-NA-SAS', 'AU-TO-BU-SAS', 'PO-MI-DO-RAS', 'DI-NO-ZAU-RAS', 'ČIUL-PI-NU-KAS',
  'HI-PO-PO-TA-MAS',
].map(s => ({ parts: s.split('-'), n: s.split('-').length, w: s.replace(/-/g, '') }));

export const SYLLABLES = ['MA', 'MO', 'MU', 'ME', 'MI', 'LA', 'LO', 'LU', 'SA', 'SO', 'SU', 'TA', 'TO', 'TU',
  'RA', 'RO', 'NA', 'NO', 'KA', 'KO', 'PA', 'PO', 'BA', 'DA', 'DU', 'VA', 'ŠA', 'ŽU'];

export const SHAPES = {
  circle:   { name: 'apskritimas' },
  square:   { name: 'kvadratas' },
  triangle: { name: 'trikampis' },
  rect:     { name: 'stačiakampis' },
  star:     { name: 'žvaigždė' },
  heart:    { name: 'širdelė' },
  oval:     { name: 'ovalas' },
  diamond:  { name: 'rombas' },
};
export const SHAPE_IDS = Object.keys(SHAPES);

export const COLORS = {
  red:    { hex: '#F2343B' },
  blue:   { hex: '#2F6BFF' },
  yellow: { hex: '#FFD21F' },
  green:  { hex: '#22B24C' },
  orange: { hex: '#FF8A1F' },
  purple: { hex: '#8E44D9' },
  pink:   { hex: '#FF7EB9' },
  brown:  { hex: '#8B5A2B' },
  black:  { hex: '#222222' },
  white:  { hex: '#FFFFFF' },
};
export const COLOR_IDS = Object.keys(COLORS);
export const COLOR_LEVELS = [
  ['red', 'blue', 'yellow', 'green'],
  ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink'],
  COLOR_IDS,
];

// Skaičiavimo istorijos su šeima. obj: emoji arba 'acorn' (piešta gilė)
export const COUNT_STORIES = [
  { id: 'apple',  obj: '🍎', who: 'tetis' },
  { id: 'acorn',  obj: 'acorn', who: 'azuolas' },
  { id: 'flower', obj: '🌷', who: 'mama' },
  { id: 'fish',   obj: '🐟', who: 'domantas' },
  { id: 'balloon', obj: '🎈', who: 'domantas' },
  { id: 'pancake', obj: '🥞', who: 'tetis' },
  { id: 'berry',  obj: '🍓', who: 'mama' },
  { id: 'car',    obj: '🚗', who: 'azuolas' },
  { id: 'star',   obj: '⭐', who: null },
  { id: 'sheep',  obj: '🐑', who: null },
  { id: 'cookie', obj: '🍪', who: 'mama' },
  { id: 'ball',   obj: '⚽', who: 'azuolas' },
  { id: 'mushroom', obj: '🍄', who: 'mociute' },
  { id: 'carrot', obj: '🥕', who: 'senelis' },
  { id: 'bear',   obj: '🧸', who: 'mikas' },
  { id: 'bug',    obj: '🐞', who: 'benas' },
];

export const CATEGORIES = {
  fruit:   ['🍎', '🍌', '🍐', '🍇', '🍓', '🍒', '🍑', '🍍', '🍋', '🍉'],
  animals: ['🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🐮', '🐷', '🐸'],
  vehicles: ['🚗', '🚌', '🚲', '✈️', '🚂', '🚀', '⛵', '🚜', '🚒', '🚁'],
  clothes: ['👕', '👖', '🧢', '👟', '🧦', '🧤', '👗', '🧣'],
  veggies: ['🥕', '🥦', '🌽', '🥒', '🍅', '🧅', '🥔', '🍆'],
  sky:     ['☀️', '🌙', '⭐', '☁️', '🌈', '⚡'],
  sea:     ['🐟', '🐙', '🐬', '🐳', '🦀', '🐠', '🦈', '🐚'],
  birds:   ['🐔', '🦆', '🦉', '🐧', '🦜', '🦢', '🐦', '🦩'],
};

export const STICKERS = ['🦁', '🐯', '🐻', '🐼', '🦊', '🐸', '🐵', '🦄', '🐲', '🦖', '🦕', '🐙', '🦋', '🐞',
  '🐢', '🐬', '🦉', '🐧', '🦒', '🦓', '🐘', '🦔', '🐳', '🚀', '🚒', '🚜', '🚂', '🚁', '⛵', '🏎️', '⚽',
  '🎈', '🌈', '⭐', '🍦', '🍩', '🎂', '🎁', '🏆', '👑'];

// Viktorinos temos (klausimai – tools/quiz.txt)
export const QUIZ_TOPICS = ['lietuva', 'vilnius', 'pasaulis', 'gyvunai', 'gamta', 'kosmosas', 'kunas', 'saugumas'];
const QUIZ_LEVELS = ['lengvi klausimai', 'sunkesni klausimai', 'tikriems žinovams'];

// Pasauliai ir jų žaidimai (žaidimų moduliai – js/games/*)
export const WORLDS = [
  { id: 'numbers', title: 'Skaičiai',  icon: '🔢', color: '#FF8A3D', games: ['count', 'basket', 'more', 'balloons', 'missing', 'add'] },
  { id: 'letters', title: 'Raidės',    icon: '🔤', color: '#3D8BFF', games: ['abc', 'findletter', 'bubbles', 'first'] },
  { id: 'writing', title: 'Rašymas',   icon: '✏️', color: '#9B6BFF', games: ['trname', 'trfamily', 'trletters', 'trdigits'] },
  { id: 'reading', title: 'Skaitymas', icon: '📖', color: '#22B573', games: ['who', 'syl', 'clap', 'word', 'build'] },
  { id: 'shapes',  title: 'Figūros ir spalvos', icon: '🔺', color: '#FF5C8A', games: ['shape', 'color', 'order', 'puzzle'] },
  { id: 'memory',  title: 'Atmintis ir dėmesys', icon: '🧠', color: '#F5B700', games: ['memory', 'gone', 'simon', 'diff'] },
  { id: 'logic',   title: 'Galvosūkiai', icon: '🧩', color: '#14B8C4', games: ['robot', 'maze', 'sort', 'pattern', 'odd', 'shadow'] },
  { id: 'daily',   title: 'Kasdienybė', icon: '🏡', color: '#5468D4', games: ['clock', 'shop', 'feel'] },
  { id: 'quiz',    title: 'Viktorina', icon: '🏆', color: '#E8503A', games: QUIZ_TOPICS.map(t => 'qz_' + t) },
  { id: 'jokes',   title: 'Juokeliai', icon: '😂', color: '#7DB928', games: [] },     // atskiras langas – js/jokes.js
];

// Žaidimas -> [pavadinimas, ikona, ką reiškia 1, 2 ir 3 lygis]
export const GAME_INFO = {
  count: ['Suskaičiuok', '🍎', ['iki 5', 'iki 10', 'iki 15']],
  basket: ['Krepšelis', '🧺', ['iki 5', 'iki 10', 'su sudėtimi']],
  more: ['Kas turi daugiau?', '⚖️', ['ryškus skirtumas', 'daugiau ar mažiau', 'skiriasi vienu']],
  balloons: ['Balionai', '🎈', ['1–5', '1–8', '1–10 ir atgal']],
  missing: ['Praleistas skaičius', '🚂', ['iki 7', 'iki 15', 'atgal ir kas antras']],
  add: ['Sudėk ir atimk', '➕', ['suma iki 5', 'suma iki 10', 'ir atimtis']],
  abc: ['Abėcėlė', '🔤', ['susipažink', 'surask raidę', 'raidžių eilė']],
  findletter: ['Rask raidę', '🔍', ['3 raidės', 'panašios raidės', 'ir mažosios']],
  bubbles: ['Raidžių burbulai', '🎯', ['6 burbulai', '9 burbulai', 'ir mažosios']],
  first: ['Pirmoji raidė', '🐱', ['su užuomina', 'visos raidės', 'panašios raidės']],
  trname: ['Mano vardas', '@domantas', ['su rodyklėmis', 'su taškeliais', 'savarankiškai']],
  trfamily: ['Artimųjų vardai', '@mama', ['trumpi vardai', 'ilgesni vardai', 'ilgi vardai']],
  trletters: ['Raidės', '✏️', ['tiesios raidės', 'apvalios raidės', 'visa abėcėlė']],
  trdigits: ['Skaičiai', '🔢', ['1–5', '0–9', 'savarankiškai']],
  who: ['Kas čia?', '@senelis', ['3 žodžiai', '4 žodžiai', 'vardai']],
  syl: ['Skiemenys', '👂', ['3 skiemenys', '4 skiemenys', 'panašūs']],
  clap: ['Kiek skiemenų?', '👏', ['suskaidyta', 'visas žodis', 'tik paveikslėlis']],
  word: ['Žodis ir paveikslėlis', '🖼️', ['trumpi žodžiai', 'ilgesni', 'panašūs žodžiai']],
  build: ['Sudėliok žodį', '🧩', ['su užuomina', 'be užuominos', 'su papildomomis']],
  shape: ['Rask figūrą', '🔺', ['5 figūros', '8 figūros', 'panašios, pasuktos']],
  color: ['Spalvos', '🎨', ['4 spalvos', '7 spalvos', '10 spalvų']],
  order: ['Nuo mažo iki didelio', '📏', ['3 daiktai', '4 daiktai', '5 daiktai ir atgal']],
  puzzle: ['Figūrų dėlionė', '🏠', ['spalvota užuomina', 'be spalvų', 'daug detalių']],
  memory: ['Šeimos kortelės', '🃏', ['3 poros', '4 poros', '6 poros']],
  gone: ['Kas dingo?', '🎩', ['3 daiktai', '4 daiktai', '6 daiktai']],
  simon: ['Pakartok melodiją', '🎵', ['2–3 garsai', '3–4 garsai', '4–6 garsai']],
  maze: ['Labirintas', '🌀', ['mažas', 'vidutinis', 'didelis']],
  sort: ['Rūšiuok', '📦', ['2 dėžės', 'panašūs daiktai', '3 dėžės']],
  pattern: ['Kas bus toliau?', '🔁', ['paprasta seka', 'ilgesnė seka', 'sudėtinga seka']],
  odd: ['Kas netinka?', '🤔', ['3 daiktai', '4 daiktai', 'panašūs daiktai']],
  shadow: ['Šešėliai', '👤', ['3 šešėliai', '4 šešėliai', 'panašūs']],
  diff: ['Rask skirtumus', '🔎', ['3 skirtumai', '5 skirtumai', '7 skirtumai']],
  robot: ['Vesk robotuką', '🤖', ['3 žingsniai', 'su kliūtimis', 'su pakartojimu']],
  clock: ['Kiek valandų?', '🕐', ['sveikos valandos', 'pusvalandžiai', 'dienos eilė']],
  shop: ['Parduotuvė', '🛒', ['2 prekės', '3 prekės', 'iš atminties, su grąža']],
  feel: ['Kaip jaučiasi?', '😊', ['3 jausmai', '6 jausmai', 'kaip pasielgti']],
  qz_lietuva: ['Lietuva', 'flag:LT', QUIZ_LEVELS],
  qz_vilnius: ['Vilnius', 'tower', QUIZ_LEVELS],
  qz_pasaulis: ['Apie viską', '💡', QUIZ_LEVELS],
  qz_gyvunai: ['Gyvūnai', '🦁', QUIZ_LEVELS],
  qz_gamta: ['Gamta', '🌳', QUIZ_LEVELS],
  qz_kosmosas: ['Kosmosas', '🚀', QUIZ_LEVELS],
  qz_kunas: ['Kūnas ir sveikata', '💪', QUIZ_LEVELS],
  qz_saugumas: ['Saugumas', '🚦', QUIZ_LEVELS],
};

// ---- pagalbinės ----
export const rnd = n => Math.floor(Math.random() * n);
export const pick = arr => arr[rnd(arr.length)];
export const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sample = (arr, n) => shuffle(arr).slice(0, n);
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// Visi frazių ID, kurių reikia žaidimui (tikrinimui, ar phrases.json pilnas)
export function requiredPhraseIds() {
  const ids = [];
  for (const l of LETTERS) ids.push('l:' + l.ch, 'find:' + l.ch, 'abc:' + l.ch);
  for (const w of WORDS) ids.push('w:' + w.w);
  for (let i = 0; i <= 20; i++) ids.push('n:' + i);
  for (const s of SYLLABLES) ids.push('syl:' + s);
  for (const s of SHAPE_IDS) ids.push('shape:' + s, 'findshape:' + s);
  for (const c of COLOR_IDS) ids.push('color:' + c, 'findcolor:' + c);
  for (const s of COUNT_STORIES) ids.push('cnt:' + s.id);
  for (const f of FAMILY_IDS) ids.push('fam:' + f);
  for (const w of WORLDS) { ids.push('wd:' + w.id); for (const g of w.games) ids.push('g:' + g); }
  return ids;
}
