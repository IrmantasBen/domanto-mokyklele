// Piešiniai: šeimos portretai (arba nuotraukos), gilė Giliukas, figūros.
import { mediaGet } from './store.js';
import { FAMILY_IDS } from './data.js';
import { specialPic } from './pics.js';

const photos = {};
export async function loadPhotos() {
  for (const id of FAMILY_IDS) {
    try { const p = await mediaGet('photo:' + id); if (p) photos[id] = p; else delete photos[id]; } catch {}
  }
}
export function setPhoto(id, dataUrl) { if (dataUrl) photos[id] = dataUrl; else delete photos[id]; }

const SKIN = '#F6CDA8', SKIN2 = '#EDB98F';
const PEOPLE = {
  tetis: {
    bg: '#CFE6FF', shirt: '#3D7BE0', head: [100, 96, 45, 50],
    hairBack: '',
    hair: '<path d="M54 92 Q50 40 100 40 Q152 40 146 92 Q142 68 122 62 Q104 72 80 62 Q60 70 54 92Z" fill="#5B3A22"/>',
    extra: '<path d="M70 132 Q100 150 130 132 Q126 146 100 150 Q74 146 70 132Z" fill="#5B3A22" opacity=".35"/>',
  },
  mama: {
    bg: '#FFE0EC', shirt: '#FF5F9E', head: [100, 98, 44, 49],
    hairBack: '<path d="M44 104 Q38 36 100 36 Q162 36 156 104 L162 172 Q130 160 100 162 Q70 160 38 172Z" fill="#7A4A26"/>',
    hair: '<path d="M55 92 Q58 44 104 44 Q146 46 146 90 Q130 64 102 62 Q84 76 55 92Z" fill="#7A4A26"/>',
    extra: '<circle cx="56" cy="114" r="4" fill="#FFD21F"/><circle cx="144" cy="114" r="4" fill="#FFD21F"/>',
  },
  domantas: {
    bg: '#DDF7E6', shirt: '#22B24C', head: [100, 102, 50, 50],
    hairBack: '',
    hair: '<path d="M50 98 Q44 46 100 44 Q156 46 150 98 Q146 78 134 72 L128 84 L118 68 L108 82 L98 66 L88 82 L78 68 L70 84 Q58 80 50 98Z" fill="#C8923F"/>',
    extra: '<path d="M100 166 l5 10 11 1-8 7 3 11-11-6-11 6 3-11-8-7 11-1z" fill="#FFD21F"/>',
  },
  azuolas: {
    bg: '#FFF0D6', shirt: '#FF8A1F', head: [100, 104, 49, 49],
    hairBack: '',
    hair: '<g fill="#8B5A2B"><circle cx="62" cy="76" r="15"/><circle cx="80" cy="60" r="16"/><circle cx="100" cy="54" r="17"/><circle cx="120" cy="60" r="16"/><circle cx="138" cy="76" r="15"/><circle cx="70" cy="66" r="12"/><circle cx="130" cy="66" r="12"/></g>',
    extra: '<path d="M100 164 q-10 6-8 16 q-6 2-4 8 q8 0 12-6 q4 6 12 6 q2-6-4-8 q2-10-8-16z" fill="#2E9E48"/>',
  },
  senelis: {
    bg: '#E3E8F4', shirt: '#7A5C3E', head: [100, 98, 46, 50],
    hairBack: '<g fill="#D9DDE4"><circle cx="54" cy="92" r="15"/><circle cx="146" cy="92" r="15"/><circle cx="52" cy="108" r="10"/><circle cx="148" cy="108" r="10"/></g>',
    hair: '<path d="M60 74 Q70 50 100 49 Q130 50 140 74 Q122 58 100 58 Q78 58 60 74Z" fill="#D9DDE4"/><g fill="#C3C8D2"><rect x="70" y="82" width="24" height="6" rx="3"/><rect x="106" y="82" width="24" height="6" rx="3"/></g>',
    extra: '<g fill="none" stroke="#4A5268" stroke-width="3.5"><circle cx="82" cy="101" r="15"/><circle cx="118" cy="101" r="15"/><path d="M97 100 q3-3 6 0"/></g><path d="M100 118 Q84 112 74 124 Q88 130 100 122 Q112 130 126 124 Q116 112 100 118Z" fill="#D9DDE4"/>',
  },
  mociute: {
    bg: '#EADDF7', shirt: '#8E6BD1', head: [100, 102, 45, 48],
    hairBack: '<circle cx="100" cy="36" r="21" fill="#CFC8D6"/><path d="M48 108 Q40 46 100 44 Q160 46 152 108 Q146 128 138 128 L62 128 Q54 128 48 108Z" fill="#DDD7E3"/>',
    hair: '<path d="M54 96 Q56 52 100 52 Q144 52 146 96 Q134 68 100 68 Q66 68 54 96Z" fill="#DDD7E3"/>',
    extra: '<g fill="none" stroke="#C2447E" stroke-width="3.5"><circle cx="82" cy="104" r="15"/><circle cx="118" cy="104" r="15"/><path d="M97 103 q3-3 6 0"/></g><g fill="#fff"><circle cx="78" cy="160" r="5"/><circle cx="89" cy="165" r="5"/><circle cx="100" cy="167" r="5"/><circle cx="111" cy="165" r="5"/><circle cx="122" cy="160" r="5"/></g>',
  },
  mikas: {
    bg: '#D8F3F6', shirt: '#F2343B', head: [100, 103, 49, 49],
    hairBack: '',
    hair: '<path d="M50 100 Q42 44 100 44 Q158 44 150 100 Q148 82 140 74 Q104 84 72 70 Q56 80 50 100Z" fill="#2F2A2A"/>',
    extra: '<g transform="translate(78 164)"><path d="M2 14 h40 v-7 l-8-1 l-5-7 h-15 l-5 7 l-7 2z" fill="#FFD21F"/><circle cx="12" cy="15" r="4.5" fill="#333344"/><circle cx="33" cy="15" r="4.5" fill="#333344"/></g>',
  },
  benas: {
    bg: '#FFF3C4', shirt: '#2F6BFF', head: [100, 103, 49, 49],
    hairBack: '',
    hair: '<path d="M50 98 Q42 60 66 50 Q74 34 98 42 Q122 32 134 50 Q160 60 150 98 Q144 76 126 74 Q112 78 100 70 Q86 80 72 74 Q56 80 50 98Z" fill="#D9622B"/>',
    extra: '<g fill="#D98A5B"><circle cx="66" cy="117" r="2"/><circle cx="73" cy="121" r="2"/><circle cx="67" cy="125" r="2"/><circle cx="134" cy="117" r="2"/><circle cx="127" cy="121" r="2"/><circle cx="133" cy="125" r="2"/></g><g stroke="#fff" stroke-width="6"><path d="M46 172 Q100 160 154 172"/><path d="M38 188 Q100 176 162 188"/></g>',
  },
  vytis: {
    bg: '#E9E2FF', shirt: '#14A0AE', head: [100, 103, 49, 49],
    hairBack: '<path d="M46 116 Q40 60 100 56 Q160 60 154 116 Q152 126 146 122 L54 122 Q48 126 46 116Z" fill="#6B4A2B"/>',
    hair: '<path d="M52 92 Q58 78 74 80 Q88 90 100 80 Q114 92 128 80 Q144 78 148 92 Q140 70 100 68 Q60 70 52 92Z" fill="#6B4A2B"/><path d="M50 78 Q50 34 100 32 Q150 34 150 78 Q100 60 50 78Z" fill="#8E44D9"/><path d="M44 80 Q100 56 156 80 Q152 90 138 84 Q100 70 62 84 Q48 90 44 80Z" fill="#6C2FB3"/><circle cx="100" cy="32" r="5" fill="#6C2FB3"/><path d="M100 44 l3.4 7 7.6 1 -5.6 5.3 1.4 7.6 -6.8-3.7 -6.8 3.7 1.4-7.6 -5.6-5.3 7.6-1z" fill="#FFD21F"/>',
    extra: '<path d="M62 170 Q100 182 138 170 L140 180 Q100 192 60 180Z" fill="#fff" opacity=".9"/>',
  },
};

