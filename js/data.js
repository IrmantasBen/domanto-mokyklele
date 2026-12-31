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
  vytis:    { id: 'vytis',    name: 'VYTIS',    full: 'VYTIS',    say: 'fam:vytis' },
};
// Pilni vardai tėvų zonai
export const PERSON_TITLES = {
  tetis: 'Tėtis Irmantas', mama: 'Mama Simona', domantas: 'Domantas', azuolas: 'Ąžuolas',
  senelis: 'Senelis Danas', mociute: 'Močiutė Sandra', mikas: 'Mikas (darželis)', benas: 'Benas (darželis)', vytis: 'Giminaitis Vytis',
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
  ['SENELIS', '@senelis'], ['MOČIUTĖ', '@mociute'], ['DANAS', '@senelis'], ['SANDRA', '@mociute'], ['MIKAS', '@mikas'], ['BENAS', '@benas'], ['VYTIS', '@vytis'],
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
  'MA-MA', 'TĖ-TIS', 'DA-NAS', 'SAN-DRA', 'MI-KAS', 'BE-NAS', 'VY-TIS', 'KA-TĖ', 'LA-PĖ', 'PE-LĖ', 'BI-TĖ', 'NA-MAS', 'ME-DIS', 'BA-TAS',
  'LO-VA', 'KO-JA', 'RAN-KA', 'GĖ-LĖ', 'VAR-LĖ', 'MEŠ-KA', 'SAU-LĖ', 'UO-GA', 'LE-DAI', 'MOR-KA', 'VĖŽ-LYS',
  'DO-MAN-TAS', 'SI-MO-NA', 'IR-MAN-TAS', 'SE-NE-LIS', 'MO-ČIU-TĖ', 'BA-NA-NAS', 'RA-KE-TA', 'MA-ŠI-NA', 'KE-PU-RĖ', 'MĖ-NU-LIS',
  'RO-BO-TAS', 'KA-MUO-LYS', 'O-BUO-LYS', 'ŽI-RA-FA', 'DVI-RA-TIS',
  'TE-LE-FO-NAS', 'KRO-KO-DI-LAS', 'A-NA-NA-SAS', 'AU-TO-BU-SAS', 'PO-MI-DO-RAS', 'DI-NO-ZAU-RAS', 'ČIUL-PI-NU-KAS',
  'HI-PO-PO-TA-MAS',
].map(s => ({ parts: s.split('-'), n: s.split('-').length, w: s.replace(/-/g, '') }));

export const SYLLABLES = ['MA', 'MO', 'MU', 'ME', 'MI', 'LA', 'LO', 'LU', 'SA', 'SO', 'SU', 'TA', 'TO', 'TU',
  'RA', 'RO', 'NA', 'NO', 'KA', 'KO', 'PA', 'PO', 'BA', 'DA', 'DU', 'VA', 'ŠA', 'ŽU'];
// 4 lygis – trijų raidžių skiemenys
export const SYLLABLES3 = ['MAS', 'LIS', 'TAS', 'NAS', 'KAS', 'VAR', 'KAR', 'LAP', 'TOR', 'MED', 'RAN', 'SAU', 'PAS', 'LEN', 'BAL', 'KUR', 'MIŠ', 'DAR'];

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
export const SHAPES_HARD = ['penta', 'hexa', 'trap', 'half', 'cross'];          // 4 lygis
export const SOLIDS = ['cube', 'ball', 'cylinder', 'cone', 'pyramid'];          // 5 lygis – erdviniai kūnai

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
// 4 lygis – atspalviai
export const SHADES = {
  sky: { hex: '#7FD3FF' }, gray: { hex: '#9AA3B5' }, lime: { hex: '#B9E31C' }, navy: { hex: '#16247A' }, sand: { hex: '#EAD2A2' }, wine: { hex: '#8C1236' },
};
// 5 lygis – spalvų maišymas: [pirma, antra, kas išeina]
export const MIXES = [['red', 'yellow', 'orange'], ['blue', 'yellow', 'green'], ['red', 'blue', 'purple'], ['red', 'white', 'pink'], ['black', 'white', 'gray'], ['blue', 'white', 'sky']];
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
  { id: 'dino',   obj: '🦖', who: 'vytis' },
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

