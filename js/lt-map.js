// Lietuvos žemėlapis: juo naudojasi kelionė (travel.js) ir miestų žaidimas (games/cities.js).
// Vietos nurodomos tikromis koordinatėmis [ilguma, platuma].
import { el } from './ui.js';

export const W = 342, H = 268, X = lon => (lon - 20.9) * 57.07, Y = lat => (56.5 - lat) * 100;
export const xy = ([lon, lat]) => [X(lon), Y(lat)];
const line = (list, close = true) => 'M' + list.map(p => xy(p).map(n => n.toFixed(1)).join(' ')).join('L') + (close ? 'Z' : '');
const curve = list => {                                                     // švelni kreivė per taškus
  const p = list.map(xy); let d = `M${p[0].map(n => n.toFixed(1)).join(' ')}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(n => n.toFixed(1)).join(' ')}`;
  }
  return d;
};
const BORDER = [[21.06, 56.07], [21.33, 56.22], [21.6, 56.32], [22.05, 56.42], [22.6, 56.38], [22.95, 56.4], [23.17, 56.37], [23.5, 56.33], [23.75, 56.36], [24.1, 56.26], [24.55, 56.29], [24.9, 56.42], [25.05, 56.2], [25.5, 56.16], [25.7, 56.1], [26, 55.96], [26.2, 55.87], [26.38, 55.71], [26.6, 55.68], [26.62, 55.58], [26.55, 55.4], [26.8, 55.3], [26.47, 55.33], [26.26, 55.13], [26.3, 54.98], [25.86, 54.93], [25.7, 54.8], [25.75, 54.58], [25.55, 54.35], [25.6, 54.17], [25.8, 54.23], [25.78, 54.15], [25.55, 54.15], [25.5, 54.3], [25.35, 54.25], [25.2, 54.21], [25.08, 54.13], [24.82, 54.14], [24.77, 53.97], [24.39, 53.89], [23.93, 53.93], [23.51, 53.95], [23.48, 54.14], [23.36, 54.23], [23.05, 54.31], [22.79, 54.36], [22.7, 54.45], [22.7, 54.63], [22.87, 54.79], [22.85, 54.9], [22.58, 55.06], [22.05, 55.08], [21.65, 55.18], [21.38, 55.28], [21.19, 55.34], [21.25, 55.45], [21.17, 55.55], [21.13, 55.7], [21.07, 55.8], [21.05, 55.92]];
const SPIT = [[21.09, 55.72], [21.02, 55.52], [20.93, 55.28], [20.99, 55.28], [21.07, 55.48], [21.12, 55.69]];
const NEMUNAS = [[24.2, 53.9], [23.98, 54.02], [24.1, 54.25], [23.95, 54.4], [24.05, 54.6], [23.9, 54.78], [23.88, 54.9], [23.5, 55.05], [23.1, 55.08], [22.75, 55.07], [22.3, 55.08], [21.85, 55.15], [21.38, 55.31]];
const NERIS = [[25.75, 54.86], [25.42, 54.82], [25.25, 54.69], [24.95, 54.78], [24.6, 54.98], [24.3, 55.08], [23.88, 54.9]];
const tree = (lon, lat, k = 1) => { const [x, y] = xy([lon, lat]); return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})"><path d="M-1 3 V6 H1 V3Z" fill="#8B5A2B"/><path d="M0 -8 L5 -1 H3 L6 4 H-6 L-3 -1 H-5Z" fill="#3E9A56"/></g>`; };
const mapSVG = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<rect width="${W}" height="${H}" fill="#DDF0DB"/><path d="M0 0 H${X(21.06)} L${xy([21.06, 56.07]).join(' ')} L${xy([21.05, 55.92]).join(' ')} L${xy([21.13, 55.7]).join(' ')} L${xy([21.25, 55.45]).join(' ')} L${xy([21.19, 55.34]).join(' ')} L${xy([21.3, 55.2]).join(' ')} L${X(21.1)} ${Y(54.95)} L0 ${Y(54.9)}Z" fill="#8FD3F4"/>
<g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"><path d="M1 22 q3 -3 6 0"/><path d="M1 96 q3 -3 6 0"/><path d="M2 152 q3 -3 6 0"/></g>
<path d="${line(BORDER)}" fill="#7DBB6B" transform="translate(0 4)" opacity=".55"/><path d="${line(BORDER)}" fill="#C6E89B" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/><path d="${line(SPIT)}" fill="#F6DD9A" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
<g fill="none" stroke="#5DB7EA" stroke-linecap="round"><path d="${curve(NEMUNAS)}" stroke-width="3.4"/><path d="${curve(NERIS)}" stroke-width="2.6"/></g>
${[[24.45, 54.2], [24.6, 54.12, 0.8], [23.75, 54.2, 0.9], [25.5, 55.3], [25.8, 55.62, 0.9], [25.65, 55.4, 0.8], [22.6, 55.55], [22.8, 55.48, 0.8], [23.0, 55.2, 0.9], [25.3, 54.42, 0.8], [24.2, 55.62], [24.35, 55.55, 0.8], [21.75, 55.45, 0.9], [24.75, 55.2, 0.9], [26.2, 55.45, 0.8], [22.5, 56.25, 0.8], [23.9, 56.22, 0.8]].map(t => tree(...t)).join('')}
<g fill="#5DB7EA"><ellipse cx="${X(25.95)}" cy="${Y(55.5)}" rx="5" ry="3"/><ellipse cx="${X(26.05)}" cy="${Y(55.3)}" rx="4" ry="2.6"/><ellipse cx="${X(23.45)}" cy="${Y(54.27)}" rx="3.6" ry="2.4"/></g></svg>`;
export const spot = (n, at) => { n.style.left = (100 * X(at[0]) / W).toFixed(2) + '%'; n.style.top = (100 * Y(at[1]) / H).toFixed(2) + '%'; };
export const mapBox = () => { const wrap = el('div', 'tv-map-wrap'), map = el('div', 'tv-map', mapSVG); wrap.appendChild(map); return [wrap, map]; };