// Veido išraiška: akys ir burna pagal nuotaiką (joy, sad, angry, scared, surprised, tired); be jos – įprasta šypsena
function faceSVG(cx, cy, mood) {
  const ex = 18, ey = cy + 2, dark = '#2B2B33', lip = '#8A3B2E';
  const eyes = (rx, ry) => [-ex, ex].map(d => `<ellipse cx="${cx + d}" cy="${ey}" rx="${rx}" ry="${ry}" fill="${dark}"/><circle cx="${cx + d + 2}" cy="${ey - 3}" r="2.3" fill="#fff"/>`).join('');
  const brows = (out, inn) => `<path d="M${cx - 29} ${ey + out} L${cx - 9} ${ey + inn} M${cx + 29} ${ey + out} L${cx + 9} ${ey + inn}" stroke="#4A2F1C" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const line = d => `<path d="${d}" stroke="${lip}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  const open = (rx, ry, y = 30) => `<ellipse cx="${cx}" cy="${cy + y}" rx="${rx}" ry="${ry}" fill="${lip}"/>`;
  switch (mood) {
    case 'joy': return eyes(6.5, 8) + `<path d="M${cx - 19} ${cy + 21} Q${cx} ${cy + 25} ${cx + 19} ${cy + 21} Q${cx + 14} ${cy + 42} ${cx} ${cy + 42} Q${cx - 14} ${cy + 42} ${cx - 19} ${cy + 21}Z" fill="${lip}"/><path d="M${cx - 15} ${cy + 24} Q${cx} ${cy + 28} ${cx + 15} ${cy + 24} L${cx + 13} ${cy + 29} H${cx - 13}Z" fill="#fff"/>`;
    case 'sad': return eyes(6.5, 8) + brows(-11, -17) + line(`M${cx - 14} ${cy + 35} Q${cx} ${cy + 22} ${cx + 14} ${cy + 35}`)
      + `<g fill="#4FB3FF"><path d="M${cx - ex - 3} ${ey + 11} q-6 11 0 14 q7 1 5-6z"/><path d="M${cx + ex + 3} ${ey + 11} q6 11 0 14 q-7 1 -5-6z"/></g>`;
    case 'angry': return eyes(6.5, 7) + brows(-19, -9) + line(`M${cx - 13} ${cy + 33} Q${cx} ${cy + 25} ${cx + 13} ${cy + 33}`);
    case 'scared': return eyes(7.5, 10) + brows(-12, -20) + open(12, 7);
    case 'surprised': return eyes(7.5, 10) + brows(-19, -20) + open(8, 11);
    case 'tired': return `<path d="M${cx - ex - 8} ${ey} q8 7 16 0 M${cx + ex - 8} ${ey} q8 7 16 0" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/>` + open(9, 10);
    default: return eyes(6.5, 8) + line(`M${cx - 16} ${cy + 24} Q${cx} ${cy + 40} ${cx + 16} ${cy + 24}`);
  }
}

