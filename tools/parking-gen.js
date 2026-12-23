// Galvosūkių „Išlaisvink mašiną“ generatorius (leidžiamas naršyklėje, rezultatas – app/js/games/parking-data.js).
// Nukopijuoti į app/_parking-gen.js, atidaryti programėlę ir konsolėje: (await import('/_parking-gen.js')).generate(1, 8)
import { parse, solve, N, EXIT } from './js/games/parking.js';

const MOVES = [[2, 3], [4, 5], [6, 7], [8, 10], [11, 14]], CARS = [[4, 5], [5, 7], [7, 9], [8, 11], [9, 12]];
const rnd = n => Math.floor(Math.random() * n);

function randomBoard(count) {
  const g = Array(N * N).fill('.');
  const x = rnd(2);
  g[EXIT * N + x] = g[EXIT * N + x + 1] = 'A';
  let made = 1;
  for (let tries = 0; made < count && tries < 200; tries++) {
    const len = rnd(10) < 7 ? 2 : 3, h = rnd(2) === 1, r = rnd(h ? N : N - len + 1), c = rnd(h ? N - len + 1 : N);
    if (h && r === EXIT) continue;                                   // vartų eilutėje kitų gulsčių mašinų nėra
    const cells = Array.from({ length: len }, (_, i) => (h ? r * N + c + i : (r + i) * N + c));
    if (cells.some(i => g[i] !== '.')) continue;
    const ch = String.fromCharCode(65 + made++);
    cells.forEach(i => (g[i] = ch));
  }
  return made === count ? g.join('') : null;
}

export function generate(level, want, ms = 20000) {
  const [lo, hi] = MOVES[level - 1], [cl, ch] = CARS[level - 1], out = new Map(), end = Date.now() + ms;
  while (out.size < want && Date.now() < end) {
    const b = randomBoard(cl + rnd(ch - cl + 1)), s = b && solve(parse(b));
    if (!s || s.length < lo || s.length > hi) continue;
    if (new Set(s.map(m => m[0])).size < Math.min(level + 1, 5)) continue;        // sprendime turi dalyvauti kelios mašinos
    out.set(b, s.length);
  }
  return [...out];
}
