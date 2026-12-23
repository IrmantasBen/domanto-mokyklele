// Mažasis tyrinėtojas: „Augalas“ (ko jam reikia, kaip jis auga) ir „Metai ir oras“.
// Frazės: pl:* – augalai, sea:* – metų laikai, wx:* – oras, chg:* – kas nutiks, mon:* – mėnesiai.
import { shuffle, sample, pick, range } from '../data.js';
import { el, wait, animate } from '../ui.js';
import { pic } from '../art.js';
import { addPics } from '../pics.js';
import { askAloud } from './quiz.js';
import { guess } from './science.js';
import * as audio from '../audio.js';

// ---------- augalas ----------
// Vazonas: stage 0 – tik žemė, 1 – daigelis, 2 – lapeliai, 3 – pumpuras, 4 – žiedas; wilt – nuvytęs, pot – be vazono ('table', 'stone')
export function plantSVG(stage, { wilt = false, pot = 'pot' } = {}) {
  const g = wilt ? '#B59A5B' : '#3FB567', dk = wilt ? '#8F7740' : '#2F8E45', h = [0, 14, 30, 44, 50][stage], top = 78 - h;
  const leaf = (y, s, k) => `<path transform="translate(50 ${y}) scale(${s} ${wilt ? 1 : 1})" d="${wilt ? 'M0 0 Q12 2 16 16 Q4 14 0 0Z' : 'M0 0 Q8 -14 22 -12 Q18 2 0 0Z'}" fill="${g}" stroke="${dk}" stroke-width="1.500" opacity="${k}"/>`;
  const flower = `<g transform="translate(50 ${top})">${range(0, 5).map(i => `<ellipse rx="6.500" ry="10" transform="rotate(${i * 60}) translate(0 -10)" fill="#FF7EB9" stroke="#E0559A" stroke-width="1"/>`).join('')}<circle r="7" fill="#FFD21F" stroke="#E0A800" stroke-width="1.500"/></g>`;
  const bud = `<g transform="translate(50 ${top})"><path d="M0 4 Q-10 -4 0 -18 Q10 -4 0 4Z" fill="#FF7EB9"/><path d="M-6 4 Q-6 -5 0 -7 Q6 -5 6 4Z" fill="${dk}"/></g>`;
  const base = { pot: '<path d="M26 80 H74 L68 98 H32Z" fill="#D9753E"/><rect x="23" y="75" width="54" height="8" rx="3.500" fill="#E88B54"/><ellipse cx="50" cy="77" rx="23" ry="3" fill="#6B4423"/>',
    ground: '<path d="M2 78 Q50 70 98 78 V98 H2Z" fill="#6B4423"/><path d="M2 78 Q50 70 98 78" stroke="#4CB463" stroke-width="4" fill="none"/>',
    table: '<rect x="4" y="80" width="92" height="8" rx="3" fill="#B9762F"/><path d="M16 88 V99 M84 88 V99" stroke="#8B5A2B" stroke-width="6"/>' }[pot];
  const seed = pot !== 'pot' && stage === 0 ? `<ellipse cx="50" cy="${pot === 'table' ? 76 : 86}" rx="6" ry="4" fill="#E3B77C" stroke="#8B5A2B" stroke-width="1.500"/>` : '';
  const stem = stage ? `<path d="M50 78 Q${wilt ? 60 : 47} ${78 - h / 2} 50 ${top}" stroke="${dk}" stroke-width="3.400" fill="none" stroke-linecap="round"/>` : '';
  const leaves = stage === 1 ? leaf(66, 0.6, 1) + leaf(66, -0.6, 1) : stage >= 2 ? leaf(68, 1, 1) + leaf(62, -1, 1) + (stage >= 3 ? leaf(52, 0.8, 1) + leaf(48, -0.8, 1) : '') : '';
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${stem}${leaves}${stage === 3 ? bud : stage >= 4 ? flower : ''}${base}${seed}</svg>`;
}
const plant_ = (stage, o) => { const d = el('div', 'pic plant-pic'); d.innerHTML = plantSVG(stage, o); return d; };

const NEEDS = [['soil', 'sci:soil'], ['water', '💧'], ['sun', '☀️'], ['air', '🌬️']];
const SILLY = ['🍭', '🧦', '🎧', '⚽', '🧸', '🍕', '🕶️', '🥁', '📱', '🧀', '🚗', '🎈'];
addPics('sci', {
  soil: '<path d="M8 84 Q20 44 50 42 Q80 44 92 84 Q50 96 8 84Z" fill="#6B4423"/><g fill="#8B5A2B"><circle cx="34" cy="66" r="5"/><circle cx="60" cy="58" r="4"/><circle cx="70" cy="74" r="5"/><circle cx="48" cy="80" r="4"/></g><path d="M54 40 L70 10" stroke="#B9762F" stroke-width="6" stroke-linecap="round"/><path d="M42 34 L62 44 L54 62 Q38 58 42 34Z" fill="#9AA6BC"/>',
  cone: '<path d="M50 8 Q82 28 76 66 Q70 94 50 94 Q30 94 24 66 Q18 28 50 8Z" fill="#8B5A2B"/><g fill="none" stroke="#5E3A1E" stroke-width="3.400"><path d="M28 40 Q38 52 50 40 Q62 52 72 40 M25 56 Q38 68 50 56 Q62 68 75 56 M28 72 Q38 84 50 72 Q62 84 72 72 M36 26 Q43 36 50 26 Q57 36 64 26"/></g>',
  pip: '<path d="M50 14 Q78 46 70 72 Q64 90 50 90 Q36 90 30 72 Q22 46 50 14Z" fill="#7A4A21"/><path d="M42 40 Q36 58 42 74" stroke="#B9854A" stroke-width="5" fill="none" stroke-linecap="round"/>',
  sunseed: '<path d="M50 6 Q80 46 72 76 Q66 96 50 96 Q34 96 28 76 Q20 46 50 6Z" fill="#2B2B33"/><path d="M50 12 V92 M40 30 Q32 56 40 86 M60 30 Q68 56 60 86" stroke="#F4F4F4" stroke-width="4" fill="none" stroke-linecap="round"/>',
  corn: '<path d="M50 14 Q82 22 78 56 Q70 88 50 90 Q30 88 22 56 Q18 22 50 14Z" fill="#FFC531" stroke="#D98F0E" stroke-width="3"/><path d="M36 74 Q50 62 64 74 Q58 88 50 88 Q42 88 36 74Z" fill="#FFF1C9"/>',
  fluff: '<path d="M50 50 V92" stroke="#A9B4C8" stroke-width="2.600"/><ellipse cx="50" cy="93" rx="3.500" ry="6" fill="#8B5A2B"/><g stroke="#C9D2E0" stroke-width="2.400" stroke-linecap="round"><path d="M50 50 L18 22 M50 50 L32 12 M50 50 L50 8 M50 50 L68 12 M50 50 L82 22 M50 50 L88 38 M50 50 L12 38"/></g>',
  pea: '<circle cx="50" cy="52" r="32" fill="#8BD94C" stroke="#5FA52C" stroke-width="3"/><path d="M34 40 Q42 28 56 30" stroke="#D8F7B8" stroke-width="6" fill="none" stroke-linecap="round"/>',
  appletree: '<rect x="43" y="56" width="14" height="40" rx="4" fill="#8B5A2B"/><circle cx="50" cy="36" r="30" fill="#4CB463"/><circle cx="26" cy="48" r="17" fill="#4CB463"/><circle cx="74" cy="48" r="17" fill="#4CB463"/><g fill="#F2343B"><circle cx="38" cy="28" r="5.500"/><circle cx="60" cy="22" r="5.500"/><circle cx="54" cy="44" r="5.500"/><circle cx="26" cy="50" r="5.500"/><circle cx="76" cy="46" r="5.500"/></g>',
  oak: '<rect x="42" y="54" width="16" height="42" rx="4" fill="#7B4F2C"/><circle cx="50" cy="32" r="28" fill="#6BA539"/><circle cx="24" cy="44" r="18" fill="#6BA539"/><circle cx="76" cy="44" r="18" fill="#6BA539"/><circle cx="50" cy="50" r="16" fill="#7DB947"/><g fill="#B9762F"><ellipse cx="32" cy="38" rx="4" ry="5.500"/><ellipse cx="62" cy="28" rx="4" ry="5.500"/><ellipse cx="72" cy="50" rx="4" ry="5.500"/><ellipse cx="46" cy="50" rx="4" ry="5.500"/></g>',
  dandelion: '<path d="M50 44 Q46 70 50 96" stroke="#2F8E45" stroke-width="5" fill="none"/><path d="M50 92 Q26 88 14 70 Q34 70 50 92Z M50 92 Q74 88 86 70 Q66 70 50 92Z" fill="#4CB463"/><circle cx="50" cy="30" r="22" fill="#FFD21F"/><g stroke="#E0A800" stroke-width="2.600" stroke-linecap="round"><path d="M50 30 V12 M50 30 L64 18 M50 30 L68 32 M50 30 L62 44 M50 30 V48 M50 30 L38 44 M50 30 L32 32 M50 30 L36 18"/></g>',
  peas: '<path d="M6 40 Q50 96 94 40 Q86 76 50 78 Q14 76 6 40Z" fill="#4CB463"/><g fill="#A8E66A" stroke="#5FA52C" stroke-width="2"><circle cx="30" cy="58" r="9"/><circle cx="50" cy="64" r="10"/><circle cx="70" cy="58" r="9"/></g><path d="M94 40 Q92 26 80 22" stroke="#2F8E45" stroke-width="4" fill="none" stroke-linecap="round"/>',
  roots: '<path d="M50 4 V46" stroke="#2F8E45" stroke-width="7"/><path d="M4 42 H96" stroke="#8B5A2B" stroke-width="5"/><g stroke="#C9A06A" stroke-width="5" fill="none" stroke-linecap="round"><path d="M50 44 V92 M50 54 Q34 60 26 82 M50 54 Q66 60 74 82 M50 66 Q42 72 40 90 M50 66 Q58 72 60 90"/></g>',
  stem: '<path d="M50 96 V8" stroke="#2F8E45" stroke-width="13" stroke-linecap="round"/><path d="M50 60 Q24 56 16 34 Q42 32 50 60Z M50 44 Q76 40 84 18 Q58 16 50 44Z" fill="#A9DDB2"/>',
  leafpart: '<path d="M12 88 Q4 30 88 10 Q96 80 30 82 Q22 82 12 88Z" fill="#4CB463" stroke="#2F8E45" stroke-width="3"/><path d="M14 86 Q40 50 80 20 M36 62 L34 40 M36 62 L60 62 M54 44 L52 26 M54 44 L76 44" stroke="#2F8E45" stroke-width="3" fill="none"/>',
  dry: '<path d="M4 20 H96" stroke="#8B5A2B" stroke-width="4"/><path d="M30 20 L20 28 L10 44 L22 52 L28 46 V88 H72 V46 L78 52 L90 44 L80 28 L70 20 Q50 34 30 20Z" fill="#3D8BFF"/><rect x="28" y="13" width="6" height="14" rx="2" fill="#FFC531"/><rect x="66" y="13" width="6" height="14" rx="2" fill="#FFC531"/>',
  wet: '<path d="M4 20 H96" stroke="#8B5A2B" stroke-width="4"/><path d="M30 20 L20 28 L10 44 L22 52 L28 46 V88 H72 V46 L78 52 L90 44 L80 28 L70 20 Q50 34 30 20Z" fill="#2360C4"/><rect x="28" y="13" width="6" height="14" rx="2" fill="#FFC531"/><rect x="66" y="13" width="6" height="14" rx="2" fill="#FFC531"/><g fill="#7FD3FF"><path d="M38 90 q5 7 0 9 q-5 -2 0 -9z M52 88 q5 7 0 9 q-5 -2 0 -9z M64 90 q5 7 0 9 q-5 -2 0 -9z"/></g>',
  puddle: '<path d="M6 66 Q10 46 36 50 Q56 38 74 50 Q98 52 94 68 Q88 84 56 82 Q14 88 6 66Z" fill="#5AB4EC"/><path d="M24 62 Q36 56 50 60 M58 70 Q68 66 78 68" stroke="#D5F0FF" stroke-width="4" fill="none" stroke-linecap="round"/>',
  icepuddle: '<path d="M6 66 Q10 46 36 50 Q56 38 74 50 Q98 52 94 68 Q88 84 56 82 Q14 88 6 66Z" fill="#DDF3FF" stroke="#8CC8EA" stroke-width="3"/><path d="M30 58 L46 70 L40 78 M46 70 L66 60 L80 66" stroke="#8CC8EA" stroke-width="3" fill="none"/><text x="50" y="38" text-anchor="middle" font-size="26">❄️</text>',
  nopuddle: '<path d="M6 66 Q10 46 36 50 Q56 38 74 50 Q98 52 94 68 Q88 84 56 82 Q14 88 6 66Z" fill="#D9C7A3" stroke="#B9A277" stroke-width="2.600" stroke-dasharray="6 5"/><path d="M34 44 q-6 -8 0 -16 q6 -8 0 -16 M52 40 q-6 -8 0 -16 q6 -8 0 -16 M70 44 q-6 -8 0 -16 q6 -8 0 -16" stroke="#9BC9E6" stroke-width="3.400" fill="none" stroke-linecap="round"/>',
  melted: '<path d="M8 78 Q14 62 36 66 Q56 56 74 66 Q96 68 92 80 Q84 92 54 90 Q16 94 8 78Z" fill="#8FD0F5"/><path d="M34 76 L62 72 L36 82Z" fill="#FF8A1F"/><circle cx="68" cy="78" r="3.400" fill="#2B2B33"/><circle cx="26" cy="80" r="3.400" fill="#2B2B33"/><path d="M48 44 h26 v-14 h-18 v14" fill="#2B3350"/><path d="M42 46 h38" stroke="#2B3350" stroke-width="5" stroke-linecap="round"/>',
  icemelt: '<path d="M38 50 H62 L52 94 Q50 97 48 94Z" fill="#E0A35B" stroke="#B9762F" stroke-width="2"/><path d="M30 50 Q30 34 50 36 Q70 34 70 50 Q74 66 66 70 Q62 60 58 52 Q50 60 42 52 Q40 78 33 76 Q28 66 30 50Z" fill="#FFB3CF"/><path d="M14 94 Q24 86 34 92 Q30 98 18 98Z" fill="#FFB3CF"/>',
  kite: '<path d="M56 4 L88 42 L56 72 L30 36Z" fill="#F2343B"/><path d="M56 4 L88 42 L58 40Z" fill="#FFC531"/><path d="M58 40 L56 72 L30 36Z" fill="#3D8BFF"/><path d="M56 4 L56 72 M30 36 L88 42" stroke="#26304A" stroke-width="2.400"/><path d="M56 72 Q40 78 46 86 Q54 94 28 97" stroke="#26304A" stroke-width="2.600" fill="none"/><path d="M42 80 l10 -3 -2 9z M36 96 l8 -8 2 9z" fill="#22B573"/>',
  tap: '<path d="M22 26 H78 V94 H22Z" fill="#E9F6FF" stroke="#8CC8EA" stroke-width="4"/><path d="M24 48 H76 V92 H24Z" fill="#5AB4EC"/>',
  icecube: '<path d="M22 26 H78 V94 H22Z" fill="#E9F6FF" stroke="#8CC8EA" stroke-width="4"/><path d="M24 44 H76 V92 H24Z" fill="#CDEBFB"/><path d="M34 54 L48 66 L42 80 M58 52 L66 70 L56 86" stroke="#8CC8EA" stroke-width="3.400" fill="none"/>',
});

const TRIALS = [                                              // bandymai: kuris augalas užaugs
  { id: 'water', a: '💧', b: '🚫' }, { id: 'light', a: '☀️', b: '🌑' }, { id: 'warm', a: '🌡️', b: '❄️' }, { id: 'soil', a: 'sci:soil', b: '🍽️', dry: true }, { id: 'care', a: '💧', b: '🌊', flood: true },
];
const SEEDS = [['acorn', 'acorn', 'sci:oak'], ['apple', 'sci:pip', 'sci:appletree'], ['sun', 'sci:sunseed', '🌻'], ['corn', 'sci:corn', '🌽'], ['cone', 'sci:cone', '🌲'], ['fluff', 'sci:fluff', 'sci:dandelion'], ['pea', 'sci:pea', 'sci:peas']];
const PARTS = [['roots', 'sci:roots'], ['stem', 'sci:stem'], ['leaf', 'sci:leafpart'], ['flower', '🌸']];

export const plant = {
  id: 'plant', world: 'science', tasks: 4,
  play: api => [plantNeeds, plantTrial, plantStages, plantSeeds, plantParts][api.level - 1](api),
};
// 1 lygis: ko reikia augalui – kas kartą jis paauga
async function plantNeeds(api) {
  api.screen.classList.add('cap-top');
  const order = [NEEDS[0], ...shuffle(NEEDS.slice(1))];
  for (let t = 0; t < api.tasks; t++) {
    if (!api.alive) return;
    api.clear();
    const [id, p] = order[t], pot = plant_(t, { pot: t ? 'pot' : 'table' });
    pot.classList.add('big'); api.stage.appendChild(pot);
    api.prompt(t ? 'pl:need2' : 'pl:need');
    await api.choose(shuffle([p, ...sample(SILLY, 2)]).map(x => ({ node: pic(x), correct: x === p, say: ['pl:need:' + id],
      onPick: x === p ? () => { pot.innerHTML = plantSVG(t + 1, { pot: 'pot' }); animate(pot, 'pop', 500); audio.sfx.sparkle(); } : null })), 'pics large');
    api.step();
  }
}
// 2 lygis: bandymas su dviem vazonais
async function plantTrial(api) {
  api.screen.classList.add('cap-top');
  for (const x of sample(TRIALS, api.tasks)) {
    if (!api.alive) return;
    api.clear();
    const sky = el('div', 'days', '<span>☀️</span><b>1</b>');
    api.stage.appendChild(sky);
    const card = (good) => {
      const n = el('div', 'trial'), p = plant_(1, { pot: !good && x.dry ? 'table' : 'pot' });
      n.append(pic(good ? x.a : x.b), p);
      return { n, p };
    };
    const good = card(true), bad = card(false);
    if (x.dry) { good.p.innerHTML = plantSVG(0, { pot: 'ground' }); bad.p.innerHTML = plantSVG(0, { pot: 'table' }); }
    await guess(api, { ask: 'pl:try:' + x.id, cls: 'two-panels trials', fact: 'pl:try:' + x.id + ':f', opts: shuffle([{ node: good.n, ok: true }, { node: bad.n, ok: false }]),
      async reveal() {
        for (let d = 1; d <= 4; d++) {                        // bėga dienos
          sky.innerHTML = '<span>🌙</span><b></b>'; await wait(260);
          sky.innerHTML = `<span>☀️</span><b>${d + 1}</b>`; audio.sfx.count(d * 2);
          good.p.innerHTML = plantSVG(Math.min(4, x.dry ? d : d + 1), { pot: x.dry ? 'ground' : 'pot' });
          if (!x.dry && d >= 2) bad.p.innerHTML = plantSVG(d >= 3 ? 2 : 1, { wilt: true });
          await wait(420);
        }
      } });
    api.step();
  }
}
// 3 lygis: kas bus toliau
async function plantStages(api) {
  api.screen.classList.add('cap-top');
  for (let t = 0; t < api.tasks; t++) {
    if (!api.alive) return;
    api.clear();
    const row = el('div', 'stages'), hole = el('div', 'stage-q', '?');
    for (let s = Math.max(0, t - 1); s <= t; s++) row.append(plant_(s, { pot: 'ground' }), el('div', 'op', '➜'));
    row.appendChild(hole);
    api.stage.appendChild(row);
    api.prompt(t ? 'pl:next' : 'pl:next1');
    const others = sample(range(0, 4).filter(s => s !== t + 1), 2);
    await api.choose(shuffle([t + 1, ...others]).map(s => ({ node: plant_(s, { pot: 'ground' }), correct: s === t + 1, say: ['pl:stage:' + (t + 1)],
      onPick: s === t + 1 ? () => hole.replaceWith(plant_(s, { pot: 'ground' })) : null })), 'pics large');
    api.step();
  }
}
// 4 lygis: kas užaugs iš šios sėklos
async function plantSeeds(api) {
  api.screen.classList.add('cap-top');
  for (const [id, seed, big] of sample(SEEDS, api.tasks)) {
    if (!api.alive) return;
    api.clear();
    const box = el('div', 'word-pic');
    box.appendChild(pic(seed, 'big'));
    api.stage.appendChild(box);
    await guess(api, { ask: 'pl:seed:' + id, cls: 'pics large', fact: 'pl:seed:' + id + ':f', opts: shuffle([big, ...sample(SEEDS.map(s => s[2]).filter(x => x !== big), 2)]).map(x => ({ node: pic(x), ok: x === big })),
      async reveal() {
        const show = async (n, ms) => { box.replaceChildren(n); animate(box, 'pop', 400); audio.sfx.pop(); await wait(ms); };
        const p = s => { const n = plant_(s, { pot: 'ground' }); n.classList.add('big'); return n; };
        await show(p(0), 500); await show(p(1), 500); await show(p(2), 500);
        await show(pic(big, 'big'), 500);
      } });
    api.step();
  }
}
// 5 lygis: kuri augalo dalis tai daro
async function plantParts(api) {
  api.screen.classList.add('cap-top');
  const order = sample(PARTS, api.tasks);
  for (const [id, p] of order) {
    if (!api.alive) return;
    api.clear();
    const box = el('div', 'word-pic'), n = plant_(4, { pot: 'pot' });
    n.classList.add('big'); box.appendChild(n);
    api.stage.appendChild(box);
    api.prompt('pl:part:' + id);
    await api.choose(shuffle(PARTS).map(([k, x]) => ({ node: pic(x), correct: k === id, say: ['pl:part:' + id + ':f'] })), 'pics large');
    api.step();
  }
}

// ---------- metų laikai ir oras ----------
const SEASONS = [['spring', '🌷', 'Pavasaris'], ['summer', '☀️', 'Vasara'], ['autumn', '🍂', 'Ruduo'], ['winter', '❄️', 'Žiema']];
const seasonOpts = ok => SEASONS.map(([id, p, t]) => ({ p, t, id: 'sea:' + id, ok: id === ok }));
let uid = 0;
export function seasonSVG(s, weather = '') {
  const id = 'ss' + uid++, C = { spring: ['#A9DBFF', '#F1FAFF', '#8FD98A'], summer: ['#6EC3FF', '#E6F6FF', '#5DBB5A'], autumn: ['#C9D6E6', '#F6EFE2', '#D9B25E'], winter: ['#B4CCE8', '#EEF5FC', '#FFFFFF'] }[s];
  const crown = { spring: ['#9BDF8F', '#FFB8DA'], summer: ['#3FA74E', '#3FA74E'], autumn: ['#F08A2B', '#E0512F'] }[s];
  const grey = weather === 'rain' || weather === 'snow' || weather === 'wind';
  const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-4 2 L-3 -26 H3 L4 2Z M0 -18 L-14 -34 M0 -22 L12 -38 M0 -26 L-2 -44" fill="#7B4F2C" stroke="#7B4F2C" stroke-width="3" stroke-linecap="round"/>${crown
    ? `<g fill="${crown[0]}"><circle cx="0" cy="-46" r="17"/><circle cx="-15" cy="-36" r="13"/><circle cx="15" cy="-36" r="13"/></g><g fill="${crown[1]}">${range(0, 9).map(i => `<circle cx="${(i * 17) % 42 - 21}" cy="${-30 - (i * 13) % 30}" r="${s === 'spring' ? 2.8 : 4}"/>`).join('')}</g>`
    : '<g stroke="#fff" stroke-width="2.600" stroke-linecap="round"><path d="M-13 -35 L-7 -28 M11 -39 L6 -31 M-2 -45 L-1 -36"/></g>'}</g>`;
  const extra = { spring: range(0, 7).map(i => `<g transform="translate(${10 + i * 19} ${78 + (i % 3) * 4})"><path d="M0 0 V6" stroke="#2F8E45" stroke-width="1.400"/><circle r="2.600" fill="${['#FF5C8A', '#FFD21F', '#fff', '#9B6BFF'][i % 4]}"/></g>`).join(''),
    summer: '<g transform="translate(112 74)"><ellipse rx="26" ry="8" fill="#5AB4EC"/><path d="M-14 0 q7 -4 14 0 t14 0" stroke="#fff" stroke-width="1.500" fill="none"/></g>',
    autumn: range(0, 11).map(i => `<path transform="translate(${6 + i * 14} ${72 + (i * 7) % 16}) rotate(${i * 50})" d="M0 -3 Q3 0 0 3 Q-3 0 0 -3Z" fill="${['#E0512F', '#F08A2B', '#C98A2B'][i % 3]}"/>`).join(''),
    winter: '<g transform="translate(116 80)"><circle cy="-7" r="9" fill="#fff" stroke="#C5D3E4"/><circle cy="-21" r="6.500" fill="#fff" stroke="#C5D3E4"/><circle cx="-2" cy="-22" r="1" fill="#26304A"/><circle cx="2.500" cy="-22" r="1" fill="#26304A"/><path d="M0 -20 L7 -19 L0 -18Z" fill="#FF8A1F"/></g>' }[s];
  const drops = { rain: range(0, 26).map(i => `<path d="M${(i * 37) % 160} ${18 + (i * 23) % 66} l-2 7" stroke="#4F9BD9" stroke-width="1.600" stroke-linecap="round"/>`).join(''),
    snow: range(0, 34).map(i => `<circle cx="${(i * 41) % 160}" cy="${8 + (i * 27) % 80}" r="${1.2 + i % 3 * 0.5}" fill="#fff" stroke="#BFD0E4" stroke-width=".4"/>`).join(''),
    wind: '<g stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round" opacity=".95"><path d="M8 30 H70 q9 0 9 -7 q0 -6 -7 -5 M20 42 H104 q10 0 10 8 q0 6 -7 5 M4 54 H54"/></g>' }[weather] || '';
  const sky = grey ? '<g fill="#93A1B8"><ellipse cx="40" cy="14" rx="26" ry="9"/><ellipse cx="66" cy="11" rx="20" ry="9"/><ellipse cx="118" cy="14" rx="28" ry="9"/></g>' : `<circle cx="134" cy="18" r="${s === 'summer' ? 13 : 9}" fill="#FFD93B"/>${s === 'summer' ? '<g stroke="#FFD93B" stroke-width="2.600" stroke-linecap="round"><path d="M134 -1 v-4 M134 37 v4 M115 18 h-4 M120 4 l-3 -3 M120 32 l-3 3"/></g>' : ''}<g fill="#fff" opacity=".9"><ellipse cx="42" cy="16" rx="15" ry="6"/><circle cx="38" cy="12" r="6"/><circle cx="47" cy="11" r="5"/></g>`;
  return `<svg viewBox="0 0 160 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${grey ? '#A9B8CC' : C[0]}"/><stop offset="1" stop-color="${C[1]}"/></linearGradient></defs><path d="M0 0H160V96H0Z" fill="url(#${id})"/><path d="M0 62 Q50 52 100 60 T160 58 V96 H0Z" fill="${C[2]}"/>${tree(36, 74, 1.05)}${tree(78, 66, 0.75)}${sky}${extra}${drops}</svg>`;
}
const sceneCard = (s, w) => { const d = el('div', 'season-pic'); d.innerHTML = seasonSVG(s, w); return d; };

