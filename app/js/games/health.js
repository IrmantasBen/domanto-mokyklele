// Sveika mityba: „Kasdien ar retkarčiais?“ ir „Cukraus detektyvas“. Žinių klausimai – tools/quiz-3.txt (sveikuolis).
// Maistas neskirstomas į „gerą“ ir „blogą“: sveikas – kasdien, skanėstai – tik retkarčiais.
// Frazės: hf:<maistas>, hp:* – lėkštė, sg:* – cukrus, sgs:<maistas> – kuo pakeisti (tools/phrases-life.json).
import { shuffle, sample, pick, rnd } from '../data.js';
import { el, animate, wait } from '../ui.js';
import { pic } from '../art.js';
import { guess } from './science.js';
import { sortInto } from './maze.js';
import { numberChoices } from './numbers.js';
import * as audio from '../audio.js';
import '../life-art.js';

// maistas: [paveikslėlis, pavadinimas]
export const FOOD = {
  apple: ['🍎', 'Obuolys'], carrot: ['🥕', 'Morka'], cucumber: ['🥒', 'Agurkas'], broccoli: ['🥦', 'Brokolis'], pear: ['🍐', 'Kriaušė'], tomato: ['🍅', 'Pomidoras'], berries: ['🍓', 'Uogos'],
  orange: ['🍊', 'Apelsinas'], banana: ['🍌', 'Bananas'], corn: ['🌽', 'Kukurūzas'], salad: ['🥗', 'Salotos'],
  candy: ['🍬', 'Saldainis'], lollipop: ['🍭', 'Ledinukas'], donut: ['🍩', 'Spurga'], cake: ['🎂', 'Tortas'], fries: ['🍟', 'Bulvytės'], choc: ['🍫', 'Šokoladukas'], icecream: ['🍦', 'Ledai'],
  water: ['lf:water', 'Vanduo'], milk: ['🥛', 'Pienas'], tea: ['🍵', 'Arbata be cukraus'], lemonwater: ['lf:lemonwater', 'Vanduo su citrina'], kefir: ['lf:kefir', 'Kefyras'],
  lemonade: ['🥤', 'Limonadas'], juice: ['🧃', 'Sultys'], cocoa: ['☕', 'Karštas šokoladas'], shake: ['lf:shake', 'Kokteilis su ledais'],
  yog: ['lf:yog', 'Saldus jogurtas'], plainyog: ['lf:plainyog', 'Natūralus jogurtas'], cereal: ['lf:cereal', 'Saldūs dribsniai'], oats: ['lf:oats', 'Avižinė košė'], chips: ['lf:chips', 'Traškučiai'], potato: ['🥔', 'Virta bulvė'],
  gummy: ['lf:gummy', 'Guminukai'], sausage: ['🌭', 'Dešrelė'], fish: ['🐟', 'Žuvis'], nuts: ['🥜', 'Riešutai'], cookie: ['🍪', 'Sausainis'], ketchup: ['lf:ketchup', 'Kečupas'],
  bread: ['🍞', 'Pilno grūdo duona'], rice: ['🍚', 'Ryžiai'], pasta: ['🍝', 'Makaronai'], cheese: ['🧀', 'Sūris'], curd: ['lf:curd', 'Varškė'], egg: ['🥚', 'Kiaušinis'], chicken: ['🍗', 'Vištiena'], beans: ['lf:beans', 'Pupelės'],
};
const card = (id, extra) => { const n = el('div', 'food-card'); n.append(pic(FOOD[id][0]), el('b', '', FOOD[id][1])); if (extra) n.appendChild(extra); return n; };

