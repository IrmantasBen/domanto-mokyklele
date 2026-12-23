// Piešinėliai, kurių nėra tarp emoji (arba kuriuos įrenginiai rodo skirtingai, pvz., vėliavos).
// Naudojimas: 'tower', 'stork'…, 'flag:LT', 'color:#22B24C', 'num:7'.

const svg = body => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

const FLAGS = {   // juostos: [spalva, aukščio dalis]
  LT: [['#FDB913', 1], ['#006A44', 1], ['#C1272D', 1]],
  LV: [['#9E3039', 2], ['#FFFFFF', 1], ['#9E3039', 2]],
  PL: [['#FFFFFF', 1], ['#DC143C', 1]],
  EE: [['#0072CE', 1], ['#222222', 1], ['#FFFFFF', 1]],
  DE: [['#222222', 1], ['#DD0000', 1], ['#FFCE00', 1]],
};
const GB = '<rect x="6" y="22" width="88" height="56" fill="#1F3A93"/><path d="M6 22 L94 78 M94 22 L6 78" stroke="#fff" stroke-width="12"/><path d="M6 22 L94 78 M94 22 L6 78" stroke="#D9232E" stroke-width="4.4"/><path d="M50 22 V78 M6 50 H94" stroke="#fff" stroke-width="19"/><path d="M50 22 V78 M6 50 H94" stroke="#D9232E" stroke-width="11"/>';
function flag(code) {
  if (code === 'GB') return svg(`<clipPath id="gb"><rect x="6" y="22" width="88" height="56" rx="3"/></clipPath><g clip-path="url(#gb)">${GB}</g><rect x="6" y="22" width="88" height="56" rx="3" fill="none" stroke="#5B6478" stroke-width="3"/>`);
  const st = FLAGS[code], sum = st.reduce((a, s) => a + s[1], 0);
  let y = 22, out = '';
  for (const [c, h] of st) { const hh = 56 * h / sum; out += `<rect x="6" y="${y.toFixed(2)}" width="88" height="${(hh + 0.3).toFixed(2)}" fill="${c}"/>`; y += hh; }
  return svg(out + '<rect x="6" y="22" width="88" height="56" rx="3" fill="none" stroke="#5B6478" stroke-width="3"/>');
}

const NUM_COLORS = ['#3D8BFF', '#22B573', '#FF8A3D', '#9B6BFF', '#FF5C8A'];
function num(n) {
  const size = [0, 66, 56, 42][n.length] || 34;
  const c = NUM_COLORS[[...n].reduce((a, d) => a + Number(d), 0) % NUM_COLORS.length];
  return svg(`<rect x="5" y="5" width="90" height="90" rx="22" fill="${c}"/><text x="50" y="${50 + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="900" fill="#fff" font-family="system-ui, Roboto, sans-serif">${n}</text>`);
}

