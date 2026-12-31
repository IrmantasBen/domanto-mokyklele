// Piešimo studijos dažai: 31 spalva ir 9 raštuoti dažai (vaivorykštė, auksas, žvaigždutės…).
// Raštas – kartojama 16×16 plytelė: spalvinant naudojama kaip SVG <pattern>, laisvai piešiant – kaip drobės raštas.
import { el, tap } from './ui.js';
import * as audio from './audio.js';

export const COLORS = ['#222222', '#F2343B', '#FF6F61', '#FF8A1F', '#FFB74D', '#FFD21F', '#FFF3A0', '#C8F09A', '#8BD94C', '#1F9E48', '#0B5D3B', '#19C2B5', '#B5F0E6', '#7FD3FF', '#2F9BFF', '#2F6BFF', '#123C8C', '#5E2A8A', '#8E44D9', '#C9A7F5',
  '#FF7EB9', '#FFC4DD', '#E0218A', '#A31621', '#5A3A22', '#8B5A2B', '#C98A45', '#F6CDA8', '#667085', '#B4BCCB', '#FFFFFF'];

const T = 16;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const star = (x, y, r, c) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; return `${(x + q * Math.cos(a)).toFixed(2)} ${(y + q * Math.sin(a)).toFixed(2)}`; }).join('L')}Z"/>`;
const heart = (x, y, k, c) => `<path fill="${c}" transform="translate(${x} ${y}) scale(${k})" d="M0 4 Q-5.500 0 -4.600 -3 Q-3 -6 0 -2.600 Q3 -6 4.600 -3 Q5.500 0 0 4Z"/>`;
const spark = (x, y, r, c) => `<path fill="${c}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;
const bloom = (x, y, c) => [0, 1, 2, 3, 4].map(i => dot((x + 2.3 * Math.cos(i * 1.2566 - 1.57)).toFixed(2), (y + 2.3 * Math.sin(i * 1.2566 - 1.57)).toFixed(2), 1.7, c)).join('') + dot(x, y, 1.5, '#FFC531');
const base = c => `<rect width="${T}" height="${T}" fill="${c}"/>`;
const RAINBOW = ['#F2343B', '#FF8A1F', '#FFD21F', '#3DBB4F', '#2F9BFF', '#8E44D9'];
// Raštai: pavadinimas -> plytelės turinys
export const FX = {
  rainbow: RAINBOW.map((c, i) => `<rect y="${(i * T / 6).toFixed(3)}" width="${T}" height="${(T / 6 + 0.05).toFixed(3)}" fill="${c}"/>`).join(''),
  gold: base('#F5BE27') + spark(4, 5, 3.4, '#FFF6C9') + spark(12, 12, 3, '#FFF6C9') + dot(12, 4, 1, '#FFE98A') + dot(5, 12.500, 1.200, '#D9960A') + dot(9, 8, 0.8, '#D9960A') + dot(15, 8, 0.7, '#FFF6C9'),
  stars: base('#2B3A9C') + star(4, 5, 3.5, '#FFD93B') + star(12, 12.500, 2.900, '#FFF1A8') + dot(12, 4, 0.8, '#fff') + dot(4, 13, 0.7, '#fff'),
  hearts: base('#FFD3E4') + heart(4.500, 5, 0.75, '#F2343B') + heart(12.200, 12.500, 0.62, '#FF6FAE'),
  flowers: base('#BFEFC0') + bloom(4.500, 4.800, '#fff') + bloom(12, 12, '#FF8AC0'),
  dots: base('#19B5D8') + dot(4, 4, 2.400, '#fff') + dot(12, 12, 2.400, '#FFE66B'),
  stripes: base('#fff') + '<path fill="#F2343B" d="M0 0H5.660L0 5.660ZM11.300 0H16V5.660L5.660 16H0V11.300ZM16 11.300V16H11.300Z"/>',
  checks: base('#FFF1D0') + '<path fill="#FF8A1F" d="M0 0H8V8H0ZM8 8H16V16H8Z"/>',
  waves: base('#2F6BFF') + '<path fill="none" stroke="#A9D8FF" stroke-width="1.800" d="M0 4Q4 0.500 8 4T16 4M0 12Q4 8.500 8 12T16 12"/>',
};
export const isFx = c => !!FX[c];
const tile = (id, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${T} ${T}">${FX[id]}</svg>`;
const url = (id, size) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(tile(id, size));

// Spalvinimui: raštai įdedami į patį paveikslėlį, todėl lieka ir jį išsaugojus
export const fillOf = c => isFx(c) ? `url(#fx-${c})` : c;
export function addFx(svg) {
  if (!svg || svg.querySelector('.fx')) return;
  svg.insertAdjacentHTML('afterbegin', `<defs class="fx">${Object.keys(FX).map(id => `<pattern id="fx-${id}" width="${T}" height="${T}" patternUnits="userSpaceOnUse">${FX[id]}</pattern>`).join('')}</defs>`);
}
// Laisvam piešimui: plytelės įkeliamos iš anksto; kol neįkelta – pirma rašto spalva
const tiles = {};
let ready = null;
export const loadFx = () => ready ||= Promise.all(Object.keys(FX).map(async id => { const i = new Image(); i.src = url(id, 96); await i.decode(); tiles[id] = i; })).catch(() => { ready = null; });
export const inkOf = (ctx, c) => !isFx(c) ? c : tiles[c] ? ctx.createPattern(tiles[c], 'repeat') : FX[c].match(/#[0-9A-F]{6}/i)[0];

// Spalvų juosta: visos spalvos matomos iš karto (gulsčiai – 2 eilės, stačiai – 4)
export function palette(onPick) {
  const box = el('div', 'palette');
  [...COLORS, ...Object.keys(FX)].forEach((c, i) => {
    const b = el('button', 'swatch' + (isFx(c) ? ' fx-sw' : '') + (i === 1 ? ' on' : ''));
    if (isFx(c)) b.style.backgroundImage = `url("${url(c, 48)}")`; else b.style.background = c;
    b.dataset.c = c;
    tap(b, () => { box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); audio.sfx.tap(); onPick(c); });
    box.appendChild(b);
  });
  return box;
}
