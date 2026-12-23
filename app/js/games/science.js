// Mažasis tyrinėtojas: „Skęsta ar plaukia?“ ir „Dažų laboratorija“. Vaikas pirmiausia spėja, o tada pamato, kas įvyksta.
// Frazės: sf:<id> – daiktas, sff:<id> – kas įvyko ir kodėl, sfq:<id> – klausimas (4 lygis), mix:* ir pnt:* – dažai.
import { COLORS, SHADES, shuffle, sample, pick } from '../data.js';
import { el, tap, wait, animate } from '../ui.js';
import { pic } from '../art.js';
import { addPics } from '../pics.js';
import * as audio from '../audio.js';

addPics('sci', {
  stone: '<path d="M8 70 Q4 44 26 32 Q48 16 70 28 Q96 40 94 66 Q92 84 70 86 H30 Q12 86 8 70Z" fill="#8E9AB0"/><path d="M20 54 Q30 36 52 34" stroke="#C5CCDA" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="66" cy="62" r="4" fill="#6F7A90"/><circle cx="40" cy="70" r="3" fill="#6F7A90"/>',
  log: '<path d="M18 34 H84 Q96 50 84 68 H18Z" fill="#8B5A2B"/><path d="M28 42 H76 M34 52 H84 M28 61 H72" stroke="#6E4520" stroke-width="3" stroke-linecap="round"/><ellipse cx="18" cy="51" rx="12" ry="17" fill="#E3B77C" stroke="#8B5A2B" stroke-width="3"/><ellipse cx="18" cy="51" rx="6" ry="9" fill="none" stroke="#B9854A" stroke-width="2.600"/>',
  coin: '<circle cx="50" cy="52" r="36" fill="#E0A800"/><circle cx="50" cy="48" r="36" fill="#FFD54A"/><circle cx="50" cy="48" r="28" fill="none" stroke="#E0A800" stroke-width="3"/><text x="50" y="62" text-anchor="middle" font-size="40" font-weight="900" fill="#B27F00" font-family="system-ui, Roboto, sans-serif">1</text>',
  marble: '<circle cx="50" cy="50" r="38" fill="#7FD3FF"/><path d="M22 60 Q44 20 78 40 Q60 78 22 60Z" fill="#2F6BFF" opacity=".7"/><path d="M34 74 Q60 70 74 48" stroke="#FFC531" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="32" rx="10" ry="6" fill="#fff" opacity=".9" transform="rotate(-35 36 32)"/>',
  clay: '<circle cx="50" cy="52" r="36" fill="#FF7E93"/><path d="M26 44 Q34 26 52 24" stroke="#FFC0CB" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M58 70 q10 -2 14 -12 M44 78 q6 2 12 0" stroke="#D9536B" stroke-width="3" fill="none" stroke-linecap="round"/>',
  clayboat: '<path d="M4 46 Q50 60 96 46 Q90 80 68 82 H32 Q10 80 4 46Z" fill="#FF7E93"/><path d="M4 46 Q50 60 96 46 Q50 36 4 46Z" fill="#D9536B"/><path d="M20 66 Q26 74 36 75" stroke="#FFC0CB" stroke-width="5" fill="none" stroke-linecap="round"/>',
  peeled: '<circle cx="50" cy="52" r="36" fill="#FFB347"/><path d="M50 16 V88 M50 52 L22 30 M50 52 L78 30 M50 52 L18 66 M50 52 L82 66" stroke="#FFE3B0" stroke-width="4" stroke-linecap="round"/><path d="M34 24 Q50 16 66 24" stroke="#FFF1D6" stroke-width="5" fill="none"/>',
  bottle: '<path d="M42 8 H58 V24 Q72 32 72 48 V86 Q72 94 64 94 H36 Q28 94 28 86 V48 Q28 32 42 24Z" fill="#CFEFFF" stroke="#6FB3D9" stroke-width="4"/><rect x="39" y="2" width="22" height="11" rx="3" fill="#F2343B"/><path d="M36 50 V82" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  bottlefull: '<path d="M42 8 H58 V24 Q72 32 72 48 V86 Q72 94 64 94 H36 Q28 94 28 86 V48 Q28 32 42 24Z" fill="#CFEFFF" stroke="#6FB3D9" stroke-width="4"/><rect x="39" y="2" width="22" height="11" rx="3" fill="#F2343B"/><g fill="#8E9AB0" stroke="#6F7A90" stroke-width="1.500"><circle cx="38" cy="84" r="8"/><circle cx="53" cy="85" r="7"/><circle cx="64" cy="80" r="6.500"/><circle cx="41" cy="69" r="7.500"/><circle cx="57" cy="70" r="8"/><circle cx="38" cy="54" r="7"/><circle cx="52" cy="55" r="7.500"/><circle cx="64" cy="58" r="6"/><circle cx="46" cy="42" r="6.500"/><circle cx="58" cy="43" r="6"/></g>',
  ice: '<path d="M50 10 L88 30 V72 L50 94 L12 72 V30Z" fill="#BFE8FB" stroke="#7CC3E8" stroke-width="4" stroke-linejoin="round"/><path d="M12 30 L50 50 L88 30 M50 50 V94" stroke="#7CC3E8" stroke-width="3.400" fill="none"/><path d="M50 14 L82 31 L50 46 L18 31Z" fill="#E9F8FF"/><path d="M22 46 V64 M30 74 L40 80" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  nail: '<g transform="rotate(32 50 50)"><rect x="34" y="8" width="32" height="9" rx="4" fill="#6F7A90"/><path d="M45 17 H55 V76 L50 94 L45 76Z" fill="#9AA6BC"/><path d="M48 20 V74" stroke="#D5DBE6" stroke-width="2.600"/></g>',
});