const FIRST_ALBUM = ['🦁', '🐯', '🐻', '🐼', '🦊', '🐸', '🐵', '🦄', '🐲', '🦖', '🦕', '🐙', '🦋', '🐞',
  '🐢', '🐬', '🦉', '🐧', '🦒', '🦓', '🐘', '🦔', '🐳', '🚀', '🚒', '🚜', '🚂', '🚁', '⛵', '🏎️', '⚽',
  '🎈', '🌈', '⭐', '🍦', '🍩', '🎂', '🎁', '🏆', '👑'];
// Lipdukų albumai. Lipdukas įsimenamas pagal eilės numerį per visus albumus, todėl naujus albumus dėti tik į galą!
// „@id“ – šeimos narys, „m:id“ ir „m:id:kepurė“ – vedlys.
export const ALBUMS = [
  { id: 'first', name: 'Pirmasis albumas', icon: '🦁', color: '#FFB21F', items: FIRST_ALBUM },
  { id: 'pals', name: 'Šeima ir draugai', icon: '@domantas', color: '#F2648F', items: ['@tetis', '@mama', '@domantas', '@azuolas', '@senelis', '@mociute', '@vytis', '@mikas', '@benas',
    'm:giliukas', 'm:robotas', 'm:dinozauras', 'm:masinyte', 'm:suniukas', 'm:kaciukas', 'm:giliukas:crown', 'm:robotas:party', 'm:dinozauras:wizard', 'm:masinyte:helmet', 'm:suniukas:cowboy', 'm:kaciukas:bow', 'm:giliukas:winter', 'm:dinozauras:glasses', 'm:robotas:tophat'] },
  { id: 'animals', name: 'Gyvūnai', icon: '🐶', color: '#8B5E3C', items: ['🐶', '🐱', '🐭', '🐹', '🐰', '🐮', '🐷', '🐔', '🦆', '🦅', '🦇', '🐺', '🐗', '🐴', '🐝', '🐌', '🦀', '🦑', '🐡', '🦈', '🐊', '🦏', '🐪', '🦌'] },
  { id: 'cars', name: 'Transportas', icon: '🚓', color: '#3D8BFF', items: ['🚗', '🚕', '🚌', '🚎', '🚓', '🚑', '🚚', '🚛', '🚲', '🛵', '🏍️', '🚄', '🚅', '🚇', '🚋', '🚢', '🚤', '✈️', '🛬', '🚠', '🛸', '🛴', '🚟', '🛶'] },
  { id: 'food', name: 'Skanumynai', icon: '🍓', color: '#E8505B', items: ['🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍒', '🍑', '🍍', '🥝', '🥕', '🌽', '🥒', '🍄', '🥐', '🧀', '🍕', '🍔', '🌮', '🍪', '🍫', '🍭'] },
  { id: 'nature', name: 'Gamta', icon: '🌻', color: '#3BA55D', items: ['🌻', '🌹', '🌷', '🌼', '🌸', '🌺', '🌵', '🌴', '🌳', '🌲', '🍀', '🍁', '🍂', '🌾', '🌿', '💐', '☀️', '🌙', '☁️', '❄️', '⚡', '🔥', '💧', '🌊'] },
  { id: 'sport', name: 'Sportas ir žaidimai', icon: '🏀', color: '#F2711C', items: ['🏀', '🏈', '⚾', '🎾', '🏐', '🎱', '🏓', '🏸', '⛸️', '🎿', '🛷', '🥊', '🎳', '🎯', '🏹', '🎣', '🧸', '🧩', '🎮', '🎲', '🏒', '🥌', '🏉', '🥋'] },
  { id: 'party', name: 'Šventė ir menas', icon: '🎪', color: '#A64FE0', items: ['🎸', '🎹', '🎺', '🎻', '🥁', '🎤', '🎧', '🎨', '🎭', '🎪', '🎬', '📷', '🔔', '🎠', '🎡', '🎢', '🎆', '🎉', '🎀', '🎃', '🧙', '🧚', '🧞', '🔮'] },
  { id: 'space', name: 'Kosmosas ir mokslas', icon: '🤖', color: '#3A4AA8', items: ['🌍', '🌕', '🌟', '💫', '☄️', '🌌', '🛰️', '👽', '👾', '🤖', '👨‍🚀', '🔬', '🧪', '🧲', '🔋', '💡', '⚙️', '🔧', '🔨', '⏰', '💻', '📡', '🧬', '🌋'] },
  { id: 'heroes', name: 'Vedlių šventė', icon: 'm:panda:party', color: '#E0673A', items: ['m:zuikis', 'm:lape', 'm:meskiukas', 'm:panda', 'm:pingvinas', 'm:peleda', 'm:varle', 'm:vienaragis', 'm:drakonas', 'm:ateivis', 'm:traktorius', 'm:herojus',
    'm:zuikis:tophat', 'm:lape:bow', 'm:meskiukas:cap', 'm:panda:party', 'm:pingvinas:winter', 'm:peleda:wizard', 'm:varle:crown', 'm:vienaragis:party', 'm:drakonas:helmet', 'm:ateivis:cowboy', 'm:traktorius:cap', 'm:herojus:crown'] },
];
export const STICKERS = ALBUMS.flatMap(a => a.items);
export function albumRange(i) { const from = ALBUMS.slice(0, i).reduce((a, x) => a + x.items.length, 0); return ALBUMS[i].items.map((_, k) => from + k); }
export const albumOf = sticker => ALBUMS.findIndex((_, i) => albumRange(i).includes(sticker));

