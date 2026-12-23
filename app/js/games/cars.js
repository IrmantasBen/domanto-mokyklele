// Mašinos: automobilių markių ženkliukai ir kelio ženklai (piešiniai – js/car-art.js).
// Frazės: car:<id> – markės pavadinimas, carf:<id> – įdomybė, sign:<id> – ženklo reikšmė, signf:<id> – paaiškinimas.
import '../car-art.js';
import { shuffle, sample, pick } from '../data.js';
import { el } from '../ui.js';
import { pic } from '../art.js';
import * as audio from '../audio.js';
import { askAloud } from './quiz.js';

const BRANDS = [
  ['audi', 'Audi'], ['bmw', 'BMW'], ['mercedes', 'Mercedes'], ['vw', 'Volkswagen'], ['toyota', 'Toyota'], ['opel', 'Opel'],
  ['volvo', 'Volvo'], ['renault', 'Renault'], ['citroen', 'Citroën'], ['mazda', 'Mazda'], ['honda', 'Honda'], ['ford', 'Ford'],
  ['skoda', 'Škoda'], ['kia', 'Kia'], ['hyundai', 'Hyundai'], ['nissan', 'Nissan'], ['tesla', 'Tesla'], ['mitsubishi', 'Mitsubishi'], ['subaru', 'Subaru'], ['chevrolet', 'Chevrolet'],
].map(([id, name]) => ({ id, name }));

const SIGNS = ['stop', 'crossing', 'parking', 'kids', 'hospital', 'bus',
  'noentry', 'bikepath', 'light', 'speed50', 'walk', 'animals',
  'round', 'works', 'nobike', 'yield', 'slippery', 'noped', 'train', 'right', 'fuel'];
// Ką ženklas daro (pirmumo ženklų „Stop“ ir „Duok kelią“ čia nėra – jie atskira grupė)
const GROUPS = {
  warn: ['kids', 'light', 'animals', 'works', 'slippery', 'train'],
  ban: ['noentry', 'speed50', 'nobike', 'noped'],
  must: ['bikepath', 'walk', 'round', 'right'],
  info: ['parking', 'hospital', 'bus', 'fuel', 'crossing'],
};

// Tekstas ant kortelės – tas pats, ką sako balsas (be taško)
const text = id => audio.phraseText(id).replace(/[.!]$/, '');

// Paveikslėlis kortelėje, atsakymai – žodžiais (perskaitomi balsu)
async function nameIt(api, { picture, cls, q, target, options, idOf, label, after }) {
  api.clear();
  const card = el('div', 'quiz-q pic-q ' + cls), p = pic(picture, 'big');
  if (api.level === 5) p.classList.add(pick(['cut-l', 'cut-r', 'cut-t', 'cut-b']));
  const line = el('span', '', text(q));
  card.append(p, line);
  api.stage.appendChild(card);
  await askAloud(api, {
    card, q: [q], after,
    opts: options.map(o => ({ t: label(o), id: idOf(o), ok: o === target })),
    onRight() { p.className = 'pic big'; line.textContent = text(after[after.length - 1]); card.classList.add('fact'); },
  });
}

export const car_logo = {
  id: 'car_logo', world: 'cars', tasks: 6,
  async play(api) {
    await audio.texts();
    const L = api.level, pool = BRANDS.slice(0, [6, 12, 20, 20, 20][L - 1]);
    // aukštesniuose lygiuose dažniau klausiama naujų markių
    const fresh = L === 2 ? pool.slice(6) : L === 3 ? pool.slice(12) : [], targets = shuffle([...sample(fresh, 4), ...sample(pool.filter(b => !fresh.includes(b)), 6)].slice(0, api.tasks));
    if (L !== 4) api.screen.classList.add('quiz-mode');
    for (const b of targets) {
      if (!api.alive) return;
      const others = sample(pool.filter(x => x !== b), L === 1 ? 2 : L === 4 ? 5 : 3), options = shuffle([b, ...others]);
      if (L === 4) {
        api.clear();
        const name = el('div', 'read-card', b.name);
        api.stage.appendChild(name);
        api.prompt('car:find', 'car:' + b.id);
        await api.choose(options.map(o => ({ node: pic('logo:' + o.id), correct: o === b, say: ['car:' + b.id] })), 'pics');
      } else {
        await nameIt(api, { picture: 'logo:' + b.id, cls: 'logo-q', q: L === 5 ? 'car:half' : 'car:q', target: b, options, idOf: o => 'car:' + o.id, label: o => o.name, after: ['carf:' + b.id] });
      }
      api.step();
    }
  },
};

export const car_sign = {
  id: 'car_sign', world: 'cars', tasks: 6,
  async play(api) {
    await audio.texts();
    const L = api.level;
    if (L === 5) return signGroups(api);
    const pool = SIGNS.slice(0, [6, 12, 21, 21][L - 1]), fresh = L === 2 ? pool.slice(6) : L === 3 ? pool.slice(12) : [];
    const targets = shuffle([...sample(fresh, 4), ...sample(pool.filter(s => !fresh.includes(s)), 6)].slice(0, api.tasks));
    if (L !== 4) api.screen.classList.add('quiz-mode');
    for (const s of targets) {
      if (!api.alive) return;
      const options = shuffle([s, ...sample(pool.filter(x => x !== s), L === 1 ? 2 : L === 4 ? 4 : 3)]);
      if (L === 4) {
        api.clear();
        api.stage.appendChild(el('div', 'read-card small', text('sign:' + s)));
        api.prompt('sign:find', 'sign:' + s);
        await api.choose(options.map(o => ({ node: pic('sign:' + o), correct: o === s, say: ['signf:' + s] })), 'pics large');
      } else {
        await nameIt(api, { picture: 'sign:' + s, cls: 'sign-q', q: 'sign:q', target: s, options, idOf: o => 'sign:' + o, label: o => text('sign:' + o), after: ['signf:' + s] });
      }
      api.step();
    }
  },
};

// 5 lygis: pagal formą ir spalvą atpažink, kuris ženklas įspėja, draudžia, liepia ar praneša
async function signGroups(api) {
  const kinds = Object.keys(GROUPS), order = [...shuffle(kinds), ...shuffle(kinds)].slice(0, api.tasks), used = [];
  for (const kind of order) {
    if (!api.alive) return;
    api.clear();
    const s = pick(GROUPS[kind].filter(x => !used.includes(x)));
    used.push(s);
    api.prompt('signg:' + kind);
    const others = kinds.filter(k => k !== kind).map(k => pick(GROUPS[k]));
    await api.choose(shuffle([s, ...others]).map(o => ({ node: pic('sign:' + o), correct: o === s, say: ['sign:' + s] })), 'pics large');
    api.step();
  }
}