// Daiktai: [id, paveikslėlis, ar plaukia]
const THINGS = [
  [['stone', 'sci:stone', 0], ['leaf', '🍃', 1], ['key', '🔑', 0], ['ball', '⚽', 1], ['coin', 'sci:coin', 0], ['duck', '🦆', 1], ['boat', '⛵', 1], ['spoon', '🥄', 0]],
  [['apple', '🍎', 1], ['lemon', '🍋', 1], ['banana', '🍌', 1], ['carrot', '🥕', 0], ['potato', '🥔', 0], ['grape', '🍇', 0], ['melon', '🍉', 1], ['egg', '🥚', 0]],
  [['log', 'sci:log', 1], ['nail', 'sci:nail', 0], ['ice', 'sci:ice', 1], ['candle', '🕯️', 1], ['marble', 'sci:marble', 0], ['pumpkin', '🎃', 1], ['pencil', '✏️', 1], ['scissors', '✂️', 0]],
  [['egg1', '🥚', 0], ['egg2', '🥚', 1, 'salt'], ['clay1', 'sci:clay', 0], ['clay2', 'sci:clayboat', 1], ['orange1', '🍊', 1], ['orange2', 'sci:peeled', 0], ['bottle1', 'sci:bottle', 1], ['bottle2', 'sci:bottlefull', 0]],
].map(l => l.map(([id, p, floats, salt]) => ({ id, p, floats: !!floats, salt })));

// Spėjimas: tinka bet kuri kortelė – paskui reveal() parodo, kas iš tiesų įvyksta. Nepataikius – jokio „blogai“, tik nuostaba.
export function guess(api, { ask, opts, cls = '', reveal, fact }) {
  return new Promise(resolve => {
    const box = el('div', 'choices guess ' + cls), nodes = [];
    let done = false;
    const off = audio.onPhrase(id => nodes.forEach((b, i) => b.classList.toggle('speaking', !done && !!id && id === opts[i].id)));
    opts.forEach(o => {
      const b = el('button', 'choice');
      b.dataset.ok = o.ok ? 1 : 0;
      b.appendChild(o.node);
      tap(b, async () => {
        if (done || !api.alive) return;
        done = true; audio.stop(); audio.sfx.tap();
        b.classList.add('picked'); box.classList.add('solved');
        await reveal();
        off();
        if (!api.alive) return;
        nodes[opts.findIndex(x => x.ok)].classList.add('right');
        if (o.ok) await api.correct(b, [fact].flat());
        else { api.mistake(); audio.sfx.sparkle(); await api.say('sci:oho', ...[fact].flat()); }
        resolve();
      });
      nodes.push(b); box.appendChild(b);
    });
    api.stage.appendChild(box);
    api.prompt(...[ask].flat(), ...opts.map(o => o.id));
  });
}
const word = (icon, text) => { const n = el('div', 'guess-word'); n.append(pic(icon), el('b', '', text)); return n; };