// ==================== Kasdien ar retkarčiais? ====================
const DAY = [
  [['apple', 'carrot', 'cucumber', 'broccoli', 'pear', 'tomato', 'berries'], ['candy', 'lollipop', 'donut', 'cake', 'fries', 'choc', 'icecream']],
  [['water', 'milk', 'tea', 'lemonwater', 'kefir'], ['lemonade', 'juice', 'cocoa', 'shake']],
  [['plainyog', 'oats', 'potato', 'fish', 'nuts', 'berries'], ['yog', 'cereal', 'chips', 'gummy', 'sausage', 'cookie']],
];
const GROUPS = {
  veg: ['Vaisiai ir daržovės', '🥦', ['carrot', 'apple', 'tomato', 'banana', 'cucumber', 'orange', 'pear']], grain: ['Grūdai', '🌾', ['bread', 'rice', 'pasta', 'oats']],
  milk: ['Pieno produktai', '🥛', ['cheese', 'curd', 'plainyog', 'kefir']], prot: ['Baltymai', '💪', ['egg', 'chicken', 'fish', 'beans']],
};
const COUNT = [8, 8, 8, 8, 5];
export const plate = {
  id: 'plate', world: 'health', tasksFor: l => COUNT[l - 1],
  async play(api) {
    const { level } = api;
    if (level === 5) return fullPlate(api);
    api.screen.classList.add('cap-top');
    let cats, queue;
    if (level === 4) {
      cats = shuffle(Object.keys(GROUPS)).map(id => ({ id, label: GROUPS[id][0], icon: GROUPS[id][1] }));
      queue = shuffle(cats.flatMap(c => sample(GROUPS[c.id][2], 2).map(x => ({ c: c.id, x }))));
    } else {
      cats = [{ id: 'day', label: 'Kasdien', icon: '☀️' }, { id: 'rare', label: 'Retkarčiais', icon: '🎈' }];
      queue = shuffle(DAY[level - 1].flatMap((list, i) => sample(list, 4).map(x => ({ c: cats[i].id, x }))));
    }
    await sortInto(api, {
      cats, queue, node: q => card(q.x), small: q => pic(FOOD[q.x][0]), name: q => 'hf:' + q.x, ask: ['hp:q', 'hp:q2', 'hp:q3', 'hp:q4'][level - 1],
      wrong: q => level === 4 ? 'hg:' + q.c : q.c === 'day' ? 'hp:yes' : 'hp:no', drop: q => level === 4 ? 'hg:' + q.c : null,
    });
    if (!api.alive) return;
    await api.correct(api.stage.querySelector('.sort-boxes'), ['hp:end' + level]);
  },
};
// 5 lygis: subalansuota lėkštė – pusė daržovių ir vaisių, ketvirtis grūdų, ketvirtis baltymų ir stiklinė gėrimo
const PARTS = [
  ['veg', ['cucumber', 'carrot', 'broccoli', 'tomato', 'salad'], ['egg', 'candy', 'bread', 'donut', 'cheese']],
  ['fruit', ['apple', 'pear', 'orange', 'banana', 'berries'], ['gummy', 'chicken', 'cookie', 'rice', 'lollipop']],
  ['grain', ['bread', 'rice', 'pasta', 'oats'], ['tomato', 'choc', 'fish', 'icecream', 'pear']],
  ['prot', ['egg', 'chicken', 'fish', 'beans'], ['cake', 'cucumber', 'candy', 'pasta', 'orange']],
  ['drink', ['water', 'milk', 'tea', 'lemonwater'], ['lemonade', 'juice', 'cocoa', 'shake']],
];
async function fullPlate(api) {
  const table = el('div', 'hp-table', '<div class="hp-plate"><i class="hp-veg"></i><i class="hp-fruit"></i><i class="hp-grain"></i><i class="hp-prot"></i></div><i class="hp-drink"></i>');
  api.screen.classList.add('cap-top');
  api.stage.appendChild(table);
  for (const [part, yes, no] of PARTS) {
    if (!api.alive) return;
    const zone = table.querySelector('.hp-' + part), right = pick(yes);
    zone.classList.add('cur');
    api.stage.querySelector('.choices')?.remove();
    api.prompt('hp:' + part);
    await api.choose(shuffle([right, ...sample(no, 2)]).map(id => ({ node: card(id), correct: id === right, say: ['hf:' + id],
      onPick: () => { if (id === right) { zone.appendChild(pic(FOOD[id][0])); zone.classList.remove('cur'); zone.classList.add('full'); animate(zone, 'pop', 500); } else audio.sfx.tap(); } })), 'food-opts');
    api.step();
  }
  if (api.alive) { animate(table, 'pop', 600); await api.say('hp:done'); }
}

// ==================== Cukraus detektyvas ====================
// Cukraus kubeliai (apie 4 g) įprastoje porcijoje: limonado skardinė 330 ml, stiklinė sulčių, šokoladukas, ledų porcija, dubenėlis dribsnių, šaukštas kečupo
export const SUGAR = { lemonade: 9, choc: 6, gummy: 6, icecream: 5, juice: 5, yog: 3, donut: 3, cereal: 3, cookie: 1, ketchup: 1, water: 0, carrot: 0, cucumber: 0, cheese: 0, egg: 0, nuts: 0, broccoli: 0 };
const SWAP = [['lemonade', 'lemonwater', ['juice', 'cocoa']], ['candy', 'berries', ['lollipop', 'choc']], ['cereal', 'oats', ['cookie', 'donut']], ['yog', 'plainyog', ['shake', 'icecream']],
  ['juice', 'orange', ['lemonade', 'gummy']], ['donut', 'banana', ['cake', 'cookie']], ['gummy', 'apple', ['lollipop', 'candy']], ['cookie', 'cheese', ['choc', 'donut']]];
