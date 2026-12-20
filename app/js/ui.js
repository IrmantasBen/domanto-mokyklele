// Bendri UI pagalbininkai: elementų kūrimas, animacijos, konfeti.

export function el(tag, cls = '', html = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}

export function button(cls, content, onTap) {
  const b = el('button', 'btn ' + cls);
  if (typeof content === 'string') b.innerHTML = content; else if (content) b.appendChild(content);
  if (onTap) tap(b, onTap);
  return b;
}

// Greitas lietimas (pointerdown), apsauga nuo dvigubo paspaudimo
export function tap(node, fn) {
  let busy = false;
  node.addEventListener('pointerdown', e => {
    if (e.button > 0 || busy) return;
    busy = true; setTimeout(() => (busy = false), 250);
    node.classList.add('pressed'); setTimeout(() => node.classList.remove('pressed'), 160);
    fn(e);
  });
  return node;
}

export const wait = ms => new Promise(r => setTimeout(r, ms));

export function animate(node, cls, ms = 600) {
  node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls);
  setTimeout(() => node.classList.remove(cls), ms);
}

const COLORS = ['#FF5C8A', '#FFD21F', '#3D8BFF', '#22B573', '#FF8A3D', '#9B6BFF', '#14B8C4'];

export function confetti(n = 80) {
  const layer = el('div', 'fx-layer');
  document.body.appendChild(layer);
  for (let i = 0; i < n; i++) {
    const p = el('i', 'confetti');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = COLORS[i % COLORS.length];
    p.style.animationDelay = Math.random() * 0.6 + 's';
    p.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
    p.style.setProperty('--dx', (Math.random() * 40 - 20) + 'vw');
    p.style.setProperty('--rot', (Math.random() * 1080 - 540) + 'deg');
    if (i % 3 === 0) p.style.borderRadius = '50%';
    layer.appendChild(p);
  }
  setTimeout(() => layer.remove(), 3800);
}

// Žvaigždučių "sprogimas" ties elementu
export function burst(node, n = 10) {
  if (!node || !node.getBoundingClientRect) return;
  const r = node.getBoundingClientRect();
  const layer = el('div', 'fx-layer');
  document.body.appendChild(layer);
  for (let i = 0; i < n; i++) {
    const s = el('i', 'spark', '★');
    s.style.left = r.left + r.width / 2 + 'px';
    s.style.top = r.top + r.height / 2 + 'px';
    const a = (i / n) * Math.PI * 2, d = 60 + Math.random() * 70;
    s.style.setProperty('--x', Math.cos(a) * d + 'px');
    s.style.setProperty('--y', Math.sin(a) * d + 'px');
    s.style.color = COLORS[i % COLORS.length];
    layer.appendChild(s);
  }
  setTimeout(() => layer.remove(), 900);
}

// Bendras overlay (modalinis langas)
export function overlay(cls = '') {
  const o = el('div', 'overlay ' + cls);
  const card = el('div', 'overlay-card');
  o.appendChild(card);
  document.body.appendChild(o);
  requestAnimationFrame(() => o.classList.add('show'));
  return { o, card, close() { o.classList.remove('show'); setTimeout(() => o.remove(), 250); } };
}
