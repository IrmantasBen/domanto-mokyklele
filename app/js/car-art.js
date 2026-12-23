// Mašinų skilties piešiniai: supaprastinti (savi, ne oficialūs) automobilių markių ženkliukai ir Lietuvos kelio ženklai.
// Naudojami kaip paveikslėliai: pic('logo:audi'), pic('sign:stop').
import { addPics } from './pics.js';

const DARK = '#3A4152', RED = '#D8232A', BLUE = '#1D3F8F';
const line = (d, c, w, more = 'stroke-linecap="round" stroke-linejoin="round"') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
const fill = (d, c, more = '') => `<path d="${d}" fill="${c}" ${more}/>`;
const ring = (r, c, w, x = 50, y = 50) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const oval = (rx, ry, c, w, x = 50, y = 50, f = 'none') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
const label = (t, y, size, c, more = '') => `<text x="50" y="${y}" font-size="${size}" text-anchor="middle" fill="${c}" font-family="Arial, Roboto, sans-serif" font-weight="800" ${more}>${t}</text>`;
const star4 = (x, y, r) => fill(`M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28}Z`, '#fff');

const LOGOS = {
  audi: [20, 40, 60, 80].map(x => ring(15, DARK, 5.5, x)).join(''),
  bmw: `<circle cx="50" cy="50" r="47" fill="#1B1D24"/><circle cx="50" cy="50" r="30" fill="#fff"/>${fill('M50 50V20A30 30 0 0 0 20 50Z', '#2F8FE0')}${fill('M50 50V80A30 30 0 0 0 80 50Z', '#2F8FE0')}${ring(30, '#C9CED8', 3)}${ring(46, '#C9CED8', 2.5)}`,
  mercedes: ring(43, DARK, 5.5) + fill('M50 8L55.5 46.5L87 71.5L50 56.5L13 71.5L44.5 46.5Z', DARK),
  vw: `<circle cx="50" cy="50" r="47" fill="${BLUE}"/>${ring(40, '#fff', 4.5)}${line('M36 15L50 46L64 15', '#fff', 7, 'stroke-linecap="butt"')}${line('M14 36L34 81L50 53L66 81L86 36', '#fff', 7, 'stroke-linecap="butt"')}`,
  toyota: oval(46, 32, RED, 6) + oval(27, 15, RED, 5.5, 50, 36) + oval(11.5, 30, RED, 5.5),
  opel: ring(36, DARK, 7) + fill('M0 58L59 37L55 50L100 42L41 63L45 50Z', DARK, 'stroke="#fff" stroke-width="3" stroke-linejoin="round"'),
  volvo: ring(31, DARK, 7.5, 44, 56) + line('M67 33L89 11', DARK, 7.5) + line('M71 10H90V29', DARK, 7.5) + `<rect x="7" y="47" width="74" height="18" fill="${BLUE}"/><text x="44" y="61" font-size="14" text-anchor="middle" fill="#fff" font-family="Arial, Roboto, sans-serif" font-weight="800" letter-spacing="1.5">VOLVO</text>`,
  renault: fill('M50 3L84 50L50 97L16 50ZM50 27L33 50L50 73L67 50Z', '#2B2E38', 'fill-rule="evenodd"') + line('M50 27L50 3', '#fff', 3) + line('M50 73V97', '#fff', 3),
  citroen: line('M15 50L50 20L85 50', RED, 13, 'stroke-linecap="butt" stroke-linejoin="miter"') + line('M15 84L50 54L85 84', RED, 13, 'stroke-linecap="butt" stroke-linejoin="miter"'),
  mazda: oval(46, 37, DARK, 5.5) + line('M9 38C30 36 43 44 50 64C57 44 70 36 91 38', DARK, 6.5),
  honda: line('M14 14Q50 7 86 14L77 86Q50 92 23 86Z', RED, 6) + line('M31 25L36 77M69 25L64 77M34 51H66', RED, 10, 'stroke-linecap="butt"'),
  ford: oval(48, 27, '#C9CED8', 2, 50, 50, BLUE) + oval(43, 22.5, '#fff', 2) + `<text x="50" y="61" font-size="35" text-anchor="middle" fill="#fff" font-family="'Brush Script MT','Dancing Script',cursive" font-style="italic" font-weight="700">Ford</text>`,
  skoda: `<circle cx="50" cy="50" r="47" fill="#2F9E44"/>${ring(39, '#fff', 4)}${fill('M22 56H64V47L84 61L64 75V66H22Z', '#fff')}${fill('M27 51C27 34 40 23 60 21C53 30 51 40 51 51Z', '#fff')}${line('M36 51C36 41 41 33 50 28M44 51C44 43 47 36 53 30', '#2F9E44', 2.5)}`,
  kia: oval(47, 30, RED, 5.5) + line('M22 36V64M22 53L36 36M27 48L38 64M49 36V64M58 64L68 36L78 64', RED, 6, 'stroke-linecap="butt" stroke-linejoin="miter"'),
  hyundai: oval(47, 30, BLUE, 6) + line('M39 29C38 44 33 57 25 69M75 31C67 43 63 56 61 71M34 54C45 45 56 58 67 47', BLUE, 8, 'stroke-linecap="butt"'),
  nissan: ring(35, DARK, 7) + `<rect x="2" y="40" width="96" height="20" fill="#fff"/><rect x="4" y="42" width="92" height="16" rx="2" fill="${DARK}"/>` + label('NISSAN', 55.5, 15, '#fff', 'letter-spacing="2.5"'),
  tesla: fill('M10 20C34 9 66 9 90 20L86 29C80 25.5 70 23.5 62 23.5L50 93L38 23.5C30 23.5 20 25.5 14 29Z', RED) + line('M13 14C35 4 65 4 87 14', RED, 4),
  mitsubishi: fill('M50 8L65 33L50 58L35 33ZM50 58L35 84H5L20 58ZM50 58L65 84H95L80 58Z', RED, 'stroke="#fff" stroke-width="2.5" stroke-linejoin="round"'),
  subaru: oval(47, 30, '#C9CED8', 4, 50, 50, '#1D4FA0') + star4(27, 44, 13) + star4(50, 34, 6.5) + star4(70, 38, 6.5) + star4(80, 53, 6.5) + star4(47, 56, 6.5) + star4(63, 65, 6.5),
  chevrolet: fill('M3 62L15 40H35L38 28H66L63 40H97L85 62H65L62 74H34L37 62Z', '#E3AA2B', 'stroke="#9A7016" stroke-width="3.5" stroke-linejoin="round"'),
};