// Vandens indas: daiktai krenta iš viršaus ir lieka plūduriuoti arba nugrimzta
function makeTank(things) {
  const tank = el('div', 'tank' + (things[0].salt ? ' salt' : '') + (things.length > 1 ? ' wide' : '')), water = el('div', 'water', '<i></i>');
  const items = things.map((x, i) => { const n = el('div', 'tank-item'); n.appendChild(pic(x.p)); n.style.left = (i + 0.5) * 100 / things.length + '%'; tank.appendChild(n); return n; });
  tank.appendChild(water);
  if (things[0].salt) tank.appendChild(el('div', 'salt-bag', '🧂'));
  return { tank, async drop() {
    for (const [i, x] of things.entries()) { items[i].classList.add('fall'); await wait(330); audio.sfx.splash(); items[i].classList.add(x.floats ? 'floats' : 'sinks'); if (i < things.length - 1) await wait(450); }
    await wait(1500);
  } };
}
export const float = {
  id: 'float', world: 'science', tasks: 5,
  async play(api) {
    api.screen.classList.add('cap-top');
    if (api.level === 5) return whichOne(api);
    // 4 lygyje bandymai eina poromis: paprastas vanduo -> sūrus, rutulys -> laivelis
    const list = api.level === 4 ? shuffle([0, 2, 4, 6]).flatMap(i => THINGS[3].slice(i, i + 2)) : sample(THINGS[api.level - 1], api.tasks);
    // iš eilės – ne vien plaukiantys ar skęstantys
    if (list.slice(0, api.tasks).every(x => x.floats === list[0].floats)) list[1] = pick(THINGS[api.level - 1].filter(x => x.floats !== list[0].floats));
    for (const x of list.slice(0, api.tasks)) {
      if (!api.alive) return;
      api.clear();
      const { tank, drop } = makeTank([x]), wrap = el('div', 'float-wrap');
      wrap.appendChild(tank);
      api.stage.appendChild(wrap);
      await guess(api, { ask: api.level === 4 ? 'sfq:' + x.id : ['sf:' + x.id, 'sci:float:q'], cls: 'float-opts', reveal: drop, fact: 'sff:' + x.id,
        opts: [{ node: word('⬆️', 'Plauks'), ok: x.floats, id: 'sci:float' }, { node: word('⬇️', 'Nuskęs'), ok: !x.floats, id: 'sci:sink' }] });
      api.step();
    }
  },
};
// 5 lygis: kuris iš trijų nuskęs (arba plauks)
async function whichOne(api) {
  const all = THINGS.slice(0, 3).flat(), used = new Set();
  for (let t = 0; t < api.tasks; t++) {
    if (!api.alive) return;
    api.clear();
    const sink = t % 2 === 0, target = pick(all.filter(x => x.floats !== sink && !used.has(x.id)));
    used.add(target.id);
    const three = shuffle([target, ...sample(all.filter(x => x.floats === sink), 2)]), { tank, drop } = makeTank(three);
    api.stage.appendChild(tank);
    await guess(api, { ask: sink ? 'sci:which:sink' : 'sci:which:float', cls: 'pics', reveal: drop, fact: 'sff:' + target.id, opts: three.map(x => ({ node: pic(x.p), ok: x === target, id: 'sf:' + x.id })) });
    api.step();
  }
}