// Dienos nuotykių lobiai
export const TREASURES = ['💎', '👑', '🗝️', '🧭', '🔭', '🏺', '💰', '🐚', '🔮', '🎩', '🎖️', '⚓', '📜', '🦴', '🥇', '💍',
  '🛡️', '🧳', '🔱', '🕯️', '📿', '🎐', '🏮', '🗿', '⌛', '🔔', '🐉', '🦚', '🦜', '🐠', '🦞', '🌟',
  '🌠', '☄️', '🥈', '🥉', '🏅', '🎗️', '📯', '🏯', '🕰️', '⚜️', '🧿', '🎠', '⛲', '🗽', '🦢', '🏰'];

// Viktorinos temos (klausimai – tools/quiz.txt)
export const QUIZ_TOPICS = ['lietuva', 'vilnius', 'pasaulis', 'gyvunai', 'gamta', 'kosmosas', 'kunas', 'saugumas',
  'dinozaurai', 'pasakos', 'sportas', 'maistas', 'profesijos', 'muzika'];
// Klausimų rinkiniai, kurie yra kitose skiltyse: tema -> pasaulis
export const QUIZ_ELSEWHERE = { misles: 'riddles', masinos: 'cars', mandagumas: 'manners', saugiai: 'manners', kodeksas: 'manners', sveikuolis: 'health', organizmas: 'body' };
const QUIZ_LEVELS = ['lengvi klausimai', 'sunkesni klausimai', 'žinovams', 'tikras iššūkis', 'viktorinos meistrams'];