const PICS = {
  // Vairas, šukos ir veidrodis (mįslėms ir mašinų viktorinai)
  steering: `<circle cx="50" cy="50" r="38" fill="none" stroke="#3A4256" stroke-width="11"/><path d="M14 48 H86 M50 52 V86" stroke="#3A4256" stroke-width="11"/><circle cx="50" cy="50" r="13" fill="#8E9AB0" stroke="#3A4256" stroke-width="4"/>`,
  comb: `<g transform="rotate(-20 50 50)"><path d="M8 30 Q8 22 16 22 H84 Q92 22 92 30 V42 H8Z" fill="#9B6BFF"/><path d="${Array.from({ length: 11 }, (_, i) => `M${11 + i * 7.4} 40 h4 V76 q-2 5 -4 0z`).join(' ')}" fill="#9B6BFF"/><path d="M14 30 H86" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></g>`,
  mirror: `<rect x="45" y="70" width="10" height="26" rx="5" fill="#C98A2B"/><ellipse cx="50" cy="40" rx="34" ry="37" fill="#E5A93B"/><ellipse cx="50" cy="40" rx="27" ry="30" fill="#BFE8FF"/><path d="M34 46 L56 18 M42 56 L68 24" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
  // Gedimino pilies bokštas ant kalno
  tower: `<path d="M0 100 Q18 74 50 74 Q82 74 100 100Z" fill="#4CB463"/>
    <path d="M51 22 V4" stroke="#6B5A4A" stroke-width="2.5"/><path d="M52 4 h20 v4.4 h-20z" fill="#FDB913"/><path d="M52 8.4 h20 v4.4 h-20z" fill="#006A44"/><path d="M52 12.8 h20 v4.4 h-20z" fill="#C1272D"/>
    <path d="M30 80 L33 28 H69 L72 80Z" fill="#C4683F"/><path d="M58 28 H69 L72 80 H60Z" fill="#A95430"/>
    <path d="M31 30 V21 h7 v5 h6 v-5 h7 v5 h6 v-5 h7 v5 h0 v-5 h7 V30Z" fill="#B65C36"/>
    <path d="M32 46 H70 M31 63 H71" stroke="#8C4426" stroke-width="2.4"/>
    <g fill="#5A2C18"><path d="M46 43 v-7 q5-5 10 0 v7z"/><path d="M38 60 v-6 q3-4 6 0 v6z"/><path d="M57 60 v-6 q3-4 6 0 v6z"/><path d="M45 80 v-10 q6-6 12 0 v10z"/></g>`,
  // Televizijos bokštas
  tvtower: `<path d="M0 100 Q30 88 100 96 V100Z" fill="#4CB463"/>
    <path d="M38 96 Q46 70 46.5 44 h7 Q54 70 62 96Z" fill="#D5DAE3"/><path d="M51 44 h2.5 Q54 70 62 96 H54 Q52 70 51 44Z" fill="#B4BCCB"/>
    <path d="M32 40 h36 l-8 9 h-20z" fill="#8E9AB0"/><rect x="33" y="34" width="34" height="7" rx="2" fill="#4A5B7C"/><path d="M38 34 q12-7 24 0z" fill="#8E9AB0"/>
    <path d="M37 37.5 H63" stroke="#FFE27A" stroke-width="2.4" stroke-dasharray="3 2.4"/>
    <path d="M48 31 h4 l-1-28 h-2z" fill="#F2343B"/><path d="M48.4 24 h3.2 M48.6 15 h2.8" stroke="#fff" stroke-width="3.4"/>`,
  // Gandras lizde
  stork: `<path d="M46 100 V82 h8 V100Z" fill="#8B6A48"/>
    <path d="M22 78 Q50 70 78 78 Q74 91 50 91 Q26 91 22 78Z" fill="#9A7443"/><path d="M20 80 L40 88 M30 77 L58 90 M46 76 L72 88 M80 80 L60 89 M66 76 L36 89" stroke="#6E4F2B" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M48 58 V77 M56 58 V77" stroke="#E8442E" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M33 26 Q41 35 38 47 Q48 38 64 44 Q82 50 88 62 Q68 68 52 64 Q34 60 32 44 Q31 34 27 30Z" fill="#fff" stroke="#A9B2C2" stroke-width="2"/>
    <path d="M58 50 Q78 50 90 64 Q74 69 60 63Z" fill="#2B2B33"/>
    <circle cx="32" cy="25" r="8" fill="#fff" stroke="#A9B2C2" stroke-width="2"/><circle cx="31" cy="24" r="2" fill="#2B2B33"/>
    <path d="M25 24 L4 34 L26 30Z" fill="#E8442E"/>`,
  // Šaltibarščiai
  soup: `<ellipse cx="50" cy="90" rx="34" ry="5" fill="#000" opacity=".12"/>
    <path d="M8 46 Q10 86 50 88 Q90 86 92 46Z" fill="#fff" stroke="#B9C2D3" stroke-width="3"/><path d="M14 62 Q50 76 86 62" stroke="#3D8BFF" stroke-width="3.5" fill="none"/>
    <ellipse cx="50" cy="46" rx="42" ry="17" fill="#fff" stroke="#B9C2D3" stroke-width="3"/><ellipse cx="50" cy="47" rx="36" ry="13" fill="#FF6FB1"/>
    <ellipse cx="38" cy="45" rx="11" ry="7" fill="#fff"/><ellipse cx="38" cy="45" rx="5.5" ry="4" fill="#FFC531"/>
    <g stroke="#2E9E48" stroke-width="2.4" stroke-linecap="round"><path d="M58 41 l6 3 M61 39 l1 6 M68 48 l6 1 M71 46 l0 5 M54 53 l5 2 M57 51 l0 5"/></g>
    <g fill="#C2247A"><rect x="64" y="52" width="6" height="3.4" rx="1"/><rect x="50" y="39" width="6" height="3.4" rx="1"/></g>`,
  // Gintaras
  amber: `<ellipse cx="52" cy="86" rx="34" ry="5" fill="#000" opacity=".12"/>
    <path d="M20 52 Q18 26 44 20 Q70 12 82 34 Q94 58 76 76 Q56 90 34 80 Q20 70 20 52Z" fill="#F29A1F" stroke="#B7650C" stroke-width="3"/>
    <path d="M30 54 Q30 32 50 28 Q68 25 74 40 Q80 58 66 68 Q48 76 36 68 Q30 62 30 54Z" fill="#FFC04A" opacity=".85"/>
    <path d="M32 42 Q36 30 48 28" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
    <g stroke="#6B3A08" stroke-width="1.8" stroke-linecap="round" fill="#6B3A08"><ellipse cx="56" cy="54" rx="4" ry="6"/><circle cx="56" cy="45" r="3"/><path d="M52 51 l-7-4 M52 55 l-7 1 M53 59 l-6 5 M60 51 l7-4 M60 55 l7 1 M59 59 l6 5" fill="none"/></g>`,
  // Oro balionas
  airballoon: `<path d="M50 4 C76 4 86 24 82 42 C79 56 66 66 60 74 H40 C34 66 21 56 18 42 C14 24 24 4 50 4Z" fill="#F2343B"/>
    <path d="M50 4 C62 4 68 24 66 42 C64 56 58 66 55 74 H45 C42 66 36 56 34 42 C32 24 38 4 50 4Z" fill="#FFD21F"/><path d="M50 4 C54 4 55 24 55 42 C55 56 52 66 51 74 H49 C48 66 45 56 45 42 C45 24 46 4 50 4Z" fill="#3D8BFF"/>
    <path d="M41 74 L43 84 M59 74 L57 84" stroke="#6E4F2B" stroke-width="2.2"/><rect x="40" y="83" width="20" height="13" rx="3" fill="#A56A35"/><path d="M40 88 H60" stroke="#7B4F2C" stroke-width="2"/>`,
  // Dantų šepetėlis su pasta
  toothbrush: `<g transform="rotate(-28 50 50)"><rect x="4" y="50" width="92" height="11" rx="5.5" fill="#3D8BFF"/><rect x="4" y="50" width="34" height="11" rx="5.5" fill="#1F63D6"/>
    <g fill="#fff" stroke="#B9C2D3" stroke-width="1.4"><rect x="64" y="34" width="6" height="17" rx="1.5"/><rect x="71" y="34" width="6" height="17" rx="1.5"/><rect x="78" y="34" width="6" height="17" rx="1.5"/><rect x="85" y="34" width="6" height="17" rx="1.5"/></g>
    <path d="M62 34 q2-9 9-6 q4-7 10-1 q8-4 11 7z" fill="#7FE0D2"/><path d="M68 30 q8-2 18 1" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`,
  // Atšvaitas
  reflector: `<path d="M50 4 V24" stroke="#5B6478" stroke-width="3"/><circle cx="50" cy="24" r="5" fill="none" stroke="#5B6478" stroke-width="3"/>
    <path d="M50 28 L59 47 L80 50 L65 65 L69 87 L50 76 L31 87 L35 65 L20 50 L41 47Z" fill="#D8F23A" stroke="#93A80F" stroke-width="3" stroke-linejoin="round"/>
    <path d="M50 40 V70 M36 55 L64 66 M64 55 L36 66" stroke="#fff" stroke-width="2.6" opacity=".9"/>
    <g stroke="#FFC531" stroke-width="3.4" stroke-linecap="round"><path d="M10 36 L19 41 M90 36 L81 41 M8 66 L18 65 M92 66 L82 65 M16 92 L23 85 M84 92 L77 85"/></g>`,
  mars: `<circle cx="50" cy="50" r="42" fill="#D9502E"/><path d="M50 8 A42 42 0 0 1 50 92 A56 56 0 0 0 50 8Z" fill="#B23A1D" opacity=".55"/>
    <g fill="#B23A1D"><circle cx="34" cy="36" r="8"/><circle cx="56" cy="60" r="10"/><circle cx="30" cy="64" r="5"/><circle cx="60" cy="28" r="5"/></g><path d="M36 11 Q50 18 64 11 Q50 5 36 11Z" fill="#fff" opacity=".9"/>`,
  mercury: `<circle cx="50" cy="50" r="34" fill="#A9ADB8"/><path d="M50 16 A34 34 0 0 1 50 84 A46 46 0 0 0 50 16Z" fill="#7F8492" opacity=".6"/>
    <g fill="#858A98"><circle cx="38" cy="38" r="7"/><circle cx="54" cy="58" r="8"/><circle cx="34" cy="60" r="4.5"/><circle cx="56" cy="34" r="4"/><circle cx="44" cy="74" r="3.5"/></g>`,
  egg: `<path d="M50 6 C72 6 86 42 86 62 C86 84 70 96 50 96 C30 96 14 84 14 62 C14 42 28 6 50 6Z" fill="#5CC46A" stroke="#2F8E45" stroke-width="3"/><path d="M34 24 Q24 40 22 56" stroke="#B9F0BE" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/><g fill="#2F8E45" opacity=".75"><circle cx="58" cy="30" r="6"/><circle cx="68" cy="54" r="8"/><circle cx="42" cy="54" r="6"/><circle cx="52" cy="78" r="8"/><circle cx="30" cy="74" r="4.5"/><circle cx="74" cy="76" r="4.5"/></g>`,
  bluecar: `<path d="M4 70 V56 Q4 48 14 46 L24 44 L36 27 Q38 24 43 24 H68 Q73 24 76 28 L86 45 Q96 47 96 56 V70Z" fill="#2F6BFF"/><path d="M31 44 L41 30 H54 V44Z M58 30 H67 Q70 30 72 33 L79 44 H58Z" fill="#CFEAFF"/><path d="M4 58 H96" stroke="#1C49C4" stroke-width="3"/><rect x="88" y="50" width="8" height="7" rx="2" fill="#FFE27A"/><rect x="4" y="50" width="6" height="7" rx="2" fill="#FF6B6B"/><circle cx="25" cy="71" r="12" fill="#2E3850"/><circle cx="25" cy="71" r="5" fill="#C9CEDA"/><circle cx="75" cy="71" r="12" fill="#2E3850"/><circle cx="75" cy="71" r="5" fill="#C9CEDA"/>`,
  gull: `<path d="M44 78 V92 M56 78 V92 M38 93 H50 M50 93 H62" stroke="#FF9F2E" stroke-width="4" stroke-linecap="round"/><path d="M96 56 L70 50 L68 66Z" fill="#3A4256"/><path d="M28 30 Q28 12 44 12 Q58 12 60 28 Q62 42 80 52 Q84 78 54 80 Q28 80 28 52Z" fill="#fff" stroke="#C9CEDA" stroke-width="2.4"/><path d="M42 48 Q62 40 92 58 Q74 74 54 70 Q42 66 42 48Z" fill="#A9B4C8"/><circle cx="40" cy="28" r="4" fill="#2B2B33"/><path d="M29 28 L8 33 Q8 39 16 38 L30 37Z" fill="#FFB52E"/>`,
  chest: `<path d="M8 46 Q8 14 34 14 H66 Q92 14 92 46Z" fill="#B9762F"/><path d="M8 44 H92 V84 Q92 90 86 90 H14 Q8 90 8 84Z" fill="#A5642A"/><path d="M20 16 V90 M80 16 V90" stroke="#FFC531" stroke-width="7"/><path d="M8 46 H92" stroke="#FFC531" stroke-width="6"/><rect x="40" y="38" width="20" height="22" rx="4" fill="#FFD95E" stroke="#C98A1A" stroke-width="2"/><circle cx="50" cy="47" r="3.4" fill="#7A4B00"/><path d="M50 48 v7" stroke="#7A4B00" stroke-width="3"/>`,
  rowboat: `<path d="M4 54 H96 Q90 82 70 84 H30 Q10 82 4 54Z" fill="#C4683F"/><path d="M4 54 H96 L94 62 H6Z" fill="#E08A57"/><path d="M16 72 H84" stroke="#9C4B28" stroke-width="2.4"/><path d="M62 40 L84 92" stroke="#8B5A2B" stroke-width="4" stroke-linecap="round"/><path d="M82 84 L92 100 L82 100Z" fill="#8B5A2B"/>`,
  jupiter: `<circle cx="50" cy="50" r="46" fill="#E9C79B"/>
    <g fill="#C48A57"><path d="M8.6 30 H91.4 A46 46 0 0 1 94.6 38 H5.4 A46 46 0 0 1 8.6 30Z"/><path d="M4 50 H96 A46 46 0 0 1 94.8 60 H5.2 A46 46 0 0 1 4 50Z"/><path d="M13.2 77 H86.8 A46 46 0 0 1 80 84.9 H20 A46 46 0 0 1 13.2 77Z"/></g>
    <path d="M19 16 H81 A46 46 0 0 1 86 21 H14 A46 46 0 0 1 19 16Z" fill="#F6E3C6"/><ellipse cx="66" cy="64" rx="13" ry="8" fill="#C6432B" stroke="#F6E3C6" stroke-width="2"/>`,
};

export const PIC_NAMES = Object.keys(PICS);

// Kitų modulių piešiniai, pvz., 'logo:audi' ar 'sign:stop' (js/car-art.js)
const PROVIDERS = {};
export function addPics(prefix, map) { PROVIDERS[prefix] = { ...PROVIDERS[prefix], ...map }; }

// Grąžina SVG tekstą arba null, jei tai paprastas emoji
export function specialPic(p) {
  if (!p) return null;
  const [pre, name] = p.split(':');
  if (name && PROVIDERS[pre]?.[name]) return svg(PROVIDERS[pre][name]);
  if (PICS[p]) return svg(PICS[p]);
  if (p.startsWith('flag:')) return flag(p.slice(5));
  if (p.startsWith('num:')) return num(p.slice(4));
  if (p.startsWith('color:')) {
    const c = p.slice(6);
    return svg(`<path d="M50 6 C74 4 96 22 93 48 C91 74 76 95 50 93 C24 95 7 76 7 50 C6 24 26 6 50 6Z" fill="${c}" stroke="rgba(0,0,0,.16)" stroke-width="4"/><path d="M24 40 Q28 24 44 20" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>`);
  }
  return null;
}
