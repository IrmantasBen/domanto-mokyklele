// Piešiniai: šeimos portretai (arba nuotraukos), gilė Giliukas, figūros.
import { mediaGet } from './store.js';

const photos = {};
export async function loadPhotos() {
  for (const id of ['tetis', 'mama', 'domantas', 'azuolas']) {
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
};

export function avatarSVG(id) {
  const p = PEOPLE[id];
  const [cx, cy, rx, ry] = p.head;
  const ey = cy + 2, ex = 18;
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
      <ellipse cx="${cx - ex}" cy="${ey}" rx="6.5" ry="8" fill="#2B2B33"/><ellipse cx="${cx + ex}" cy="${ey}" rx="6.5" ry="8" fill="#2B2B33"/>
      <circle cx="${cx - ex + 2}" cy="${ey - 3}" r="2.3" fill="#fff"/><circle cx="${cx + ex + 2}" cy="${ey - 3}" r="2.3" fill="#fff"/>
      <circle cx="${cx - 30}" cy="${cy + 20}" r="8" fill="#FF8A8A" opacity=".4"/><circle cx="${cx + 30}" cy="${cy + 20}" r="8" fill="#FF8A8A" opacity=".4"/>
      <path d="M${cx - 2} ${cy + 8} q-4 9 3 10" stroke="${SKIN2}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M${cx - 16} ${cy + 24} Q${cx} ${cy + 40} ${cx + 16} ${cy + 24}" stroke="#8A3B2E" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      ${p.extra}
    </g></svg>`;
}

// Šeimos nario portretas: nuotrauka (jei įkelta) arba piešinys
export function avatar(id, cls = '') {
  const d = document.createElement('div');
  d.className = 'avatar ' + cls;
  if (photos[id]) {
    const img = new Image(); img.src = photos[id]; img.alt = ''; img.draggable = false;
    d.appendChild(img);
  } else d.innerHTML = avatarSVG(id);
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

// Paveikslėlis: emoji, '@asmuo' arba 'acorn'
export function pic(p, cls = '') {
  if (p && p.startsWith('@')) return avatar(p.slice(1), 'pic ' + cls);
  const d = document.createElement('div');
  d.className = 'pic ' + cls;
  if (p === 'acorn') d.innerHTML = ACORN; else { d.textContent = p; d.classList.add('emoji'); }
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
};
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