// Pasauliai ir jų žaidimai (žaidimų moduliai – js/games/*)
export const WORLDS = [
  { id: 'numbers', title: 'Skaičiai',  icon: '🔢', color: '#FF8A3D', games: ['count', 'basket', 'more', 'balloons', 'missing', 'add'] },
  { id: 'letters', title: 'Raidės',    icon: '🔤', color: '#3D8BFF', games: ['abc', 'findletter', 'bubbles', 'first'] },
  { id: 'writing', title: 'Rašymas',   icon: '✏️', color: '#9B6BFF', games: ['trname', 'trfamily', 'trletters', 'trdigits'] },
  { id: 'reading', title: 'Skaitymas', icon: '📖', color: '#22B573', games: ['who', 'syl', 'clap', 'word', 'build'] },
  { id: 'shapes',  title: 'Figūros ir spalvos', icon: '🔺', color: '#FF5C8A', games: ['shape', 'color', 'order', 'puzzle'] },
  { id: 'memory',  title: 'Atmintis ir dėmesys', icon: '🧠', color: '#F5B700', games: ['memory', 'gone', 'simon', 'diff'] },
  { id: 'logic',   title: 'Galvosūkiai', icon: '🧩', color: '#14B8C4', games: ['robot', 'maze', 'sort', 'pattern', 'odd', 'shadow'] },
  { id: 'science', title: 'Tyrinėtojas', icon: '🔬', color: '#2E8B57', games: ['float', 'paint', 'plant', 'season'] },
  { id: 'daily',   title: 'Kasdienybė', icon: '🏡', color: '#5468D4', games: ['clock', 'shop', 'feel'] },
  { id: 'manners', title: 'Geras elgesys', icon: '🤗', color: '#D9569B', games: ['qz_mandagumas', 'qz_saugiai', 'qz_kodeksas'] },
  { id: 'health',  title: 'Sveika mityba', icon: '🥗', color: '#4E9F3D', games: ['plate', 'sugar', 'qz_sveikuolis'] },
  { id: 'body',    title: 'Mano kūnas', icon: 'bd:sirdis', color: '#D8475B', games: ['parts', 'organs', 'systems', 'qz_organizmas'] },
  { id: 'english', title: 'Anglų kalba', icon: 'flag:GB', color: '#2E5FC2', games: ['en_listen', 'en_word', 'en_pairs', 'en_num', 'en_count', 'en_color'] },
  { id: 'cars',    title: 'Mašinos', icon: '🏎️', color: '#D93A3A', games: ['car_logo', 'car_sign', 'car_park', 'qz_masinos'] },
  { id: 'riddles', title: 'Mįslės', icon: '🔮', color: '#A24BC9', games: ['qz_misles'] },
  { id: 'quiz',    title: 'Viktorina', icon: '🏆', color: '#E8703A', games: QUIZ_TOPICS.map(t => 'qz_' + t) },
  // toliau – skiltys su savo langu: js/travel.js, encyc.js, family.js, jokes.js, stories.js, draw.js, studio.js, duel.js, move.js
  { id: 'travel',  title: 'Kelionė po Lietuvą', icon: '🧭', color: '#0E9F77', games: ['cities'] },
  { id: 'encyc',   title: 'Enciklopedija', icon: '📚', color: '#2B7FB8', games: [] },
  { id: 'family',  title: 'Šeimos klausimai', icon: '👨‍👩‍👦', color: '#C94F7C', games: [] },
  { id: 'jokes',   title: 'Juokeliai', icon: '😂', color: '#7DB928', games: [] },
  { id: 'stories', title: 'Pasakos', icon: '🐉', color: '#7C5CE6', games: [] },
  { id: 'draw',    title: 'Piešimas', icon: '🎨', color: '#EC4F9A', games: ['dots'] },
  { id: 'studio',  title: 'Muzikos studija', icon: '🎹', color: '#3F62E0', games: ['song', 'rhythm'] },
  { id: 'duel',    title: 'Žaidimas dviese', icon: '🤝', color: '#1E9E9E', games: [] },
  { id: 'move',    title: 'Judėjimas', icon: '🤸', color: '#F2711C', games: [] },
];