// Oras -> ką pasiimti [oras, metų laikas, vaizdas, teisingas daiktas, netinkami]
const WEATHER = [['rain', 'autumn', 'rain', '☂️', ['🕶️', '⛸️', '🏖️']], ['snow', 'winter', 'snow', '🧤', ['🏖️', '🍦', '🕶️']], ['hot', 'summer', '', '🧢', ['🧣', '🧤', '🧦']], ['frost', 'winter', '', '🧣', ['🏖️', '🍉', '🕶️']], ['wind', 'autumn', 'wind', 'sci:kite', ['⛸️', '🏖️', '🍦']]];
// Kas nutiks: [id, kas yra, kur, kas bus, kas nebus]
const CHANGE = [['snowman', '⛄', '☀️', 'sci:melted', '⛄'], ['puddleice', 'sci:puddle', '❄️', 'sci:icepuddle', 'sci:nopuddle'], ['laundry', 'sci:wet', '☀️', 'sci:dry', 'sci:wet'], ['icecream', '🍦', '☀️', 'sci:icemelt', '🍦'],
  ['freezer', 'sci:tap', '❄️', 'sci:icecube', 'sci:tap'], ['puddlesun', 'sci:puddle', '☀️', 'sci:nopuddle', 'sci:icepuddle']];
