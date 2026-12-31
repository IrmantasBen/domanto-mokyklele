// Papildomi langai prie skilčių: „Mano kodeksas“ (Geras elgesys) ir „Mano vanduo“ (Sveika mityba).
// Frazės: cod:<tema>:<lygis>, wat:<stiklinė> – tools/phrases-life.json.
import * as audio from './audio.js';
import * as store from './store.js';
import { el, button, animate, confetti, tap } from './ui.js';
import { mascot } from './mascots.js';
import { avatar, pic } from './art.js';
import './life-art.js';

// ---------- elgesio kodeksas: kiekvienas įveiktas lygis atrakina taisyklę ----------
export const CODE = [
  { id: 'mandagumas', title: 'Stebuklingi žodžiai', icon: '🙏', color: '#D9569B', rules: [['💬', 'Sakau „ačiū“ ir „prašau“.'], ['🩹', 'Suklydęs atsiprašau ir pataisau.'], ['👋', 'Pasisveikinu ir atsisveikinu.'], ['🤝', 'Padedu ir palaukiu savo eilės.'], ['✨', 'Stebuklingų žodžių nepamirštu.']] },
  { id: 'saugiai', title: 'Saugiai elkis', icon: '🛡️', color: '#2F7DD1', rules: [['🍬', 'Iš svetimų nieko neimu ir su jais neinu.'], ['🚪', 'Duris atidaro suaugusieji, vaistai – ne saldainiai.'], ['📍', 'Pasiklydęs sustoju ir prašau pagalbos.'], ['✋', 'Mano kūnas – mano. Blogų paslapčių nesaugau.'], ['📣', 'Sakau „ne“, einu šalin ir pasakau suaugusiajam.']] },
  { id: 'kodeksas', title: 'Gražu ar negražu?', icon: '👍', color: '#2E9E5B', rules: [['🍽️', 'Prie stalo elgiuosi gražiai.'], ['🧸', 'Namie tvarkausi ir sakau tiesą.'], ['🎨', 'Darželyje dalijuosi ir klausausi.'], ['🚌', 'Tarp žmonių esu ramus ir mandagus.'], ['💛', 'Esu tikras draugas.']] },
];
const has = (g, l) => store.best('qz_' + g, l) >= 1;
export const codeCount = () => CODE.reduce((a, g) => a + g.rules.filter((_, i) => has(g.id, i + 1)).length, 0);
export const CODE_ALL = 15;
export function showCode(app) {
  if (!app.enter('world theme-manners code', 'code', () => app.go('world:manners'))) return;
  const n = codeCount(), all = n === CODE_ALL, top = el('div', 'world-top'), sheet = el('div', 'cod-sheet' + (all ? ' all' : ''));
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '📜 Mano kodeksas'), el('div', 'pill', `⭐ <b>${n} / ${CODE_ALL}</b>`));
  for (const g of CODE) {
    const col = el('div', 'cod-col'); col.style.setProperty('--c', g.color);
    col.appendChild(el('h3', '', `<span>${g.icon}</span>${g.title}`));
    g.rules.forEach(([icon, text], i) => {
      const l = i + 1, ok = has(g.id, l);
      const b = button('cod-rule' + (ok ? '' : ' locked'), '', () => {
        if (ok) { audio.sfx.pop(); animate(b, 'pop', 400); audio.say(`cod:${g.id}:${l}`); return; }
        if (b.classList.contains('sel')) { audio.sfx.good(); app.levels('qz_' + g.id); return; }
        sheet.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); audio.sfx.tap(); audio.say('cod:lock');
      });
      b.dataset.rule = g.id + ':' + l;
      b.append(el('span', '', ok ? icon : '🔒'), el('b', '', ok ? text : `${l} lygis`), ok ? '' : el('i', '', '▶'));
      col.appendChild(b);
    });
    sheet.appendChild(col);
  }
  app.screen.append(top, sheet);
  if (all) {
    const sign = el('div', 'cod-sign'); sign.append(avatar('domantas'), el('b', '', 'DOMANTAS'), el('span', '', '🖐️'));
    app.screen.appendChild(sign);
    if (!store.getState().codeDone) { store.getState().codeDone = true; store.save(); audio.sfx.tada(); confetti(); }
  }
  audio.say(all ? 'cod:all' : 'cod:title');
}