export function avatarSVG(id, mood = '') {
  const p = PEOPLE[id];
  const [cx, cy, rx, ry] = p.head;

  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><clipPath id="cl-${id}"><circle cx="100" cy="100" r="100"/></clipPath></defs>
    <g clip-path="url(#cl-${id})">
      <rect width="200" height="200" fill="${p.bg}"/>
      ${p.hairBack}
      <path d="M26 210 Q28 152 100 148 Q172 152 174 210Z" fill="${p.shirt}"/>
      <rect x="88" y="${cy + ry - 22}" width="24" height="28" rx="8" fill="${SKIN2}"/>
      <circle cx="${cx - rx}" cy="${cy + 4}" r="9" fill="${SKIN2}"/><circle cx="${cx + rx}" cy="${cy + 4}" r="9" fill="${SKIN2}"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${SKIN}"/>
      ${p.hair}

      <circle cx="${cx - 30}" cy="${cy + 20}" r="8" fill="#FF8A8A" opacity=".4"/><circle cx="${cx + 30}" cy="${cy + 20}" r="8" fill="#FF8A8A" opacity=".4"/>
      <path d="M${cx - 2} ${cy + 8} q-4 9 3 10" stroke="${SKIN2}" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${faceSVG(cx, cy, mood)}
      ${p.extra}
    </g></svg>`;
}

// Portretas kito SVG viduje („Rask skirtumus“): nuotrauka arba piešinys apskritime
export function portraitSVG(id, x, y, s) {
  const cx = x + s / 2, cy = y + s / 2, ring = `<circle cx="${cx}" cy="${cy}" r="${s / 2 + 1.6}" fill="#fff"/>`;
  if (!photos[id]) return ring + avatarSVG(id).replace('<svg ', `<svg x="${x}" y="${y}" width="${s}" height="${s}" `);
  const clip = `ph-${id}-${Math.round(x)}-${Math.round(y)}`;
  return `${ring}<clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${s / 2}"/></clipPath><image href="${photos[id]}" x="${x}" y="${y}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clip})"/>`;
}

// Šeimos nario portretas: nuotrauka (jei įkelta) arba piešinys
export function avatar(id, cls = '', mood = '') {
  const d = document.createElement('div');
  d.className = 'avatar ' + cls + (mood && photos[id] ? ' ph-mood' : '');
  if (mood) d.dataset.mood = mood;
  if (photos[id]) {
    const img = new Image(); img.src = photos[id]; img.alt = ''; img.draggable = false;
    d.appendChild(img);
  } else d.innerHTML = avatarSVG(id, mood);
  return d;
}

