// Augintinio triukų mokykla, pasirodymas ir vakarėlis – dar viena vieta žvaigždutėms. Triukai išmokstami po vieną ir lieka augintiniui (p.tricks).
// Frazės: trick:<id> – triuko pavadinimas, pet:tricks:* ir pet:party* (tools/phrases-pets.json).
import * as audio from './audio.js';
import { shuffle } from './data.js';
import { el, tap, wait, animate, burst, confetti } from './ui.js';
import { PET_IDS, petSVG } from './pet-art.js';

// [id, paveikslėlis, kaina]
export const TRICKS = [['laugh', '😂', 8], ['spin', '🌀', 8], ['burp', '📢', 10], ['sleep', '😴', 12], ['flip', '🤸', 14], ['sing', '🎤', 16], ['dance', '💃', 18], ['colors', '🌈', 20], ['giant', '🔭', 22], ['vanish', '🎩', 25]];
export const PARTY_PRICE = 20;
const SONG = [392, 440, 494, 523, 494, 523, 587, 659], BEAT = ['kick', 'hat', 'snare', 'hat', 'kick', 'kick', 'snare', 'hat'];
// Kas vyksta: trukmė, garsas ir iš augintinio lekiantys ženkliukai (judesys – css .t-<id>)
const SHOW = {
  laugh: { ms: 1900, fx: a => { audio.sfx.laugh(); a.later(audio.sfx.laugh, 850); }, out: ['😂', 'cha', 'cha', 'chi'] },
  spin: { ms: 1700, fx: a => [0, 300, 600, 900, 1200].forEach(t => a.later(audio.sfx.flip, t)), out: ['💫', '⭐', '💫'] },
  burp: { ms: 1700, fx: a => a.later(audio.sfx.burp, 350), out: ['💨', '😳', '💨'] },
  sleep: { ms: 3200, fx: a => { audio.sfx.snore(); a.later(audio.sfx.snore, 1400); a.later(audio.sfx.boing, 2750); }, out: ['💤', '💤', '💤'] },
  flip: { ms: 1500, fx: a => { audio.sfx.boing(); a.later(audio.sfx.snap, 1250); }, out: ['⭐', '⭐'] },
  sing: { ms: 2900, fx: a => SONG.forEach((f, i) => a.later(() => audio.sfx.note(f, 0.34), i * 300)), out: ['🎵', '🎶', '🎵', '🎶', '🎵'] },
  dance: { ms: 3200, fx: a => [...BEAT, ...BEAT].forEach((d, i) => a.later(() => audio.drum(d), i * 190)), out: ['🎵', '✨', '🎶', '✨'] },
  colors: { ms: 2600, fx: () => audio.sfx.vienaragis(), out: ['🌈', '✨', '🎨'] },
  giant: { ms: 2600, fx: a => { audio.sfx.grow(); a.later(() => audio.drum('kick'), 1000); a.later(() => audio.drum('kick'), 1400); }, out: ['😮', '❗'] },
  vanish: { ms: 3000, fx: a => { audio.sfx.sparkle(); a.later(audio.sfx.pop, 2250); }, out: ['💨', '✨', '❓'] },
};

// ctx: { me, yard, alive() }
export async function perform(ctx, id) {
  const s = SHOW[id], { me, yard } = ctx, a = { later: (fn, ms) => setTimeout(() => ctx.alive() && fn(), ms) };
  me.style.setProperty('--td', s.ms + 'ms');
  me.classList.remove('t-' + id); void me.offsetWidth; me.classList.add('trick', 't-' + id);
  s.fx(a);
  const r = me.getBoundingClientRect(), y = yard.getBoundingClientRect();
  s.out.forEach((t, i) => a.later(() => {
    const n = el('span', 'trick-out', t);
    n.style.left = r.left - y.left + r.width * (0.5 + (i % 2 ? 0.34 : -0.34)) + 'px'; n.style.top = r.top - y.top + r.height * 0.3 + 'px';
    n.style.setProperty('--dx', (i % 2 ? 1 : -1) * (4 + 3 * i) + 'cqmin');
    yard.appendChild(n); setTimeout(() => n.remove(), 1500);
  }, 150 + i * s.ms / (s.out.length + 1)));
  await wait(s.ms);
  me.classList.remove('trick', 't-' + id);
}

// Pasirodymas: visi išmokti triukai iš eilės scenos šviesoje
export async function showAll(ctx, ids) {
  const light = el('div', 'stage-light'); ctx.yard.appendChild(light);
  await audio.say('pet:tricks:show');
  for (const id of ids) {
    if (!ctx.alive()) return;
    await perform(ctx, id); if (!ctx.alive()) return;
    audio.sfx.clapping(0.7); await wait(450);
  }
  if (!ctx.alive()) return;
  light.remove(); confetti(70); audio.sfx.tada(3); burst(ctx.me);
  await audio.say('pet:tricks:end');
}

// Vakarėlis: svečiai – sodo ir kitų lizdų augintiniai, o jei jų mažai – nauji draugai. Balionus galima sprogdinti.
export async function party(ctx, friends) {
  const { yard, me } = ctx, box = el('div', 'pet-party');
  const guests = shuffle(friends).slice(0, 4);
  for (const kind of shuffle(PET_IDS)) if (guests.length < 4 && !guests.some(g => g.kind === kind)) guests.push({ kind, color: guests.length % 3, wear: { hat: 'party' } });
  guests.forEach((g, i) => {
    const n = el('div', 'party-guest', petSVG(g.kind, g.color, 2, { ...g.wear, hat: g.wear?.hat || 'party' }));
    n.style.left = [9, 25, 75, 91][i] + '%'; n.style.animationDelay = i * 0.13 + 's';
    tap(n, () => { audio.sfx.chirp(500 + i * 130); animate(n.firstChild, 'pet-hop', 750); });
    box.appendChild(n);
  });
  for (let i = 0; i < 9; i++) {
    const b = el('div', 'party-balloon', '🎈');
    b.style.left = 6 + i * 11 + '%'; b.style.animationDelay = (i * 0.77) % 4 + 's'; b.style.filter = `hue-rotate(${i * 47}deg)`;
    tap(b, () => { audio.sfx.pop(); b.textContent = '💥'; b.classList.add('pop'); setTimeout(() => b.remove(), 260); });
    box.appendChild(b);
  }
  yard.append(el('div', 'party-lights'), box); me.classList.add('partying');
  const off = () => { yard.querySelectorAll('.pet-party, .party-lights').forEach(n => n.remove()); me.classList.remove('partying'); };
  confetti(70); audio.sfx.tada(3); audio.say('pet:party:hi');
  // pritarimas: būgnai ir linksma melodija apie 12 s
  const LINE = [523, 659, 784, 659, 698, 880, 784, 0, 523, 659, 784, 1047, 988, 784, 659, 0];
  for (let i = 0; i < 64; i++) {
    await wait(190); if (!ctx.alive()) return off();
    audio.drum(BEAT[i % 8]);
    if (i > 15 && i % 2 === 0) { const f = LINE[(i / 2) % 16]; if (f) audio.sfx.note(f, 0.3); }
    if (i % 24 === 12) confetti(30);
  }
  off(); confetti(60); audio.sfx.clapping(1.4);
  await audio.say('pet:party:end');
}
export const TRICK_PHRASES = ['pet:tricks:hi', 'pet:tricks:new', 'pet:tricks:show', 'pet:tricks:end', 'pet:tricks:few', 'pet:party', 'pet:party:hi', 'pet:party:end', ...TRICKS.map(t => 'trick:' + t[0])];