// ---- kelio ženklai ----
const INK = '#1B1D24';
const warn = inner => fill('M50 7L96 88H4Z', '#fff', `stroke="${RED}" stroke-width="9" stroke-linejoin="round"`) + inner;       // trikampis – įspėja
const ban = inner => `<circle cx="50" cy="50" r="42" fill="#fff" stroke="${RED}" stroke-width="10"/>${inner}`;                    // raudonas ratas – draudžia
const must = inner => `<circle cx="50" cy="50" r="47" fill="#1F5FBF"/>${ring(43, '#fff', 2)}${inner}`;                           // mėlynas ratas – liepia
const info = inner => `<rect x="4" y="4" width="92" height="92" rx="9" fill="#1F5FBF"/><rect x="7.5" y="7.5" width="85" height="85" rx="6" fill="none" stroke="#fff" stroke-width="2"/>${inner}`;   // mėlynas kvadratas – praneša
const panel = inner => info(`<rect x="19" y="19" width="62" height="62" rx="4" fill="#fff"/>${inner}`);
const bike = c => `<g fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="31" cy="60" r="12.5"/><circle cx="69" cy="60" r="12.5"/><path d="M31 60L42 42H61L69 60M42 42L50 60L61 42M31 60H50M42 42L39 35M34 35H44M61 42L58 32H67"/></g>`;
const man = (c, x, y, k = 1) => `<g transform="translate(${x},${y}) scale(${k})" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle cx="0" cy="-26" r="4" fill="${c}"/><path d="M1 -14L-1 6L9 26M-1 6L-10 26M1 -13L-11 -2M1 -13L11 0"/></g>`;