const WHEN = [['birds', 'autumn', '🦆'], ['leaves', 'autumn', '🍁'], ['mushrooms', 'autumn', '🍄'], ['sled', 'winter', '🛷'], ['tree', 'winter', '🎄'], ['swim', 'summer', '🏊'], ['berries', 'summer', '🍓'], ['bloom', 'spring', '🌷'], ['nest', 'spring', '🐣'], ['snowdrop', 'spring', '🌱']];
const MONTHS = ['Sausis', 'Vasaris', 'Kovas', 'Balandis', 'Gegužė', 'Birželis', 'Liepa', 'Rugpjūtis', 'Rugsėjis', 'Spalis', 'Lapkritis', 'Gruodis'];
const seasonOf = m => ['winter', 'spring', 'summer', 'autumn'][Math.floor((m % 12) / 3)];          // m: 1–12

export const season = {
  id: 'season', world: 'science', tasks: 4,
  async play(api) {
    const L = api.level;
    if (L === 3) return whatHappens(api);
    api.screen.classList.add('quiz-mode');
    const list = [() => shuffle(SEASONS), () => sample(WEATHER, api.tasks), null, () => sample(WHEN, api.tasks), () => sample(range(1, 12), api.tasks)][L - 1]();
    for (let t = 0; t < api.tasks; t++) {
      if (!api.alive) return;
      api.clear();
      const x = list[t], card = el('div', 'quiz-q season-q');
      let job;
      if (L === 1) { card.appendChild(sceneCard(x[0])); job = { q: ['sea:q'], after: ['sea:' + x[0] + ':f'], opts: seasonOpts(x[0]) }; }
      else if (L === 2) { card.appendChild(sceneCard(x[1], x[2])); job = { q: ['wx:' + x[0]], after: ['wx:' + x[0] + ':f'], opts: shuffle([x[3], ...sample(x[4], 2)]).map(p => ({ p, t: '', id: null, ok: p === x[3] })) }; }
      else if (L === 4) { card.append(pic(x[2], 'mid'), el('span', '', audio.phraseText('when:' + x[0]))); job = { q: ['when:' + x[0]], after: ['when:' + x[0] + ':f'], opts: seasonOpts(x[1]) }; }
      else if (t % 2) { card.append(pic('📅', 'mid'), el('span', '', audio.phraseText('mon:when:' + x))); job = { q: ['mon:when:' + x], after: ['sea:' + seasonOf(x)], opts: seasonOpts(seasonOf(x)) }; }
      else {
        const next = x % 12 + 1, others = sample(range(1, 12).filter(m => m !== next && m !== x), 2);
        card.append(pic('📅', 'mid'), el('span', '', audio.phraseText('mon:after:' + x)));
        job = { q: ['mon:after:' + x], after: ['mon:' + next], opts: shuffle([next, ...others]).map(m => ({ t: MONTHS[m - 1], id: 'mon:' + m, ok: m === next })) };
      }
      api.stage.appendChild(card);
      await askAloud(api, { card, ...job });
      api.step();
    }
  },
};
// 3 lygis: spėk, kas nutiks
async function whatHappens(api) {
  api.screen.classList.add('cap-top');
  for (const [id, before, where, after, wrong] of sample(CHANGE, api.tasks)) {
    if (!api.alive) return;
    api.clear();
    const row = el('div', 'change'), now = pic(before, 'big');
    row.append(now, el('div', 'op', '+'), pic(where, 'mid'), el('div', 'op', '➜'), el('div', 'stage-q', '?'));
    api.stage.appendChild(row);
    await guess(api, { ask: 'chg:' + id, cls: 'pics large', fact: 'chg:' + id + ':f', opts: shuffle([{ node: pic(after), ok: true }, { node: pic(wrong), ok: false }]),
      async reveal() {
        for (let i = 0; i < 3; i++) { animate(row.children[2], 'pop', 380); audio.sfx.count(i * 3); await wait(420); }
        const n = pic(after, 'big'); row.lastChild.replaceWith(n); animate(n, 'pop', 500); audio.sfx.sparkle();
        await wait(700);
      } });
    api.step();
  }
}
export const NATURE_PHRASES = ['pl:need', 'pl:need2', 'pl:next', 'pl:next1', ...NEEDS.map(x => 'pl:need:' + x[0]), ...TRIALS.flatMap(x => ['pl:try:' + x.id, 'pl:try:' + x.id + ':f']), ...[1, 2, 3, 4].map(i => 'pl:stage:' + i),
  ...SEEDS.flatMap(x => ['pl:seed:' + x[0], 'pl:seed:' + x[0] + ':f']), ...PARTS.flatMap(x => ['pl:part:' + x[0], 'pl:part:' + x[0] + ':f']),
  'sea:q', ...SEASONS.flatMap(x => ['sea:' + x[0], 'sea:' + x[0] + ':f']), ...WEATHER.flatMap(x => ['wx:' + x[0], 'wx:' + x[0] + ':f']), ...CHANGE.flatMap(x => ['chg:' + x[0], 'chg:' + x[0] + ':f']),
  ...WHEN.flatMap(x => ['when:' + x[0], 'when:' + x[0] + ':f']), ...range(1, 12).flatMap(m => ['mon:' + m, 'mon:after:' + m, 'mon:when:' + m])];