// ---------- vanduo: 6 stiklinės per dieną augina gėlytę ----------
export const CUPS = 6;
const W = () => {
  const st = store.getState(), day = store.today();
  if (st.water?.day !== day) st.water = { day, cups: 0, grown: st.water?.grown || 0 };
  return st.water;
};
export const cups = () => W().cups;
const leaf = (x, y, r, k = 1) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M0 0 Q14 -16 34 -6 Q20 12 0 0Z" fill="#57B85A" stroke="#3B9444" stroke-width="2"/>`;
function flower(n) {                                                        // 0 – sėkla, 6 – pražydusi saulėgrąža
  const top = 176 - n * 19, open = n >= CUPS;
  let s = '';
  if (n) s += `<path d="M100 186 Q${96 + n} ${(186 + top) / 2} 100 ${top}" stroke="#4CA64F" stroke-width="${4 + n * .7}" fill="none" stroke-linecap="round"/>`;
  if (n === 1) s += leaf(100, top + 2, -28, .5) + `<g transform="translate(200 0) scale(-1 1)">${leaf(100, top + 2, -28, .5)}</g>`;
  if (n >= 2) s += leaf(100, 164, -18, .8);
  if (n >= 3) s += `<g transform="translate(200 0) scale(-1 1)">${leaf(100, 148, -18, .9)}</g>`;
  if (n >= 4) s += leaf(100, 128, -24, 1);
  if (n >= 5) s += `<g transform="translate(200 0) scale(-1 1)">${leaf(100, 108, -24, .95)}</g>`;
  if (n >= 4 && !open) s += `<ellipse cx="100" cy="${top - 6}" rx="${5 + n}" ry="${8 + n}" fill="#7CC66A" stroke="#3B9444" stroke-width="2"/>${n === 5 ? `<path d="M94 ${top - 16} L100 ${top - 26} L106 ${top - 16}Z" fill="#FFC531"/>` : ''}`;
  if (open) s += `<g class="wat-head">${Array.from({ length: 14 }, (_, i) => `<ellipse cx="100" cy="${top - 33}" rx="8" ry="19" fill="${i % 2 ? '#FFC531' : '#FFAE1A'}" transform="rotate(${i * 360 / 14} 100 ${top - 2})"/>`).join('')}<circle cx="100" cy="${top - 2}" r="22" fill="#8B5A2B"/><circle cx="93" cy="${top - 6}" r="2.8" fill="#3A2412"/><circle cx="107" cy="${top - 6}" r="2.8" fill="#3A2412"/><path d="M91 ${top + 3} Q100 ${top + 12} 109 ${top + 3}" stroke="#3A2412" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`;
  return `<svg viewBox="0 -4 200 254" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}<ellipse cx="100" cy="190" rx="42" ry="9" fill="#6B4423"/>${n ? '' : '<ellipse cx="100" cy="187" rx="7" ry="5" fill="#D9A566" stroke="#8B5A2B" stroke-width="1.6"/>'}<path d="M54 188 H146 L136 240 Q134 246 128 246 H72 Q66 246 64 240Z" fill="#F2895E"/><rect x="48" y="184" width="104" height="15" rx="6" fill="#FF9F73"/><circle cx="86" cy="218" r="3.400" fill="#7A3A1E"/><circle cx="114" cy="218" r="3.400" fill="#7A3A1E"/><path d="M90 226 Q100 236 110 226" stroke="#7A3A1E" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
}
export function showWater(app) {
  if (!app.enter('world theme-health wat-screen', 'water', () => app.go('world:health'))) return;
  const w = W(), top = el('div', 'world-top'), main = el('div', 'wat-main'), plant = el('div', 'wat-plant'), side = el('div', 'wat-side'), row = el('div', 'wat-cups'), grown = el('div', 'pill');
  const count = () => { grown.innerHTML = `🌻 <b>${w.grown}</b>`; };
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '💧 Mano vanduo'), grown);
  const guide = el('div', 'tv-guide'), m = mascot('small'), bubble = el('div', 'bubble'); guide.append(m, bubble);
  audio.setCaptionElement(bubble);
  app.screen._cleanup = audio.onSpeaking(on => m.classList.toggle('talking', on));
  const hint = () => audio.say(w.cups >= CUPS ? 'wat:done' : 'wat:hi');
  tap(m, hint);
  for (let i = 0; i < CUPS; i++) {
    const b = button('wat-cup' + (i < w.cups ? ' empty' : ''), '', () => {
      if (b.classList.contains('empty')) return;
      const node = row.children[w.cups];                                    // geriama iš eilės, kad ir kurią paliestų
      w.cups++; node.classList.add('empty');
      if (w.cups === CUPS) w.grown++;
      store.save(); audio.sfx.pour(); animate(node, 'pop', 400);
      plant.innerHTML = flower(w.cups); animate(plant, 'pop', 600); count();
      if (w.cups === CUPS) { audio.sfx.tada(); confetti(); }
      audio.say('wat:' + w.cups);
    });
    b.appendChild(pic('lf:water'));
    row.appendChild(b);
  }
  plant.innerHTML = flower(w.cups); count();
  side.append(guide, row);
  main.append(plant, side);
  app.screen.append(top, main);
  hint();
}
