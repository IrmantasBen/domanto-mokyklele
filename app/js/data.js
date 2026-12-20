// Žaidimo turinys: raidės, žodžiai, skaičiai, figūros, spalvos, šeima.
// Kiekviena įgarsinama frazė turi ID, kurio tekstas yra data/phrases.json.

export const FAMILY = {
  tetis:    { id: 'tetis',    name: 'TĖTIS',    full: 'IRMANTAS', say: 'fam:tetis' },
  mama:     { id: 'mama',     name: 'MAMA',     full: 'SIMONA',   say: 'fam:mama' },
  domantas: { id: 'domantas', name: 'DOMANTAS', full: 'DOMANTAS', say: 'fam:domantas' },
  azuolas:  { id: 'azuolas',  name: 'ĄŽUOLAS',  full: 'ĄŽUOLAS',  say: 'fam:azuolas' },
};
export const FAMILY_IDS = Object.keys(FAMILY);

// pic: emoji arba '@asmuo' (šeimos portretas)
export const LETTERS = [
  { ch: 'A', lo: 'a', word: 'ARBŪZAS', pic: '🍉' },
  { ch: 'Ą', lo: 'ą', word: 'ĄŽUOLAS', pic: '@azuolas' },
  { ch: 'B', lo: 'b', word: 'BITĖ', pic: '🐝' },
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

// Pasauliai ir jų žaidimai (žaidimų moduliai – js/games/*)
export const WORLDS = [
  { id: 'numbers', title: 'Skaičiai',  icon: '🔢', color: '#FF8A3D', games: ['count', 'more', 'balloons', 'add'] },
  { id: 'letters', title: 'Raidės',    icon: '🔤', color: '#3D8BFF', games: ['abc', 'findletter', 'first'] },
  { id: 'writing', title: 'Rašymas',   icon: '✏️', color: '#9B6BFF', games: ['trname', 'trfamily', 'trletters', 'trdigits'] },
  { id: 'reading', title: 'Skaitymas', icon: '📖', color: '#22B573', games: ['who', 'syl', 'word', 'build'] },
  { id: 'shapes',  title: 'Figūros ir spalvos', icon: '🔺', color: '#FF5C8A', games: ['shape', 'color', 'puzzle'] },
  { id: 'memory',  title: 'Atmintis',  icon: '🧠', color: '#F5B700', games: ['memory'] },
  { id: 'logic',   title: 'Galvosūkiai', icon: '🧩', color: '#14B8C4', games: ['pattern', 'odd', 'shadow'] },
];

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