export const ACORN = `<svg viewBox="0 0 120 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M22 60 Q20 126 60 136 Q100 126 98 60Z" fill="#C98D4E"/>
  <path d="M30 66 Q30 118 60 128" stroke="#E0AE73" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>
  <path d="M12 64 Q12 26 60 22 Q108 26 108 64 Q60 76 12 64Z" fill="#7B4F2C"/>
  <path d="M22 50 L40 36 M34 60 L60 32 M52 66 L80 34 M72 64 L96 40 M28 40 L52 62 M46 32 L76 64 M70 30 L98 58" stroke="#5E3A1E" stroke-width="3" opacity=".55"/>
  <path d="M60 24 Q58 10 68 4" stroke="#5E3A1E" stroke-width="7" fill="none" stroke-linecap="round"/>
</svg>`;

// Giliukas – žaidimo vedlys (gilė su veidu). Klasė .talking atidaro burną.
export const MASCOT = `<svg class="mascot-svg" viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <ellipse cx="60" cy="146" rx="34" ry="4" fill="#000" opacity=".12"/>
  <path d="M20 62 Q18 132 60 142 Q102 132 100 62Z" fill="#D69A58"/>
  <path d="M28 70 Q28 120 56 132" stroke="#EDBE84" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>
  <path d="M10 66 Q10 24 60 20 Q110 24 110 66 Q60 80 10 66Z" fill="#7B4F2C"/>
  <path d="M20 52 L40 36 M32 62 L60 30 M52 68 L82 32 M74 66 L100 40 M26 40 L50 64 M44 30 L76 66 M70 28 L100 58" stroke="#5E3A1E" stroke-width="3" opacity=".55"/>
  <path d="M60 22 Q58 8 70 2" stroke="#5E3A1E" stroke-width="7" fill="none" stroke-linecap="round"/>
  <ellipse cx="45" cy="94" rx="9" ry="11" fill="#fff"/><ellipse cx="75" cy="94" rx="9" ry="11" fill="#fff"/>
  <circle class="pupil" cx="47" cy="96" r="5.5" fill="#2B2B33"/><circle class="pupil" cx="77" cy="96" r="5.5" fill="#2B2B33"/>
  <circle cx="49" cy="93" r="1.8" fill="#fff"/><circle cx="79" cy="93" r="1.8" fill="#fff"/>
  <circle cx="34" cy="110" r="6" fill="#FF7B7B" opacity=".45"/><circle cx="86" cy="110" r="6" fill="#FF7B7B" opacity=".45"/>
  <path class="mouth-closed" d="M50 112 Q60 122 70 112" stroke="#6B2E1E" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M49 110 Q60 110 71 110 Q68 126 60 126 Q52 126 49 110Z" fill="#6B2E1E"/>
</svg>`;

export function mascot(cls = '') {
  const d = document.createElement('div');
  d.className = 'mascot ' + cls;
  d.innerHTML = MASCOT;
  return d;
}

// Paveikslėlis: emoji, '@asmuo', 'acorn' arba piešinys iš pics.js ('flag:LT', 'tower', 'num:7'…)
export function pic(p, cls = '') {
  if (p && p.startsWith('@')) return avatar(p.slice(1), 'pic ' + cls);
  const d = document.createElement('div');
  d.className = 'pic ' + cls;
  const drawn = p === 'acorn' ? ACORN : specialPic(p);
  if (drawn) d.innerHTML = drawn; else { d.textContent = p; d.classList.add('emoji'); }
  return d;
}