// ---------- dažų laboratorija ----------
const HEX = { ...Object.fromEntries(Object.entries({ ...COLORS, ...SHADES }).map(([k, v]) => [k, v.hex])), peach: '#FFC08A', mint: '#A6E3A1', lilac: '#C9A2EE' };
const FIRST = [['red', 'yellow', 'orange'], ['blue', 'yellow', 'green'], ['red', 'blue', 'purple']];
const LIGHT = [['red', 'white', 'pink'], ['blue', 'white', 'sky'], ['black', 'white', 'gray'], ['red', 'black', 'wine'], ['blue', 'black', 'navy']];
const TRIO = [['red', 'yellow', 'white', 'peach'], ['blue', 'yellow', 'white', 'mint'], ['red', 'blue', 'white', 'lilac'], ['red', 'yellow', 'blue', 'brown']];
const TONES = { red: ['#F2343B', '#FF7A8A', '#FFC7CF'], blue: ['#2F6BFF', '#7FA6FF', '#CFDEFF'], green: ['#1F9E48', '#74CC8E', '#CDEFD6'], purple: ['#8E44D9', '#B98AE8', '#E6D3F8'] };
const blob = hex => pic('color:' + hex);
// Stiklinė: supilami dažai (parts – [spalva, dalis]), paskui išmaišoma į result
function beaker(parts, result) {
  const b = el('div', 'beaker'), glass = el('div', 'glass'), spoon = el('div', 'stir', '🥄');
  const layers = parts.map(([c]) => { const l = el('i'); l.style.background = c; glass.appendChild(l); return l; });
  b.append(glass, spoon);
  return { node: b, async mix() {
    for (const [i, l] of layers.entries()) { l.style.height = parts[i][1] + '%'; audio.sfx.pour(); await wait(750); }
    b.classList.add('stirring'); await wait(700);
    layers.forEach(l => { l.style.background = result; });
    await wait(1100); b.classList.remove('stirring'); b.classList.add('ready');
  } };
}
function paintRow(colors, glass) {
  const row = el('div', 'paint-row');
  colors.forEach((c, i) => { if (i) row.appendChild(el('div', 'op', '+')); row.appendChild(typeof c === 'string' ? blob(c) : c); });
  row.append(el('div', 'op', '➜'), glass);
  return row;
}
export const paint = {
  id: 'paint', world: 'science', tasks: 4,
  async play(api) {
    api.screen.classList.add('cap-top');
    const L = api.level, list = [() => { const f = shuffle(FIRST); return [...f, f[0]]; }, () => sample(LIGHT, 4), () => sample([...FIRST, ...LIGHT.slice(0, 3)], 4), () => sample(Object.keys(TONES), 4), () => shuffle(TRIO)][L - 1]();
    for (let t = 0; t < api.tasks; t++) {
      if (!api.alive) return;
      api.clear();
      const x = list[t];
      let row, job;
      if (L === 3) {                                          // atvirkščiai: kokias dvi spalvas sumaišyti
        const [a, b, res] = x, g = beaker([[HEX[a], 50], [HEX[b], 50]], HEX[res]), target = el('div', 'paint-target');
        target.append(blob(HEX[res]));
        row = el('div', 'paint-row'); row.append(target, el('div', 'op', '='), g.node);
        const pair = ([p, q]) => { const n = el('div', 'paint-pair'); n.append(blob(HEX[p]), el('span', '', '+'), blob(HEX[q])); return n; };
        const others = sample([...FIRST, ...LIGHT].filter(o => o[2] !== res), 2);
        job = { ask: 'pnt:how:' + res, cls: 'pairs-row', reveal: g.mix, fact: 'pnt:is:' + res, opts: shuffle([x, ...others]).map(o => ({ node: pair(o), ok: o === x })) };
      } else if (L === 4) {                                   // vienas lašas ar daug baltų dažų
        const lot = t % 2 === 1, tone = TONES[x], res = tone[lot ? 2 : 1], g = beaker(lot ? [[tone[0], 25], ['#FFFFFF', 70]] : [[tone[0], 75], ['#FFFFFF', 15]], res);
        const drops = el('div', 'drops', '<i></i>'.repeat(lot ? 6 : 1));
        row = paintRow([tone[0], drops], g.node);
        job = { ask: lot ? 'pnt:lot' : 'pnt:few', cls: 'pics large', reveal: g.mix, fact: lot ? 'pnt:lot:f' : 'pnt:few:f', opts: tone.map(c => ({ node: blob(c), ok: c === res })) };
      } else {
        const mix = x.slice(0, -1), res = x[x.length - 1], g = beaker(mix.map(c => [HEX[c], 96 / mix.length]), HEX[res]);
        row = paintRow(mix.map(c => HEX[c]), g.node);
        const wrong = { 1: ['orange', 'green', 'purple', 'pink', 'brown'], 2: ['pink', 'sky', 'gray', 'wine', 'navy', 'yellow', 'green'], 5: ['peach', 'mint', 'lilac', 'brown', 'gray', 'navy'] }[L];
        job = { ask: L === 5 ? 'pnt:three' : 'mix:' + res, cls: 'pics large', reveal: g.mix, fact: L === 5 ? 'pnt:is:' + res : 'color:' + res,
          opts: shuffle([res, ...sample(wrong.filter(c => c !== res && !mix.includes(c)), L === 5 ? 3 : 2)]).map(c => ({ node: blob(HEX[c]), ok: c === res })) };
      }
      api.stage.appendChild(row);
      await guess(api, job);
      api.step();
    }
  },
};
export const SCIENCE_PHRASES = ['sci:oho', 'sci:float:q', 'sci:float', 'sci:sink', 'sci:which:sink', 'sci:which:float',
  ...THINGS.flat().map(x => 'sff:' + x.id), ...THINGS.slice(0, 3).flat().map(x => 'sf:' + x.id), ...THINGS[3].map(x => 'sfq:' + x.id),
  ...[...FIRST, ...LIGHT].map(x => 'mix:' + x[2]), ...[...FIRST, ...LIGHT].flatMap(x => ['pnt:how:' + x[2], 'pnt:is:' + x[2]]).filter(x => !/how:(wine|navy)|is:(wine|navy)/.test(x)),
  ...TRIO.map(x => 'pnt:is:' + x[3]), 'pnt:lot', 'pnt:few', 'pnt:lot:f', 'pnt:few:f', 'pnt:three'];