const cubes = n => el('span', 'sg-cubes', n ? '<i></i>'.repeat(n) : '<em>0</em>');
async function pour(box, n) {                                                        // kubeliai krenta po vieną
  box.innerHTML = '';
  if (!n) { box.innerHTML = '<em>0</em>'; audio.sfx.sparkle(); await wait(350); return; }
  for (let i = 0; i < n; i++) { box.appendChild(el('i')); audio.sfx.count(i + 1); await wait(170); }
  await wait(250);
}
const used = list => { const seen = new Set(); return () => { let x, k = 0; do x = list(); while (seen.has(x.key) && k++ < 40); seen.add(x.key); return x; }; };
const ids = Object.keys(SUGAR);
export const sugar = {
  id: 'sugar', world: 'health', tasks: 5,
  async play(api) {
    api.screen.classList.add('cap-top');
    await [compare, compare, howMany, swap, budget][api.level - 1](api);
  },
};
// 1 lygis – kuris iš dviejų saldesnis, 2 lygis – iš trijų: kur daugiausia arba kur visai nėra
async function compare(api) {
  const next = used(() => {
    for (;;) {
      const none = api.level === 2 && rnd(2), set = sample(ids, api.level + 1), n = set.map(x => SUGAR[x]), want = none ? 0 : Math.max(...n);
      if (n.filter(x => x === want).length !== 1 || !want && !none) continue;
      if (api.level === 1 && want - Math.min(...n) < 3) continue;
      return { set, none, right: set[n.indexOf(want)], key: set[n.indexOf(want)] + none };
    }
  });
  for (let t = 0; t < api.tasks; t++) {
    if (!api.alive) return;
    api.clear();
    const q = next(), boxes = q.set.map(() => el('span', 'sg-cubes'));
    await guess(api, { ask: q.none ? 'sg:q:none' : api.level === 1 ? 'sg:q:two' : 'sg:q:three', cls: 'food-opts sugar', opts: q.set.map((id, i) => ({ node: card(id, boxes[i]), ok: id === q.right, id: 'hf:' + id })),
      reveal: async () => { for (const [i, id] of q.set.entries()) if (api.alive) await pour(boxes[i], SUGAR[id]); }, fact: ['hf:' + q.right, 'sg:' + SUGAR[q.right]] });
    api.step();
  }
}
// 3 lygis: kiek kubelių?
async function howMany(api) {
  const list = shuffle(['lemonade', pick(['choc', 'gummy']), pick(['icecream', 'juice']), pick(['yog', 'donut', 'cereal']), pick(['cookie', 'ketchup', 'water'])]);
  for (const id of list) {
    if (!api.alive) return;
    api.clear();
    const box = el('span', 'sg-cubes'), n = SUGAR[id], big = card(id, box);
    big.classList.add('big'); api.stage.appendChild(big);
    const nums = numberChoices(n, 3, 0, 12, 2).map(c => Number(c.node.textContent)).sort((a, b) => a - b);
    await guess(api, { ask: ['hf:' + id, 'sg:q:count'], cls: 'nums', opts: nums.map(x => ({ node: el('span', 'num', String(x)), ok: x === n, id: 'n:' + x })), reveal: () => pour(box, n), fact: 'sg:' + n });
    api.step();
  }
}
// 4 lygis: kuo pakeisti
async function swap(api) {
  for (const [bad, good, others] of sample(SWAP, api.tasks)) {
    if (!api.alive) return;
    api.clear();
    const head = el('div', 'sg-swap'); head.append(card(bad), el('span', 'sg-arrow', '➜'), el('span', 'sg-q', '❓'));
    api.stage.appendChild(head);
    api.prompt('hf:' + bad, 'sg:q:swap');
    await api.choose(shuffle([good, ...others]).map(id => ({ node: card(id), correct: id === good, say: ['sgs:' + bad], onPick: () => { if (id === good) head.lastChild.replaceWith(card(good)); } })), 'food-opts');
    api.step();
  }
}
// 5 lygis: per dieną – ne daugiau kaip 5 kubeliai
async function budget(api) {
  const sweet = ids.filter(x => SUGAR[x] && SUGAR[x] < 5);
  for (let t = 0; t < api.tasks; t++) {
    if (!api.alive) return;
    api.clear();
    let ate, sum;
    do { ate = sample(sweet, 1 + rnd(2)); sum = ate.reduce((a, x) => a + SUGAR[x], 0); } while (sum > 4);
    const free = 5 - sum, right = pick(ids.filter(x => !ate.includes(x) && SUGAR[x] <= free && (SUGAR[x] || rnd(3) === 0 || free < 1))), wrong = sample(ids.filter(x => !ate.includes(x) && SUGAR[x] > free), 2);
    const tray = el('div', 'sg-day', '<b>Šiandien jau:</b>');
    ate.forEach(id => tray.appendChild(card(id, cubes(SUGAR[id]))));
    tray.appendChild(el('span', 'sg-left', Array.from({ length: 5 }, (_, i) => `<i class="${i < sum ? 'on' : ''}"></i>`).join('')));
    api.stage.appendChild(tray);
    api.prompt('sg:q:day');
    await api.choose(shuffle([right, ...wrong]).map(id => ({ node: card(id, cubes(SUGAR[id])), correct: id === right, say: ['sg:day'],
      onPick: () => { if (id === right) tray.querySelectorAll('.sg-left i').forEach((n, i) => { if (i < sum + SUGAR[id]) n.classList.add('on'); }); } })), 'food-opts sugar');
    api.step();
  }
}
