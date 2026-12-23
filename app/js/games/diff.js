// Rask skirtumus: du beveik vienodi paveikslėliai. Kiekvieną kartą skirtumai parenkami iš naujo.
import { shuffle, sample } from '../data.js';
import { el, tap, animate } from '../ui.js';
import { portraitSVG } from '../art.js';
import { specialPic } from '../pics.js';
import * as audio from '../audio.js';

// Emoji paveikslėlyje; tuščias – daikto nėra
const E = (e, x, y, s) => (e ? `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" dominant-baseline="central">${e}</text>` : '');
const art = (name, x, y, s) => (name ? specialPic(name).replace('<svg ', `<svg x="${x}" y="${y}" width="${s}" height="${s}" `) : '');
const P = (id, x, y, s) => portraitSVG(id, x - s / 2, y - s / 2, s);

// Scena: draw(c) piešia 300×220 paveikslėlį; c(raktas, a, b) grąžina b, jei tas skirtumas įjungtas.
// diffs: [raktas, x, y, spindulys, ar ryškus (1 lygiui)]
const SCENES = [
  { // šeima prie stalo
    draw: c => `<rect width="300" height="172" fill="#FFE9C7"/><rect y="170" width="300" height="50" fill="#DDAE70"/><path d="M0 170 H300" stroke="#B9854A" stroke-width="3"/>
      <rect x="20" y="16" width="60" height="56" rx="3" fill="${c('sun', '#9ED8FF', '#3A4A8C')}" stroke="#fff" stroke-width="5"/>${E(c('sun', '☀️', '🌙'), 50, 44, 30)}
      <path d="M86 12 h14 q-4 32 2 66 h-16z" fill="${c('curtain', '#F2555B', '#35A867')}"/>
      <rect x="108" y="18" width="42" height="34" rx="2" fill="#fff" stroke="#A56A35" stroke-width="4"/>${E(c('frame', '🏔️', '🌺'), 129, 35, 24)}
      <circle cx="180" cy="30" r="13" fill="#fff" stroke="#5B6478" stroke-width="3"/><path d="M180 30 V21 M180 30 ${c('clock', 'H187', 'V37')}" stroke="#F2343B" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M224 0 V16" stroke="#5B6478" stroke-width="2.5"/><path d="M208 36 L216 15 H232 L240 36Z" fill="${c('lamp', '#FFC531', '#3D8BFF')}"/><circle cx="224" cy="38" r="5" fill="#FFF6B0"/>
      <rect x="248" y="60" width="44" height="4" fill="#A56A35"/>${E(c('books', '📚', '🏆'), 270, 46, 26)}
      ${P('tetis', 48, 100, 50)}${P('mama', 108, 100, 50)}${P('domantas', 178, 100, 50)}${E(c('cap', '🧢', ''), 178, 74, 24)}${P(c('who', 'azuolas', 'benas'), 236, 100, 50)}
      <rect x="10" y="126" width="280" height="24" rx="6" fill="#fff" stroke="#C9D2E3" stroke-width="2"/><path d="M12 142 H288" stroke="#FF9DBB" stroke-width="3" stroke-dasharray="7 6"/><path d="M34 150 V188 M266 150 V188" stroke="#A56A35" stroke-width="8"/>
      ${E(c('pancake', '🥞', '🥐'), 24, 124, 21)}${E(c('cup', '☕', ''), 78, 125, 20)}${E(c('cake', '🎂', '🍉'), 143, 117, 32)}${E(c('apple', '🍎', '🍏'), 208, 126, 18)}${E(c('flower', '🌷', '🌻'), 277, 119, 27)}
      ${E(c('cat', '🐈', '🐕'), 72, 190, 36)}${E(c('ball', '⚽', ''), 124, 202, 20)}${E(c('car', '🚗', '🚜'), 182, 194, 27)}${E(c('socks', '🧦', ''), 236, 200, 22)}`,
    diffs: [['sun', 50, 44, 28, 1], ['curtain', 95, 46, 15], ['frame', 129, 35, 19, 1], ['clock', 180, 30, 14], ['lamp', 224, 28, 17, 1], ['books', 270, 46, 18, 1], ['cap', 178, 74, 13],
      ['who', 236, 98, 24, 1], ['pancake', 24, 124, 13], ['cup', 78, 125, 13], ['cake', 143, 117, 18, 1], ['apple', 208, 126, 11], ['flower', 277, 119, 15], ['cat', 72, 190, 21, 1], ['ball', 124, 202, 13], ['car', 182, 194, 16], ['socks', 236, 200, 13]],
  },
  { // darželio kiemas
    draw: c => `<rect width="300" height="130" fill="#BFE8FF"/><rect y="120" width="300" height="100" fill="#8ED06F"/><path d="M120 220 Q140 170 130 126 H152 Q160 170 190 220Z" fill="#F0DDB0"/>
      ${E(c('sun', '☀️', ''), 272, 26, 36)}${E(c('cloud', '☁️', ''), 52, 24, 34)}${E(c('bird', '🐦', '🦋'), 96, 28, 20)}${E(c('kite', '🎈', '🚁'), 214, 34, 26)}
      <rect x="90" y="62" width="100" height="64" fill="#FFE08A" stroke="#D9A93A" stroke-width="2"/><path d="M80 64 L140 26 L200 64Z" fill="${c('roof', '#F2555B', '#3D8BFF')}"/>
      <rect x="128" y="92" width="24" height="34" rx="2" fill="${c('door', '#35A867', '#9B6BFF')}"/><circle cx="147" cy="110" r="2" fill="#fff"/>
      <rect x="98" y="76" width="20" height="18" fill="#CFF0FF" stroke="#fff" stroke-width="3"/>${E(c('wincat', '🐱', ''), 108, 86, 14)}${c('win', '<rect x="162" y="76" width="20" height="18" fill="#CFF0FF" stroke="#fff" stroke-width="3"/>', '')}
      ${E(c('tree', '🌳', '🌲'), 34, 94, 62)}
      <path d="M232 132 V88 M246 132 V88 M232 100 H246 M232 112 H246 M232 124 H246" stroke="#8B5A2B" stroke-width="3.4"/><path d="M243 86 Q258 92 266 114 T292 134" stroke="${c('slide', '#FFB400', '#F2447B')}" stroke-width="11" fill="none" stroke-linecap="round"/>
      ${P(c('kid', 'mikas', 'vytis'), 72, 160, 44)}${P('benas', 146, 162, 44)}${P('domantas', 222, 166, 44)}
      ${E(c('ball', '⚽', '🏀'), 108, 196, 22)}${E(c('flower', '🌼', ''), 18, 180, 20)}${E(c('bug', '🐞', ''), 46, 206, 15)}${E(c('bike', '🚲', '🛴'), 182, 202, 28)}${E(c('dog', '🐕', '🐈'), 276, 196, 32)}`,
    diffs: [['sun', 272, 26, 22, 1], ['cloud', 52, 24, 19], ['bird', 96, 28, 13], ['kite', 214, 34, 15], ['roof', 140, 48, 25, 1], ['door', 140, 109, 15], ['wincat', 108, 86, 11], ['win', 172, 85, 12],
      ['tree', 34, 94, 32, 1], ['slide', 262, 108, 24, 1], ['kid', 72, 160, 23, 1], ['ball', 108, 196, 13], ['flower', 18, 180, 12], ['bug', 46, 206, 11], ['bike', 182, 202, 16], ['dog', 276, 196, 18, 1]],
  },
  { // Vilnius
    draw: c => `<rect width="300" height="220" fill="#CDEBFF"/><path d="M0 150 Q30 96 70 100 Q112 104 130 140 Q150 92 176 96 Q206 102 220 150Z" fill="#7CC76B"/><rect y="138" width="300" height="42" fill="#A9DB8C"/><rect y="176" width="300" height="44" fill="#6FB9F2"/>
      <path d="M10 192 q8-5 16 0 t16 0 M96 206 q8-5 16 0 t16 0 M250 210 q8-5 16 0 t16 0" stroke="#fff" stroke-width="2.4" fill="none" opacity=".7"/>
      ${art(c('tower', 'tower', 'tvtower'), 28, 26, 84)}${E(c('bird', '🐦', ''), 22, 24, 19)}${E(c('sun', '☀️', '🌙'), 126, 24, 32)}${E(c('cloud', '☁️', ''), 178, 26, 32)}${art(c('balloon', 'airballoon', ''), 230, 4, 46)}
      <g stroke="#fff" stroke-width="4.4" stroke-linecap="round"><path d="M176 68 V96 M168 76 H184"/><path d="M160 76 V100 M154 82 H166"/>${c('cross', '<path d="M192 76 V100 M186 82 H198"/>', '')}</g>
      <rect x="196" y="116" width="54" height="36" fill="#fff" stroke="#C3CBDA" stroke-width="2"/><path d="M190 117 L223 99 L256 117Z" fill="#F4F6FA" stroke="#C3CBDA" stroke-width="2"/><path d="M203 118 V150 M212 118 V150 M234 118 V150 M243 118 V150" stroke="#C3CBDA" stroke-width="3.4"/><rect x="217" y="130" width="12" height="22" rx="6" fill="${c('door', '#8B5A2B', '#2F6BFF')}"/>
      <rect x="266" y="92" width="20" height="60" fill="#fff" stroke="#C3CBDA" stroke-width="2"/><circle cx="276" cy="106" r="5" fill="#fff" stroke="#5B6478" stroke-width="2"/><path d="M263 92 L276 70 L289 92Z" fill="${c('bell', '#C4683F', '#35A867')}"/>
      ${E(c('bus', '🚌', '🚑'), 40, 156, 34)}${P('senelis', 92, 156, 38)}${P(c('gran', 'mociute', 'mama'), 134, 156, 38)}${E(c('ice', '🍦', ''), 162, 160, 18)}${E(c('tree', '🌳', '🌲'), 184, 146, 30)}${E(c('flower', '🌷', '🌻'), 292, 164, 18)}
      ${E(c('boat', '⛵', '🦢'), 216, 194, 32)}${E(c('duck', '🦆', ''), 62, 200, 22)}${E(c('fish', '🐟', ''), 152, 204, 18)}`,
    diffs: [['tower', 70, 72, 32, 1], ['bird', 22, 24, 13], ['sun', 126, 24, 19, 1], ['cloud', 178, 26, 18], ['balloon', 253, 26, 24, 1], ['cross', 192, 86, 12], ['door', 223, 140, 12], ['bell', 276, 82, 13],
      ['bus', 40, 156, 19, 1], ['gran', 134, 156, 20, 1], ['ice', 162, 160, 11], ['tree', 184, 146, 14], ['flower', 292, 164, 11], ['boat', 216, 194, 18, 1], ['duck', 62, 200, 13], ['fish', 152, 204, 12]],
  },
  { // prie jūros
    draw: c => `<rect width="300" height="90" fill="#BFE8FF"/><rect y="82" width="300" height="56" fill="#4FA9E8"/><path d="M0 134 Q80 122 160 134 T300 130 V220 H0Z" fill="#F6DFA4"/>
      <path d="M20 100 q8-5 16 0 t16 0 M120 92 q8-5 16 0 t16 0 M206 122 q8-5 16 0 t16 0" stroke="#fff" stroke-width="2.4" fill="none" opacity=".75"/>
      ${E(c('sun', '☀️', ''), 38, 30, 38)}${E(c('gull', '🕊️', ''), 104, 32, 22)}${E(c('plane', '✈️', '🚁'), 180, 28, 28)}
      <path d="M238 134 Q266 112 298 132 V138 H238Z" fill="#9AA3B5"/><path d="M256 120 L260 50 H276 L280 120Z" fill="#fff" stroke="#C3CBDA" stroke-width="1.6"/><path d="M258.8 72 H277.2 L278.2 88 H257.8Z M257 104 H279 L280 120 H256Z" fill="${c('light', '#F2343B', '#2F6BFF')}"/><rect x="258" y="38" width="20" height="13" fill="#FFE27A" stroke="#5B6478" stroke-width="2"/><path d="M255 38 L268 26 L281 38Z" fill="${c('light', '#F2343B', '#2F6BFF')}"/>
      ${E(c('boat', '⛵', '🚢'), 78, 88, 36)}${E(c('dolphin', '🐬', '🐙'), 166, 106, 30)}
      <path d="M52 134 V182" stroke="#8B5A2B" stroke-width="4"/><path d="M18 154 Q22 122 52 120 Q82 122 86 154Z" fill="${c('umbrella', '#FF8A1F', '#35A867')}"/><path d="M40 153 Q42 128 52 120 Q62 128 64 153Z" fill="#fff" opacity=".85"/>
      <rect x="20" y="182" width="62" height="17" rx="3" fill="${c('towel', '#3D8BFF', '#F2447B')}"/><path d="M28 182 V199 M74 182 V199" stroke="#fff" stroke-width="3"/>
      ${P(c('kid', 'domantas', 'vytis'), 116, 162, 44)}${P('azuolas', 168, 166, 44)}${E(c('ice', '🍦', '🍭'), 197, 154, 19)}
      ${E(c('castle', '🏰', ''), 236, 166, 38)}${E(c('crab', '🦀', '🐢'), 276, 194, 25)}${E(c('ball', '🏐', '🏀'), 200, 202, 23)}${E(c('star', '⭐', ''), 104, 206, 17)}${E(c('shell', '🐚', ''), 148, 206, 18)}`,
    diffs: [['sun', 38, 30, 22, 1], ['gull', 104, 32, 14], ['plane', 180, 28, 17], ['light', 268, 80, 26, 1], ['boat', 78, 88, 20, 1], ['dolphin', 166, 106, 17, 1], ['umbrella', 52, 138, 25, 1], ['towel', 51, 191, 18],
      ['kid', 116, 162, 23, 1], ['ice', 197, 154, 12], ['castle', 236, 166, 20, 1], ['crab', 276, 194, 14], ['ball', 200, 202, 14], ['star', 104, 206, 11], ['shell', 148, 206, 12]],
  },
];
export const DIFF_SCENES = SCENES;    // testams