const SIGNS = {
  stop: fill('M31 4H69L96 31V69L69 96H31L4 69V31Z', RED, 'stroke="#fff" stroke-width="3"') + label('STOP', 61, 31, '#fff'),
  crossing: info(fill('M50 13L89 84H11Z', '#fff') + man('#1B1D24', 50, 56, 0.74) + [28, 40, 52, 64].map(x => `<rect x="${x}" y="77" width="7" height="6" fill="#1B1D24"/>`).join('')),
  parking: info(label('P', 76, 74, '#fff')),
  kids: warn(man('#1B1D24', 38, 63, 0.72) + man('#1B1D24', 61, 66, 0.6)),
  hospital: panel(`${line('M27 72V48M27 63H73M73 72V58', '#1B1D24', 5)}<rect x="39" y="54" width="32" height="8" rx="4" fill="#1B1D24"/><circle cx="34" cy="55" r="4.5" fill="#1B1D24"/>${fill('M46 24H54V31H61V39H54V46H46V39H39V31H46Z', RED)}`),
  bus: panel(`<rect x="24" y="32" width="52" height="32" rx="5" fill="#1B1D24"/>${[28, 40, 52].map(x => `<rect x="${x}" y="37" width="9" height="10" rx="1.5" fill="#fff"/>`).join('')}<rect x="64" y="37" width="8" height="20" rx="1.5" fill="#fff"/><circle cx="35" cy="66" r="6" fill="#1B1D24" stroke="#fff" stroke-width="2"/><circle cx="64" cy="66" r="6" fill="#1B1D24" stroke="#fff" stroke-width="2"/>`),
  noentry: `<circle cx="50" cy="50" r="47" fill="${RED}"/><rect x="16" y="40" width="68" height="20" rx="3" fill="#fff"/>`,
  bikepath: must(bike('#fff')),
  light: warn(`<rect x="39" y="33" width="22" height="48" rx="7" fill="#1B1D24"/><circle cx="50" cy="42" r="6" fill="#F2343B"/><circle cx="50" cy="57" r="6" fill="#FFC21F"/><circle cx="50" cy="72" r="6" fill="#22B24C"/>`),
  speed50: ban(label('50', 65, 42, '#1B1D24')),
  walk: must(man('#fff', 50, 51, 1.02)),
  animals: warn(line('M39 63H56', INK, 11) + line('M57 60L64 49', INK, 6.5) + line('M64 48L70 50', INK, 5.5) + line('M34 60L30 64M38 66L34 80M43 67V81M55 67V81M58 64L64 77', INK, 3.4) + line('M64 46L57 36M60.5 41L63 35M65 46L70 37M67.5 41.5L73 40', INK, 2.3)),
  round: must([0, 120, 240].map(a => `<g transform="rotate(${a} 50 50)">${line('M29.5 38A24 24 0 0 1 62 29', '#fff', 7.5, 'stroke-linecap="butt"')}${fill('M60 18L77 36L56 40Z', '#fff')}</g>`).join('')),
  works: warn(`${man('#1B1D24', 44, 62, 0.66)}${line('M50 52L62 78', '#1B1D24', 4)}${fill('M56 82Q66 62 78 82Z', '#1B1D24')}`),
  nobike: ban(bike('#1B1D24')),
  yield: fill('M50 93L4 12H96Z', '#fff', `stroke="${RED}" stroke-width="10" stroke-linejoin="round"`),
  slippery: warn(`${fill('M34 54L39 42H61L66 54V64H34Z', '#1B1D24')}${fill('M41 45H59L61 52H39Z', '#fff')}<rect x="36" y="62" width="7" height="7" fill="#1B1D24"/><rect x="57" y="62" width="7" height="7" fill="#1B1D24"/>${line('M40 71C34 75 46 77 38 82M60 71C54 75 66 77 58 82', '#1B1D24', 3.5)}`),
  noped: ban(man('#1B1D24', 50, 51, 0.95)),
  train: warn(`<rect x="31" y="55" width="30" height="15" rx="5" fill="${INK}"/><rect x="54" y="43" width="18" height="27" fill="${INK}"/><rect x="51" y="40" width="24" height="4.5" rx="1.5" fill="${INK}"/><rect x="58" y="48" width="9" height="9" fill="#fff"/>${fill('M35 56L33 45H43L41 56Z', INK)}${fill('M24 76L33 65V76Z', INK)}${[37, 49, 64].map((x, i) => `<circle cx="${x}" cy="${i === 2 ? 73 : 74.5}" r="${i === 2 ? 6.5 : 5}" fill="${INK}" stroke="#fff" stroke-width="1.6"/>`).join('')}<circle cx="41" cy="38" r="3.6" fill="${INK}"/><circle cx="47" cy="34" r="2.6" fill="${INK}"/>`),
  right: must(line('M20 50H70', '#fff', 12, 'stroke-linecap="butt"') + fill('M62 28L86 50L62 72Z', '#fff')),
  fuel: panel(`<rect x="29" y="27" width="28" height="46" rx="4" fill="#1B1D24"/><rect x="34" y="33" width="18" height="13" fill="#fff"/><rect x="25" y="70" width="36" height="6" fill="#1B1D24"/>${line('M57 50H63V65Q67 71 71 65V41L64 34', '#1B1D24', 4)}`),
};

addPics('logo', LOGOS);
addPics('sign', SIGNS);