function starPath(cx, cy, R, r, n = 5) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, rad = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + (cx + rad * Math.cos(a)).toFixed(1) + ' ' + (cy + rad * Math.sin(a)).toFixed(1);
  }
  return d + 'Z';
}
const SHAPE_EL = {
  circle: '<circle cx="50" cy="50" r="42"/>',
  square: '<rect x="11" y="11" width="78" height="78" rx="5"/>',
  triangle: '<path d="M50 8 L93 88 L7 88Z"/>',
  rect: '<rect x="3" y="24" width="94" height="52" rx="5"/>',
  star: `<path d="${starPath(50, 53, 47, 20)}"/>`,
  heart: '<path d="M50 90 C18 68 4 50 4 31 C4 15 17 6 30 6 C40 6 47 12 50 20 C53 12 60 6 70 6 C83 6 96 15 96 31 C96 50 82 68 50 90Z"/>',
  oval: '<ellipse cx="50" cy="50" rx="47" ry="30"/>',
  diamond: '<path d="M50 3 L88 50 L50 97 L12 50Z"/>',
  penta: '<path d="M50 5 L96 38.5 L78 92 L22 92 L4 38.5Z"/>',
  hexa: '<path d="M27 9 L73 9 L97 50 L73 91 L27 91 L3 50Z"/>',
  trap: '<path d="M27 20 L73 20 L97 82 L3 82Z"/>',
  half: '<path d="M4 72 A46 46 0 0 1 96 72Z"/>',
  cross: '<path d="M35 5 H65 V35 H95 V65 H65 V95 H35 V65 H5 V35 H35Z"/>',
};
// Erdviniai kūnai (šviesesnis ir tamsesnis šonas)
export function solidSVG(type, color) {
  const lt = 'fill="#fff" opacity=".35"', dk = 'fill="#000" opacity=".2"', ln = 'fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2.6" stroke-linejoin="round"';
  const body = {
    cube: `<path d="M50 6 L92 28 V74 L50 96 L8 74 V28Z" fill="${color}"/><path d="M50 6 L92 28 L50 50 L8 28Z" ${lt}/><path d="M92 28 V74 L50 96 V50Z" ${dk}/><path d="M50 6 L92 28 V74 L50 96 L8 74 V28Z M8 28 L50 50 L92 28 M50 50 V96" ${ln}/>`,
    ball: `<circle cx="50" cy="50" r="44" fill="${color}"/><path d="M50 94 A44 44 0 0 0 82 20 A52 52 0 0 1 14 76 A44 44 0 0 0 50 94Z" ${dk}/><ellipse cx="34" cy="30" rx="13" ry="9" fill="#fff" opacity=".7" transform="rotate(-35 34 30)"/><circle cx="50" cy="50" r="44" ${ln}/>`,
    cylinder: `<path d="M14 20 V80 A36 14 0 0 0 86 80 V20Z" fill="${color}"/><path d="M62 33 V93.4 A36 14 0 0 0 86 80 V20 A36 14 0 0 1 62 33Z" ${dk}/><ellipse cx="50" cy="20" rx="36" ry="14" fill="${color}"/><ellipse cx="50" cy="20" rx="36" ry="14" ${lt}/><path d="M14 20 V80 A36 14 0 0 0 86 80 V20" ${ln}/><ellipse cx="50" cy="20" rx="36" ry="14" ${ln}/>`,
    cone: `<path d="M50 4 L90 80 A40 14 0 0 1 10 80Z" fill="${color}"/><path d="M50 4 L90 80 A40 14 0 0 1 62 93.4Z" ${dk}/><path d="M50 4 L90 80 A40 14 0 0 1 10 80Z M10 80 A40 14 0 0 1 90 80" ${ln}/>`,
    pyramid: `<path d="M48 6 L94 72 L58 94 L6 78Z" fill="${color}"/><path d="M48 6 L94 72 L58 94Z" ${dk}/><path d="M48 6 L94 72 L58 94 L6 78Z M48 6 L58 94" ${ln}/>`,
  }[type];
  return `<svg viewBox="-4 -2 108 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}
export function shapeSVG(type, color, rot = 0) {
  const stroke = color.toUpperCase() === '#FFFFFF' ? '#B8B8C8' : 'rgba(0,0,0,.18)';
  return `<svg viewBox="-4 -4 108 108" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g fill="${color}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round" transform="rotate(${rot} 50 50)">${SHAPE_EL[type]}</g></svg>`;
}

// Balionas tam tikros spalvos (spalvų žaidimui)
export function balloonSVG(color, label = '') {
  const stroke = color.toUpperCase() === '#FFFFFF' ? '#B8B8C8' : 'rgba(0,0,0,.15)';
  const txt = label === '' ? '' : `<text x="50" y="60" text-anchor="middle" font-size="40" font-weight="900" fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width="1.5" font-family="system-ui, Roboto, sans-serif">${label}</text>`;
  return `<svg viewBox="0 0 100 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M50 108 Q46 128 54 148" stroke="#999" stroke-width="2" fill="none"/>
    <ellipse cx="50" cy="52" rx="42" ry="50" fill="${color}" stroke="${stroke}" stroke-width="3"/>
    <path d="M44 100 L56 100 L50 110Z" fill="${color}" stroke="${stroke}" stroke-width="2"/>
    <ellipse cx="34" cy="32" rx="9" ry="15" fill="#fff" opacity=".45" transform="rotate(20 34 32)"/>
    ${txt}</svg>`;
}