export const diff = {
  id: 'diff', world: 'memory', tasks: 3,
  async play(api) {
    api.screen.classList.add('cap-top');
    const need = [3, 5, 7, 9, 11][api.level - 1];
    const scenes = sample(SCENES, api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const sc = scenes[t], all = sc.diffs.map(([k, x, y, r, big]) => ({ k, x, y, r, big }));
      const bigs = shuffle(all.filter(d => d.big)), small = shuffle(all.filter(d => !d.big));
      // kuo aukštesnis lygis, tuo daugiau smulkių skirtumų
      const few = small.slice(0, [0, 3, 6, 8, 9][api.level - 1]), chosen = [...bigs.slice(0, need - few.length), ...few];
      // pakeitimas būna tai vienoje, tai kitoje pusėje
      const side = Object.fromEntries(chosen.map(d => [d.k, Math.random() < 0.5 ? 0 : 1]));
      const pair = el('div', 'df-pair');
      const pics = [0, 1].map(s => {
        const box = el('div', 'df-pic', `<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${sc.draw((k, a, b) => (side[k] === s ? b : a))}<g class="df-marks"></g></svg>`);
        pair.appendChild(box);
        return box;
      });
      const pips = el('div', 'df-pips', chosen.map(() => '<i></i>').join(''));
      const ring = (d, cls) => pics.forEach(b => {
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        for (const [k, v] of Object.entries({ cx: d.x, cy: d.y, r: d.r + 3, class: cls })) c.setAttribute(k, v);
        b.querySelector('.df-marks').appendChild(c);
        if (cls === 'df-hint') setTimeout(() => c.remove(), 1800);
      });
      const left = new Set(chosen);
      pair._left = left;
      let misses = 0;
      await new Promise(resolve => {
        pics.forEach(box => box.addEventListener('pointerdown', e => {
          if (!api.alive || !left.size) return;
          const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 300, y = (e.clientY - r.top) / r.height * 220;
          const near = (set, extra) => [...set].map(d => ({ d, q: Math.hypot(d.x - x, d.y - y) - d.r })).filter(o => o.q < extra).sort((a, b) => a.q - b.q)[0]?.d;
          const hit = near(left, 9);
          if (hit) {
            left.delete(hit); ring(hit, 'df-mark'); audio.sfx.pop();
            const n = chosen.length - left.size;
            pips.children[n - 1].classList.add('on');
            if (!left.size) resolve(); else api.say('n:' + n);
            return;
          }
          if (near(chosen, 6)) return;                       // jau rasta – nieko blogo
          audio.sfx.bad(); animate(box, 'df-miss', 300);
          if (++misses % 2 === 0) api.mistake();             // kas antras prašovimas laikomas klaida
        }));
        const hint = el('button', 'btn df-help', '💡');
        tap(hint, () => { if (left.size && api.alive) { api.mistake(); audio.sfx.sparkle(); ring(sample([...left], 1)[0], 'df-hint'); } });
        const bar = el('div', 'df-bar'); bar.append(pips, hint);
        api.stage.append(pair, bar);
        api.setPrompt('dif:q' + need, 'dif:how');
        api.say('dif:q' + need, t === 0 ? 'dif:how' : null);
      });
      await api.correct(pair, ['n:' + chosen.length]);
      api.step();
    }
  },
};
