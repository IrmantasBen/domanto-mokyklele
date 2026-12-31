// Augintinių piešiniai (200 × 200, apačia – žemė ties 192): 8 rūšys × 3 spalvos, kiaušinis ir trys augimo tarpsniai.
// .p-eyes / .p-shut – atmerktos ir užmerktos akys, .mouth-open rodoma, kai augintinis kalba ar valgo.
import { HATS } from './home-art.js';

// Tarpsnio matmenys: hy, hr – galvos centras ir dydis; by, bw, bh – kūnas; k – sparnų, ragų ir letenų dydis
const DIM = [null,
  { hy: 116, hr: 46, by: 164, bw: 34, bh: 26, k: 0.62 },
  { hy: 94, hr: 43, by: 150, bw: 38, bh: 37, k: 0.86 },
  { hy: 76, hr: 40, by: 140, bw: 46, bh: 48, k: 1.15 }];

const el = (cx, cy, rx, ry, fill, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const both = fn => fn(-1) + fn(1);                              // kairė ir dešinė pusė
const at = (x, y, k, body, flip = 1) => `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})">${body}</g>`;

const feet = (d, fill, w = 0.34) => both(s => el(100 + s * d.bw * 0.52, 186, d.bw * w, 7.5, fill));
const body = (c, d) => el(100, d.by, d.bw, d.bh, c.m) + el(100, d.by + d.bh * 0.12, d.bw * 0.64, d.bh * 0.76, c.b);
const arms = (d, fill) => both(s => `<path d="M${100 + s * d.bw * 0.82} ${d.by - d.bh * 0.35} q${s * 15 * d.k} ${9 * d.k} ${s * 9 * d.k} ${26 * d.k}" stroke="${fill}" stroke-width="${12 * d.k + 2}" fill="none" stroke-linecap="round"/>`);
const head = (c, d, w = 1.12) => el(100, d.hy, d.hr * w, d.hr, c.m);
const cheeks = (d, dy = 0.3, gap = 0.72) => both(s => el(100 + s * d.hr * gap, d.hy + d.hr * dy, d.hr * 0.16, d.hr * 0.13, '#FF6F7F', 'opacity=".45"'));
function eyes(d, { gap = 0.44, r = 0.25, y = -0.05 } = {}) {
  const ey = d.hy + d.hr * y, q = d.hr * r;
  return `<g class="p-eyes">${both(s => { const x = 100 + s * d.hr * gap; return el(x, ey, q, q * 1.18, '#fff') + el(x - s * q * 0.14, ey + q * 0.14, q * 0.68, q * 0.82, '#2B2B33') + el(x - s * q * 0.14 + q * 0.24, ey - q * 0.24, q * 0.25, q * 0.25, '#fff'); })}</g>` +
    `<g class="p-shut">${both(s => { const x = 100 + s * d.hr * gap; return `<path d="M${x - q} ${ey + 2} q${q} ${q * 0.9} ${2 * q} 0" stroke="#2B2B33" stroke-width="3.6" fill="none" stroke-linecap="round"/>`; })}</g>`;
}
function mouth(d, dy = 0.46, w = 0.24) {
  const y = d.hy + d.hr * dy, q = d.hr * w;
  return `<path class="mouth-closed" d="M${100 - q} ${y} Q100 ${y + q * 1.05} ${100 + q} ${y}" stroke="#7A2B22" stroke-width="3.6" fill="none" stroke-linecap="round"/>` +
    `<path class="mouth-open" d="M${100 - q * 1.1} ${y - 2} H${100 + q * 1.1} Q${100 + q * 0.9} ${y + q * 1.7} 100 ${y + q * 1.7} Q${100 - q * 0.9} ${y + q * 1.7} ${100 - q * 1.1} ${y - 2}Z" fill="#8C2F2A"/>`;
}
function beak(d, fill, dark, y = 0.24, s = 1) {
  const q = d.hr * 0.24 * s, top = d.hy + d.hr * y;
  return `<path class="mouth-closed" d="M${100 - q} ${top} Q100 ${top - q * 0.8} ${100 + q} ${top} L100 ${top + q * 1.5}Z" fill="${fill}"/>` +
    `<g class="mouth-open"><path d="M${100 - q * 0.8} ${top + q * 0.5} H${100 + q * 0.8} L100 ${top + q * 2.2}Z" fill="${dark}"/><path d="M${100 - q} ${top} Q100 ${top - q * 0.8} ${100 + q} ${top} L100 ${top + q * 1.1}Z" fill="${fill}"/></g>`;
}
const muzzle = (d, fill, w = 0.62, h = 0.36, y = 0.44) => el(100, d.hy + d.hr * y, d.hr * w, d.hr * h, fill);
const nostrils = (d, fill, y = 0.24, gap = 0.16) => both(s => el(100 + s * d.hr * gap, d.hy + d.hr * y, 2.6, 2.2, fill));
const tail = (d, fill, tip = '') => `<path d="M${100 + d.bw * 0.6} ${d.by + d.bh * 0.55} q${34 * d.k} ${8 * d.k} ${36 * d.k} ${-26 * d.k}" stroke="${fill}" stroke-width="${15 * d.k}" fill="none" stroke-linecap="round"/>` +
  (tip ? at(100 + d.bw * 0.6 + 36 * d.k, d.by + d.bh * 0.55 - 28 * d.k, d.k, tip) : '');

// Rūšys. back – už kūno, front – kūnas ir galva, colors: m – pagrindinė, d – tamsesnė, b – pilvas, a – puošybinė
export const PETS = {
  drakonas: {
    name: 'Drakoniukas', food: 'cake',
    colors: [{ m: '#5BC76E', d: '#3A9C50', b: '#EAF8C6', a: '#FF9F2E' }, { m: '#F0675F', d: '#C43D42', b: '#FFE6BE', a: '#FFC531' }, { m: '#6F8FF2', d: '#4465C8', b: '#DFE9FF', a: '#FFC531' }],
    back: (c, d) => both(s => at(100 + s * d.bw * 0.55, d.by - d.bh * 0.35, d.k * 1.12, `<path d="M0 0 Q-28 -54 -66 -48 Q-57 -28 -64 -8 Q-50 -14 -42 4 Q-31 -7 -22 11 Q-12 2 0 18Z" fill="${c.a}"/><path d="M-2 2 Q-28 -34 -60 -42 M-6 6 Q-28 -14 -42 0" stroke="${c.d}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>`, -s)) +
      tail(d, c.d, `<path d="M0 8 L-13 -8 L0 -26 L13 -8Z" fill="${c.a}"/>`),
    front: (c, d) => feet(d, c.d) + body(c, d) + [0.15, 0.42, 0.68].map(y => `<path d="M${100 - d.bw * 0.4} ${d.by - d.bh * 0.35 + d.bh * y} q${d.bw * 0.4} 6 ${d.bw * 0.8} 0" stroke="${c.a}" stroke-width="2.4" fill="none" opacity=".55"/>`).join('') + arms(d, c.d),
    head: (c, d) => both(s => at(100 + s * d.hr * 0.6, d.hy - d.hr * 0.72, d.k * 1.05, `<path d="M-8 8 Q-12 -14 -22 -22 Q2 -22 10 4Z" fill="#FFF1CF"/><path d="M-13 -9 L-3 -13" stroke="#E0C48A" stroke-width="2.4"/>`, -s)) +
      `<path d="M${100 - 10 * d.k} ${d.hy - d.hr * 0.9} L100 ${d.hy - d.hr - 17 * d.k} L${100 + 10 * d.k} ${d.hy - d.hr * 0.9}Z" fill="${c.a}"/>` + head(c, d) + muzzle(d, c.b) + eyes(d, { y: -0.12 }) + cheeks(d) + nostrils(d, c.d) + mouth(d, 0.44),
    egg: c => [[56, 74], [90, 62], [124, 72], [40, 104], [74, 98], [108, 98], [142, 104], [56, 134], [90, 130], [124, 134], [74, 164], [108, 164]].map(([x, y]) => `<path d="M${x} ${y} q17 20 34 0" stroke="${c.d}" stroke-width="5" fill="none" stroke-linecap="round" transform="translate(-9 0)"/>`).join(''),
  },
  feniksas: {
    name: 'Ugnies paukštelis', food: 'berry',
    colors: [{ m: '#FF9142', d: '#E45A22', b: '#FFE9AE', a: '#FFD21F' }, { m: '#C07BFF', d: '#8E45D6', b: '#F4E4FF', a: '#FF8FD0' }, { m: '#45BDEB', d: '#1F86BD', b: '#E0F6FF', a: '#8CF0C8' }],
    back: (c, d) => [-64, 0, 64].map((r, i) => `<g transform="translate(100 ${d.by + d.bh * 0.2}) rotate(${r + 180}) scale(${d.k * 1.1})"><path d="M0 0 Q-17 52 0 ${i === 1 ? 92 : 84} Q17 52 0 0Z" fill="${i === 1 ? c.a : c.d}"/><circle cy="${i === 1 ? 72 : 66}" r="6" fill="#fff" opacity=".65"/></g>`).join(''),
    front: (c, d) => feet(d, '#F2A71B', 0.26) + body(c, d) + both(s => at(100 + s * d.bw * 0.86, d.by - d.bh * 0.38, d.k, `<path d="M4 -8 Q-34 2 -38 40 Q-28 34 -24 40 Q-18 32 -12 38 Q-2 26 6 26Z" fill="${c.d}"/><path d="M-26 24 Q-20 12 -8 8" stroke="${c.a}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`, -s)),
    head: (c, d, st, hat) => (hat ? '' : [-26, 0, 26].map((r, i) => `<g transform="translate(100 ${d.hy - d.hr * 0.86}) rotate(${r}) scale(${d.k})"><path d="M-8 6 Q-13 -16 0 ${i === 1 ? -36 : -28} Q13 -16 8 6Z" fill="${i === 1 ? c.a : c.d}"/></g>`).join('')) + head(c, d, 1.06) + el(100, d.hy + d.hr * 0.26, d.hr * 0.72, d.hr * 0.52, c.b) + eyes(d, { y: -0.02 }) + cheeks(d, 0.36) + beak(d, '#FFB21F', '#C4551A'),
    egg: c => [70, 104, 138].map((y, i) => `<path d="M26 ${y + 16} L44 ${y - 10} L62 ${y + 14} L81 ${y - 10} L100 ${y + 14} L119 ${y - 10} L138 ${y + 14} L156 ${y - 10} L174 ${y + 16}" stroke="${i % 2 ? c.a : c.d}" stroke-width="9" fill="none" stroke-linejoin="round"/>`).join(''),
  },
  vezlys: {
    name: 'Vėžliukas', food: 'leaves',
    colors: [{ m: '#7FD08A', d: '#4FA763', b: '#F6F1C4', a: '#C98A45' }, { m: '#7ED3D0', d: '#3FA3A6', b: '#E8FBF2', a: '#F2729A' }, { m: '#C4DB6A', d: '#8FAE35', b: '#FFF8D8', a: '#6C7BE0' }],
    back: (c, d) => el(100, d.by - d.bh * 0.08, d.bw * 1.5, d.bh * 1.2, c.a) + el(100, d.by - d.bh * 0.08, d.bw * 1.5, d.bh * 1.2, 'none', 'stroke="rgba(0,0,0,.18)" stroke-width="5"') +
      both(s => [[-0.55, 1.18], [0.05, 1.3], [0.62, 1.08]].map(([y, x]) => el(100 + s * d.bw * x, d.by + d.bh * y, d.bw * 0.13, d.bh * 0.17, '#fff', 'opacity=".4"')).join('')),
    front: (c, d) => feet(d, c.d, 0.38) + el(100, d.by, d.bw, d.bh, c.m) + el(100, d.by + d.bh * 0.08, d.bw * 0.76, d.bh * 0.84, c.b) + `<path d="M100 ${d.by - d.bh * 0.7} V${d.by + d.bh * 0.86} M${100 - d.bw * 0.72} ${d.by + d.bh * 0.08} H${100 + d.bw * 0.72}" stroke="${c.d}" stroke-width="2.6" opacity=".45"/>` + arms(d, c.d),
    head: (c, d) => head(c, d, 1.08) + both(s => el(100 + s * d.hr * 0.2, d.hy - d.hr * 0.7, 4.4 * d.k, 3.4 * d.k, c.d) + el(100 + s * d.hr * 0.5, d.hy - d.hr * 0.58, 3.4 * d.k, 2.8 * d.k, c.d)) + eyes(d, { gap: 0.46, r: 0.27, y: 0 }) + cheeks(d, 0.42, 0.74) + mouth(d, 0.4, 0.3),
    egg: c => [[72, 66], [118, 60], [52, 106], [98, 100], [144, 104], [74, 142], [122, 144]].map(([x, y]) => `<path d="M${x - 18} ${y} l9 -16 h18 l9 16 l-9 16 h-18z" fill="${c.a}" opacity=".75"/>`).join(''),
  },
  krokodilas: {
    name: 'Krokodiliukas', food: 'fish',
    colors: [{ m: '#72BF4B', d: '#4C9330', b: '#EFF6BE', a: '#FFD21F' }, { m: '#4FB9A6', d: '#2B8677', b: '#DDF7E8', a: '#FF9F2E' }, { m: '#A98BE8', d: '#7A5AC4', b: '#F0E6FF', a: '#8BE06A' }],
    back: (c, d) => tail(d, c.d) + [0, 1, 2].map(i => `<path d="M${100 + d.bw * 0.9 + i * 11 * d.k} ${d.by + d.bh * 0.5 - i * 8 * d.k} l${8 * d.k} ${-15 * d.k} l${9 * d.k} ${11 * d.k}Z" fill="${c.a}"/>`).join(''),
    front: (c, d) => feet(d, c.d, 0.38) + body(c, d) + [0.2, 0.5].map(y => `<path d="M${100 - d.bw * 0.46} ${d.by - d.bh * 0.3 + d.bh * y} H${100 + d.bw * 0.46}" stroke="${c.d}" stroke-width="2.4" opacity=".35"/>`).join('') + arms(d, c.d),
    head: (c, d) => both(s => el(100 + s * d.hr * 0.5, d.hy - d.hr * 0.56, d.hr * 0.4, d.hr * 0.4, c.m)) + el(100, d.hy, d.hr * 1.02, d.hr * 0.78, c.m) + el(100, d.hy + d.hr * 0.4, d.hr * 1.2, d.hr * 0.46, c.m) + el(100, d.hy + d.hr * 0.56, d.hr * 1.02, d.hr * 0.28, c.b) +
      eyes(d, { gap: 0.5, r: 0.25, y: -0.5 }) + cheeks(d, 0.16, 0.86) + nostrils(d, c.d, 0.12, 0.2) +
      `<path d="M${100 - d.hr * 0.96} ${d.hy + d.hr * 0.4} Q100 ${d.hy + d.hr * 0.66} ${100 + d.hr * 0.96} ${d.hy + d.hr * 0.4}" stroke="${c.d}" stroke-width="3.6" fill="none" stroke-linecap="round"/>` +
      `<path class="mouth-open" d="M${100 - d.hr * 0.7} ${d.hy + d.hr * 0.48} Q100 ${d.hy + d.hr * 0.66} ${100 + d.hr * 0.7} ${d.hy + d.hr * 0.48} Q${100 + d.hr * 0.5} ${d.hy + d.hr * 0.98} 100 ${d.hy + d.hr} Q${100 - d.hr * 0.5} ${d.hy + d.hr * 0.98} ${100 - d.hr * 0.7} ${d.hy + d.hr * 0.48}Z" fill="#8C2F2A"/>` +
      [-0.62, -0.28, 0.28, 0.62].map(x => { const X = 100 + x * d.hr, Y = d.hy + d.hr * (0.55 - Math.abs(x) * 0.1); return `<path d="M${X - 4.4} ${Y - 2} h8.800 l-4.400 8.500z" fill="#fff"/>`; }).join(''),
    egg: c => [58, 88, 118, 148].map((y, i) => `<path d="M24 ${y} Q100 ${y + 26} 176 ${y}" stroke="${i % 2 ? c.a : c.d}" stroke-width="11" fill="none"/>`).join(''),
  },
  peleda: {
    name: 'Pelėdžiukas', food: 'cheese',
    colors: [{ m: '#B98352', d: '#8A5A31', b: '#FBE9CB', a: '#FFB21F' }, { m: '#8FA3C8', d: '#5F749E', b: '#F0F5FF', a: '#FFC531' }, { m: '#F29BB8', d: '#CF6489', b: '#FFF0F5', a: '#FF9F2E' }],
    back: () => '',
    front: (c, d) => feet(d, c.a, 0.26) + body(c, d) + [0, 1, 2].map(r => [-1, 0, 1].slice(0, r === 2 ? 3 : 3).map(x => `<path d="M${100 + x * d.bw * 0.34 - 5} ${d.by - d.bh * 0.22 + r * d.bh * 0.28} l5 5.500 l5 -5.500" stroke="${c.d}" stroke-width="2.600" fill="none" stroke-linecap="round" opacity=".6"/>`).join('')).join('') +
      both(s => at(100 + s * d.bw * 0.94, d.by - d.bh * 0.42, d.k, `<path d="M4 -6 Q-24 6 -20 52 Q0 48 8 22Z" fill="${c.d}"/><path d="M-10 20 Q-12 32 -12 40 M0 18 Q-3 28 -3 36" stroke="${c.b}" stroke-width="2.600" stroke-linecap="round" fill="none" opacity=".6"/>`, -s)),
    head: (c, d) => both(s => at(100 + s * d.hr * 0.66, d.hy - d.hr * 0.62, d.k * 1.1, `<path d="M-14 12 Q-14 -14 -20 -26 Q4 -18 14 2Z" fill="${c.d}"/>`, -s)) + head(c, d) + both(s => el(100 + s * d.hr * 0.42, d.hy - d.hr * 0.04, d.hr * 0.46, d.hr * 0.46, c.b)) + eyes(d, { gap: 0.42, r: 0.31, y: -0.04 }) + cheeks(d, 0.46, 0.78) + beak(d, c.a, '#A8541A', 0.24, 0.8),
    egg: c => [[60, 72], [100, 58], [140, 72], [46, 106], [82, 96], [118, 96], [154, 106], [60, 138], [100, 132], [140, 138], [82, 166], [118, 166]].map(([x, y]) => `<path d="M${x - 9} ${y - 6} l9 11 l9 -11" stroke="${c.d}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join(''),
  },
  pingvinas: {
    name: 'Pingviniukas', food: 'fish',
    colors: [{ m: '#3E4A68', d: '#2B344C', b: '#FFFFFF', a: '#FFB21F' }, { m: '#4C8FD8', d: '#2C66A8', b: '#FFFFFF', a: '#FF8A3D' }, { m: '#9A6BD0', d: '#7044A6', b: '#FFF6FF', a: '#FFC531' }],
    back: (c, d) => both(s => at(100 + s * d.bw * 0.84, d.by - d.bh * 0.5, d.k * 1.05, `<path d="M4 -4 Q-26 10 -32 46 Q-14 44 6 22Z" fill="${c.d}"/>`, -s)),
    front: (c, d) => feet(d, c.a, 0.36) + el(100, d.by, d.bw, d.bh, c.m) + el(100, d.by + d.bh * 0.1, d.bw * 0.76, d.bh * 0.86, c.b),
    head: (c, d, st) => head(c, d, 1.06) + both(s => el(100 + s * d.hr * 0.36, d.hy + d.hr * 0.06, d.hr * 0.5, d.hr * 0.56, c.b)) + el(100, d.hy + d.hr * 0.42, d.hr * 0.66, d.hr * 0.4, c.b) + eyes(d, { gap: 0.4, r: 0.24, y: 0.02 }) + cheeks(d, 0.42, 0.62) + beak(d, c.a, '#B5531C', 0.28) +
      (st === 3 ? both(s => at(100 + s * d.hr * 0.5, d.hy - d.hr * 0.52, 1, `<path d="M6 2 Q-14 -8 -34 -2 Q-16 -14 4 -8Z" fill="${c.a}"/>`, -s)) : ''),
    egg: c => `<path d="M20 112 Q46 94 72 112 T124 112 T180 112 V200 H20Z" fill="${c.m}"/>` + [[70, 62], [118, 54], [96, 86], [140, 88], [56, 92]].map(([x, y]) => `<path d="M${x - 8} ${y} h16 M${x} ${y - 8} v16 M${x - 6} ${y - 6} l12 12 M${x + 6} ${y - 6} l-12 12" stroke="${c.m}" stroke-width="3" stroke-linecap="round"/>`).join('') + [[70, 146], [118, 140], [96, 168], [142, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff" opacity=".85"/>`).join(''),
  },
  ilgakaklis: {
    name: 'Ilgakaklis', food: 'banana',
    dim: [null, { hy: 104, hr: 36, by: 162, bw: 36, bh: 27, k: 0.62 }, { hy: 72, hr: 32, by: 152, bw: 42, bh: 36, k: 0.86 }, { hy: 44, hr: 30, by: 146, bw: 52, bh: 43, k: 1.15 }],
    colors: [{ m: '#6EC5E9', d: '#3C97C2', b: '#E6F8FF', a: '#FF9F2E' }, { m: '#F4A85B', d: '#CC7A2C', b: '#FFF1D8', a: '#D9553B' }, { m: '#8ED27C', d: '#5BA548', b: '#F4FBDD', a: '#B96BE0' }],
    back: (c, d) => tail(d, c.m),
    front: (c, d) => feet(d, c.d) + body(c, d) + both(s => el(100 + s * d.bw * 0.78, d.by - d.bh * 0.1, 6 * d.k, 5 * d.k, c.a, 'opacity=".8"') + el(100 + s * d.bw * 0.7, d.by - d.bh * 0.5, 4.6 * d.k, 4 * d.k, c.a, 'opacity=".8"')) + `<path d="M100 ${d.by - d.bh * 0.4} V${d.hy}" stroke="${c.m}" stroke-width="${d.hr * 0.92}" stroke-linecap="round"/><path d="M100 ${d.by} V${d.hy + d.hr * 0.6}" stroke="${c.b}" stroke-width="${d.hr * 0.44}" stroke-linecap="round"/>` + arms(d, c.d),
    head: (c, d) => both(s => el(100 + s * d.hr * 0.94, d.hy - d.hr * 0.5, 8 * d.k + 3, 5 * d.k + 2, c.d, `transform="rotate(${s * -24} ${100 + s * d.hr * 0.94} ${d.hy - d.hr * 0.5})"`)) + head(c, d, 1.14) + [[-0.2, -0.76], [0.24, -0.7]].map(([x, y]) => el(100 + d.hr * x, d.hy + d.hr * y, 4.6 * d.k, 3.6 * d.k, c.a, 'opacity=".8"')).join('') + muzzle(d, c.b, 0.7, 0.4, 0.42) + eyes(d, { gap: 0.5, r: 0.28, y: -0.16 }) + cheeks(d, 0.24, 0.82) + nostrils(d, c.d, 0.22) + mouth(d, 0.46, 0.28),
    egg: c => [[66, 70, 15], [118, 58, 11], [140, 98, 16], [94, 100, 13], [50, 116, 12], [74, 148, 17], [122, 148, 14], [100, 38, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.a}" opacity=".85"/>`).join(''),
  },
  vienaragis: {
    name: 'Vienaragiukas', food: 'apple',
    colors: [{ m: '#FFFFFF', d: '#D9CDEB', b: '#FFE6F1', a: '#FF8FC4' }, { m: '#D8C6FF', d: '#A98BE0', b: '#F7F0FF', a: '#6FC8F2' }, { m: '#4B4A78', d: '#33325A', b: '#8785BC', a: '#FFC531' }],
    back: (c, d) => ['#FF7EB9', '#FFC531', '#6FC8F2'].map((f, i) => `<path d="M${100 + d.bw * 0.6} ${d.by + d.bh * 0.1 + i * 5} q${(30 + i * 5) * d.k} ${(-24 + i * 9) * d.k} ${(36 + i * 3) * d.k} ${(18 + i * 7) * d.k}" stroke="${f}" stroke-width="${9 * d.k}" fill="none" stroke-linecap="round"/>`).join(''),
    front: (c, d) => feet(d, c.a, 0.3) + el(100, d.by, d.bw, d.bh, c.m, `stroke="${c.d}" stroke-width="2"`) + el(100, d.by + d.bh * 0.16, d.bw * 0.6, d.bh * 0.7, c.b) + arms(d, c.d),
    head: (c, d, st, hat) => both(s => at(100 + s * d.hr * 0.7, d.hy - d.hr * 0.66, d.k * 1.05, `<path d="M-13 14 Q-20 -10 -12 -24 Q6 -14 12 6Z" fill="${c.m}" stroke="${c.d}" stroke-width="2"/><path d="M-8 6 Q-12 -6 -9 -15 Q1 -8 4 4Z" fill="${c.a}"/>`, -s)) + el(100, d.hy, d.hr * 1.06, d.hr, c.m, `stroke="${c.d}" stroke-width="2"`) +
      (hat ? '' : `<g transform="translate(100 ${d.hy - d.hr * 0.8}) scale(${d.k * 1.1})"><path d="M-8 4 L0 -42 L8 4Z" fill="#FFD24A"/><path d="M-6 -7 L6 -11 M-4 -18 L4 -22" stroke="#D99A12" stroke-width="3" stroke-linecap="round"/></g>`) +
      ['#FF7EB9', '#FFC531', '#6FC8F2'].map((f, i) => `<path d="M${100 - d.hr * (0.5 - i * 0.26)} ${d.hy - d.hr * (0.82 + i * 0.05)} q${-10 + i * 4} ${d.hr * 0.18} ${-2 + i * 3} ${d.hr * 0.36}" stroke="${f}" stroke-width="${d.hr * 0.22}" fill="none" stroke-linecap="round"/>`).join('') +
      muzzle(d, c.b, 0.58, 0.34, 0.5) + eyes(d, { y: 0 }) + cheeks(d, 0.36, 0.78) + nostrils(d, c.d, 0.38, 0.18) + mouth(d, 0.52, 0.2),
    egg: () => [[66, 74, 1], [122, 62, 0.8], [98, 104, 1.1], [146, 112, 0.8], [50, 124, 0.8], [78, 152, 0.9], [126, 152, 1]].map(([x, y, k], i) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -16 L4.700 -5 L16 -5 L7 3 L10 14 L0 7 L-10 14 L-7 3 L-16 -5 L-4.700 -5Z" fill="${['#FF7EB9', '#FFC531', '#6FC8F2'][i % 3]}"/>`).join(''),
  },
};
export const PET_IDS = Object.keys(PETS);
const dims = (kind, stage) => (PETS[kind].dim || DIM)[stage];
export const bodyDims = dims;                                 // kur galva ir kūnas – ten dedamos išdaigų dalys (js/pet-mess.js)

// Kaklo papuošalai: (0, 0) – kaklo vidurys, plotis apie 60
export const NECK = {
  scarf: '<path d="M-32 -7 Q0 11 32 -7 L31 5 Q0 24 -31 5Z" fill="#F2343B"/><path d="M12 9 L20 38 L34 32 L25 4Z" fill="#D3222A"/><path d="M17 26 L30 21" stroke="#fff" stroke-width="3.500"/>',
  bell: '<path d="M-31 -7 Q0 11 31 -7 L30 1 Q0 19 -30 1Z" fill="#3D6BFF"/><circle cy="14" r="9" fill="#FFC531" stroke="#D98F0E" stroke-width="2"/><path d="M-5 16 H5 M0 16 V22" stroke="#8B5A00" stroke-width="2.600" stroke-linecap="round"/>',
  bowtie: '<path d="M0 6 L-24 -7 Q-29 6 -24 19Z M0 6 L24 -7 Q29 6 24 19Z" fill="#8E44D9"/><circle cy="6" r="6.500" fill="#6A2BB0"/>',
  medal: '<path d="M-26 -8 L0 20 L26 -8" stroke="#2F6BFF" stroke-width="7" fill="none" stroke-linejoin="round"/><circle cy="26" r="13" fill="#FFC531" stroke="#D98F0E" stroke-width="2.500"/><path d="M0 18 l2.600 5.600 6 .6 -4.500 4 1.300 6 -5.400 -3.200 -5.400 3.200 1.300 -6 -4.500 -4 6 -.6z" fill="#fff"/>',
};
const NECK_AT = { ilgakaklis: 1.5 }, NECK_K = { ilgakaklis: 0.6 };      // ilgakakliui – žemiau galvos ir siauriau

// stage 1–3; wear: { hat, neck }
export function petSVG(kind, color = 0, stage = 1, wear = {}) {
  const K = PETS[kind], c = K.colors[color] || K.colors[0], d = dims(kind, stage), hat = wear.hat && HATS[wear.hat] ? wear.hat : null;
  const neckY = d.hy + d.hr * (NECK_AT[kind] || 0.92), nk = d.bw / (stage === 1 ? 34 : 40) * (NECK_K[kind] || 1);
  const low = kind === 'krokodilas';                            // akys ant kaktos, todėl kepurė aukščiau
  const cap = !hat ? '' : hat === 'glasses' ? at(100, d.hy + d.hr * (low ? -0.48 : 0), d.hr * 0.9 / 30, HATS.glasses) : at(100, d.hy - d.hr * (low ? 0.8 : 0.78), d.hr / 34, HATS[hat]);
  return `<svg class="pet-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${el(100, 193, d.bw * 1.15, 5, '#000', 'opacity=".13"')}<g class="p-all">${K.back(c, d, stage)}${K.front(c, d, stage)}` +
    `${wear.neck && NECK[wear.neck] ? at(100, neckY, nk, NECK[wear.neck]) : ''}<g class="p-head">${K.head(c, d, stage, hat && hat !== 'glasses')}${cap}</g></g></svg>`;
}
export const eyesAt = (kind, stage) => dims(kind, stage).hy / 200;      // kur galva – ten skrenda maistas

const SHELL = 'M100 20 C138 20 165 84 165 126 C165 166 136 190 100 190 C64 190 35 166 35 126 C35 84 62 20 100 20Z';
const CRACKS = ['M100 60 L92 74 L104 84 L96 98', 'M96 98 L112 108 L104 122 M92 74 L74 80 L66 72 M104 84 L124 80 L134 88', 'M66 72 L52 84 L44 80 M134 88 L148 82 L156 92 M104 122 L118 134 M104 122 L88 132 L80 126'];
let uid = 0;
// crack 0–3 – kiek įskilęs
export function eggSVG(kind, color = 0, crack = 0) {
  const c = PETS[kind].colors[color] || PETS[kind].colors[0], id = 'egg' + uid++, base = { pingvinas: '#EAF4FF', vienaragis: color === 2 ? '#C9C7F0' : '#FFFFFF' }[kind] || c.b;
  return `<svg class="egg-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="${id}"><path d="${SHELL}"/></clipPath></defs>${el(100, 191, 62, 6, '#000', 'opacity=".13"')}` +
    `<g class="egg-all"><path d="${SHELL}" fill="${base}"/><g clip-path="url(#${id})">${PETS[kind].egg(c)}<path d="M36 126 C36 168 66 194 104 192 C78 182 58 160 58 124 C58 92 70 52 88 26 C52 40 36 92 36 126Z" fill="#fff" opacity=".28"/></g><path d="${SHELL}" fill="none" stroke="rgba(0,0,0,.16)" stroke-width="4"/>` +
    `<path d="${CRACKS.slice(0, crack).join(' ')}" stroke="#4A3B2A" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g></svg>`;
}
// Lizdas, kuriame guli kiaušinis
export const NEST = `<svg viewBox="0 0 200 70" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M10 20 Q100 48 190 20 Q186 64 100 66 Q14 64 10 20Z" fill="#B9813F"/><g stroke="#8F5F28" stroke-width="4" stroke-linecap="round" fill="none"><path d="M18 30 Q60 48 96 40 M60 54 Q110 60 150 42 M110 40 Q150 44 182 28 M30 46 Q70 62 112 58"/></g><g stroke="#DDAA62" stroke-width="4" stroke-linecap="round" fill="none"><path d="M8 18 L-2 8 M30 32 Q80 50 130 38 M140 54 Q170 46 184 30 M192 18 L202 6 M70 60 L64 70 M150 50 L160 62"/></g></svg>`;