// Žaidimas -> [pavadinimas, ikona, ką reiškia 1–5 lygis]
export const GAME_INFO = {
  count: ['Suskaičiuok', '🍎', ['iki 5', 'iki 10', 'iki 15', 'iki 20', 'tarp kitų daiktų']],
  basket: ['Krepšelis', '🧺', ['iki 5', 'iki 10', 'su sudėtimi', 'trys skaičiai', 'kiek trūksta?']],
  more: ['Kas turi daugiau?', '⚖️', ['ryškus skirtumas', 'daugiau ar mažiau', 'skiriasi vienu', 'trys vaikai', 'palygink sumas']],
  balloons: ['Balionai', '🎈', ['1–5', '1–8', '1–10 ir atgal', 'kas antras', 'dešimtimis iki 100']],
  missing: ['Praleistas skaičius', '🚂', ['iki 7', 'iki 15', 'atgal ir kas antras', 'kas trečias', 'po 5 ir po 10']],
  add: ['Sudėk ir atimk', '➕', ['suma iki 5', 'suma iki 10', 'ir atimtis', 'iki 20', 'paslėptas skaičius']],
  float: ['Skęsta ar plaukia?', '🌊', ['paprasti daiktai', 'vaisiai ir daržovės', 'netikėti daiktai', 'pakeisk bandymą', 'kuris iš trijų?']],
  paint: ['Dažų laboratorija', '🧪', ['dvi spalvos', 'balta ir juoda', 'ką sumaišyti?', 'lašas ar daug?', 'trys spalvos']],
  plant: ['Kaip auga augalas', '🌱', ['ko jam reikia?', 'du vazonai', 'kas bus toliau?', 'kas užaugs?', 'augalo dalys']],
  season: ['Metai ir oras', '🌦️', ['metų laikai', 'ką pasiimti?', 'kas nutiks?', 'kada tai būna?', 'mėnesiai']],
  song: ['Dainelės', '🌈', ['trumpos dainelės', 'ilgesnės', 'šviečia vėliau', 'pagal spalvas', 'iš klausos']],
  rhythm: ['Ritmas', '👏', ['kiek kartų?', 'trumpai ir ilgai', 'du būgnai', 'trys būgnai', 'sunkus ritmas']],
  abc: ['Abėcėlė', '🔤', ['susipažink', 'surask raidę', 'raidžių eilė', 'prieš ir po', 'surikiuok raides']],
  findletter: ['Rask raidę', '🔍', ['3 raidės', 'panašios raidės', 'ir mažosios', '6 raidės', 'raidė žodyje']],
  bubbles: ['Raidžių burbulai', '🎯', ['6 burbulai', '9 burbulai', 'ir mažosios', '15 burbulų', 'dvi raidės iškart']],
  first: ['Pirmoji raidė', '🐱', ['su užuomina', 'visos raidės', 'panašios raidės', 'paskutinė raidė', 'kas prasideda raide?']],
  trname: ['Mano vardas', '@domantas', ['su rodyklėmis', 'su taškeliais', 'savarankiškai', 'mažosios raidės', 'iš atminties']],
  trfamily: ['Artimųjų vardai', '@mama', ['trumpi vardai', 'ilgesni vardai', 'ilgi vardai', 'mažosios raidės', 'iš atminties']],
  trletters: ['Raidės', '✏️', ['tiesios raidės', 'apvalios raidės', 'visa abėcėlė', 'mažosios raidės', 'iš atminties']],
  trdigits: ['Skaičiai', '🔢', ['1–5', '0–9', 'savarankiškai', 'iš atminties', 'suskaičiuok ir parašyk']],
  who: ['Kas čia?', '@senelis', ['3 žodžiai', '4 žodžiai', 'vardai', 'mažosios raidės', 'perskaityk pats']],
  syl: ['Skiemenys', '👂', ['3 skiemenys', '4 skiemenys', 'panašūs', 'iš trijų raidžių', 'sujunk į žodį']],
  clap: ['Kiek skiemenų?', '👏', ['suskaidyta', 'visas žodis', 'tik paveikslėlis', 'ilgiausias žodis', 'surask pagal skaičių']],
  word: ['Žodis ir paveikslėlis', '🖼️', ['trumpi žodžiai', 'ilgesni', 'panašūs žodžiai', 'perskaityk pats', 'mažosios raidės']],
  build: ['Sudėliok žodį', '🧩', ['su užuomina', 'be užuominos', 'su papildomomis', 'ilgi žodžiai', 'tik iš klausos']],
  shape: ['Rask figūrą', '🔺', ['5 figūros', '8 figūros', 'panašios, pasuktos', 'daugiakampiai', 'kubas, rutulys…']],
  color: ['Spalvos', '🎨', ['4 spalvos', '7 spalvos', '10 spalvų', 'atspalviai', 'maišyk spalvas']],
  order: ['Nuo mažo iki didelio', '📏', ['3 daiktai', '4 daiktai', '5 daiktai ir atgal', '6 daiktai', 'tikri dydžiai']],
  puzzle: ['Figūrų dėlionė', '🏠', ['spalvota užuomina', 'be spalvų', 'daug detalių', 'dideli paveikslai', 'tik siluetas']],
  memory: ['Šeimos kortelės', '🃏', ['3 poros', '4 poros', '6 porų', '8 poros', '10 porų']],
  gone: ['Kas dingo?', '🎩', ['3 daiktai', '4 daiktai', '6 daiktai', '8 daiktai', 'dingsta du']],
  simon: ['Pakartok melodiją', '🎵', ['2–3 garsai', '3–4 garsai', '4–6 garsai', '5 mygtukai', '6 mygtukai']],
  maze: ['Labirintas', '🌀', ['mažas', 'vidutinis', 'didelis', 'milžiniškas', 'su dovana']],
  sort: ['Rūšiuok', '📦', ['2 dėžės', 'panašūs daiktai', '3 dėžės', '4 dėžės', 'pagal savybę']],
  pattern: ['Kas bus toliau?', '🔁', ['paprasta seka', 'ilgesnė seka', 'sudėtinga seka', 'tarpas viduryje', 'figūra ir spalva']],
  odd: ['Kas netinka?', '🤔', ['3 daiktai', '4 daiktai', 'panašūs daiktai', 'pagalvok kodėl', 'gudruoliams']],
  shadow: ['Šešėliai', '👤', ['3 šešėliai', '4 šešėliai', 'panašūs', 'apverstas šešėlis', 'pusė šešėlio']],
  diff: ['Rask skirtumus', '🔎', ['3 skirtumai', '5 skirtumai', '7 skirtumai', '9 skirtumai', '11 skirtumų']],
  robot: ['Vesk robotuką', '🤖', ['3 žingsniai', 'su kliūtimis', 'su pakartojimu', 'paimk bateriją', 'baterija ir pakartojimas']],
  clock: ['Kiek valandų?', '🕐', ['sveikos valandos', 'pusvalandžiai', 'dienos eilė', 'ketvirčiai', 'kiek bus po…?']],
  shop: ['Parduotuvė', '🛒', ['2 prekės', '3 prekės', 'iš atminties, su grąža', '4 prekės', 'grąža iš 20 €']],
  feel: ['Kaip jaučiasi?', '😊', ['3 jausmai', '6 jausmai', 'kaip pasielgti', 'nauji jausmai', 'sunkūs sprendimai']],
  qz_mandagumas: ['Stebuklingi žodžiai', '🙏', ['ačiū ir prašau', 'atsiprašau', 'labas ir skanaus', 'ką pasakysi?', 'kas pamiršta?']],
  qz_saugiai: ['Saugiai elkis', '🛡️', ['svetimi žmonės', 'namie', 'jei pasiklydai', 'kūnas ir paslaptys', 'gudrūs atvejai']],
  qz_kodeksas: ['Gražu ar negražu?', '👍', ['prie stalo', 'namie', 'darželyje', 'tarp žmonių', 'tikras draugas']],
  plate: ['Kasdien ar retkarčiais?', '🥦', ['vaisiai ir saldumynai', 'gėrimai', 'apsimetėliai', 'maisto grupės', 'sveikuolio lėkštė']],
  sugar: ['Cukraus detektyvas', '🔎', ['kur daugiau cukraus?', 'iš trijų', 'kiek kubelių?', 'kuo pakeisti?', '5 kubeliai per dieną']],
  qz_sveikuolis: ['Sveikuolio paslaptys', '💪', ['vanduo', 'vaisiai ir daržovės', 'cukrus ir dantys', 'geri įpročiai', 'iš kur jėgos?']],
  parts: ['Kūno dalys', '🧍', ['galva, ranka, koja…', 'petys, kelis, blauzda…', 'veidas', 'plaštaka ir pirštai', 'kam ji reikalinga?']],
  organs: ['Kas viduje?', 'bd:plauciai', ['5 organai', '8 organai', 'ką jis veikia?', 'sudėk į vietas', 'obuolio ir oro kelionė']],
  systems: ['Kūno sistemos', 'bs:kraujotaka', ['atpažink', 'ką ji daro?', 'rūšiuok organus', 'spėk, kas nutiks', 'kas dabar dirba?']],
  qz_organizmas: ['Kūno paslaptys', '🔬', ['pojūčiai', 'kaulai ir raumenys', 'širdis ir plaučiai', 'smegenys', 'nuostabus kūnas']],
  cities: ['Lietuvos miestai', '🗺️', ['5 didieji miestai', '13 miestų', 'be užuominų', 'šiaurė, pietūs…', 'sudėk į žemėlapį']],
  encyc: ['Enciklopedija', '📚', ['', '', '', '', '']],
  travel: ['Kelionė po Lietuvą', '🧭', ['bronzinis antspaudas', 'sidabrinis', 'auksinis', '', '']],
  en_listen: ['Klausyk ir rask', '👂', ['gyvūnai', 'ir maistas', 'visas klausimas', '5 paveikslėliai', 'visi žodžiai']],
  en_word: ['Kaip angliškai?', '💬', ['gyvūnai', 'maistas', 'daiktai ir gamta', 'panašūs žodžiai', 'mandagūs žodžiai']],
  en_pairs: ['Angliškos poros', '🃏', ['3 poros', '4 poros', '6 porų', '8 poros', '10 porų']],
  en_num: ['Skaičiai angliškai', 'num:7', ['nuo 1 iki 5', 'nuo 1 iki 10', 'nuo 1 iki 15', 'nuo 11 iki 20', 'dešimtys iki 100']],
  en_count: ['Skaičiuok angliškai', '🦆', ['iki 5', 'iki 10', 'skaičiai žodžiais', 'sudėtis', 'ir atimtis']],
  en_color: ['Spalvos angliškai', '🌈', ['4 spalvos', '10 spalvų', 'spalva ir figūra', 'ir skaičius', '6 kortelės']],
  car_logo: ['Atspėk ženkliuką', 'logo:audi', ['6 markės', '12 markių', '20 markių', 'surask ženkliuką', 'pusė ženkliuko']],
  car_sign: ['Kelio ženklai', 'sign:stop', ['svarbiausi', 'daugiau ženklų', 'retesni ženklai', 'surask ženklą', 'įspėja ar draudžia?']],
  car_park: ['Išlaisvink mašiną', '🅿️', ['2–3 ėjimai', '4–5 ėjimai', '6–7 ėjimai', '8–10 ėjimų', '11–14 ėjimų']],
  dots: ['Sujunk taškelius', '✨', ['iki 8', 'iki 10', 'iki 18', 'raidės iš eilės', 'dešimtys, poros, atgal']],
  qz_masinos: ['Mašinų viktorina', '🚒', QUIZ_LEVELS],
  qz_misles: ['Mįslės', '🔮', ['lengvos mįslės', 'kas čia?', 'senolių mįslės', 'gudrios mįslės', 'mįslių meistrams']],
  qz_lietuva: ['Lietuva', 'flag:LT', QUIZ_LEVELS],
  qz_vilnius: ['Vilnius', 'tower', QUIZ_LEVELS],
  qz_pasaulis: ['Apie viską', '💡', QUIZ_LEVELS],
  qz_gyvunai: ['Gyvūnai', '🦁', QUIZ_LEVELS],
  qz_gamta: ['Gamta', '🌳', QUIZ_LEVELS],
  qz_kosmosas: ['Kosmosas', '🚀', QUIZ_LEVELS],
  qz_kunas: ['Kūnas ir sveikata', '💪', QUIZ_LEVELS],
  qz_saugumas: ['Saugumas', '🚦', QUIZ_LEVELS],
  qz_dinozaurai: ['Dinozaurai', '🦖', QUIZ_LEVELS],
  qz_pasakos: ['Pasakos', '🏰', QUIZ_LEVELS],
  qz_sportas: ['Sportas', '🏀', QUIZ_LEVELS],
  qz_maistas: ['Maistas', '🍕', QUIZ_LEVELS],
  qz_profesijos: ['Profesijos', '👷', QUIZ_LEVELS],
  qz_muzika: ['Muzika ir menas', '🎨', QUIZ_LEVELS],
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
