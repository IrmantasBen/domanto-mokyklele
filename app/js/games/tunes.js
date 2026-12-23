// Muzikos studijos žaidimai: „Dainelės“ (grojama pagal spalvotus klavišus) ir „Ritmas“ (pakartok, ką sugrojo vedlys).
// Visos dainelės senos, jų autorių teisės pasibaigusios (liaudies melodijos, „Jingle Bells“, L. van Bethoveno „Odė džiaugsmui“…).
import { pick, rnd, shuffle, range } from '../data.js';
import { el, wait, animate, burst } from '../ui.js';
import { mascot } from '../mascots.js';
import { piano, keysBetween, freqOf, KEY_COLOR } from '../studio.js';
import * as audio from '../audio.js';

// p – keturios dainelės dalys; nata be skaičiaus – ketvirta oktava, kiekvienas „-“ – viena dalimi ilgiau
const SONGS = [
  [{ id: 'mary', ms: 330, keys: ['C4', 'G4'], p: ['E D C D E E E-', 'D D D- E G G-', 'E D C D E E E E', 'D D E D C---'] },
    { id: 'buns', ms: 300, keys: ['C4', 'G4'], p: ['E- D- C---', 'E- D- C---', 'C C C C D D D D', 'E- D- C---'] }],
  [{ id: 'star', ms: 360, keys: ['C4', 'A4'], p: ['C C G G A A G-', 'F F E E D D C-', 'G G F F E E D-', 'F F E E D D C-'] },
    { id: 'bells', ms: 270, keys: ['C4', 'G4'], p: ['E E E- E E E-', 'E G C D E---', 'F F F F F E E E', 'G G F D C---'] }],
  [{ id: 'jacob', ms: 230, keys: ['G3', 'A4'], p: ['C- D- E- C- C- D- E- C-', 'E- F- G--- E- F- G---', 'G A G F E- C- G A G F E- C-', 'C- G3- C--- C- G3- C---'] },
    { id: 'bridge', ms: 300, keys: ['C4', 'A4'], p: ['G A G F E F G-', 'D E F- E F G-', 'G A G F E F G-', 'D- G- E C---'] }],
  [{ id: 'joy', ms: 350, keys: ['C4', 'G4'], p: ['E E F G G F E D', 'C C D E E- D D-', 'E E F G G F E D', 'C C D E D- C C-'] },
    { id: 'farm', ms: 320, keys: ['G3', 'G4'], p: ['C C C G3 A3 A3 G3-', 'E E D D C---', 'G3 C C C G3 A3 A3 G3-', 'E E D D C---'] }],
  [{ id: 'birthday', ms: 230, keys: ['G4', 'G5'], p: ['G4 G4 A4- G4- C5- B4---', 'G4 G4 A4- G4- D5- C5---', 'G4 G4 G5- E5- C5- B4- A4---', 'F5 F5 E5- C5- D5- C5---'] },
    { id: 'march', ms: 260, keys: ['C4', 'A4'], p: ['C E F G---', 'C E F G---', 'C E F G- E- C- E- D---', 'E F G- E- C- D- C---'] }],
];
export const SONG_IDS = SONGS.flat().map(s => s.id);
export const parse = p => p.split(' ').map(x => { const n = x.replace(/-/g, ''); return { n: n.length === 1 ? n + '4' : n, len: x.length - n.length + 1 }; });

export const song = {
  id: 'song', world: 'studio', tasks: 4,
  async play(api) {
    api.screen.classList.add('quiz-mode');
    const s = pick(SONGS[api.level - 1]), ear = api.level === 5;
    const wrap = el('div', 'song-wrap'), line = el('div', 'song-line');
    let expect = null, onKey = null, talking = false;
    const kb = piano(keysBetween(...s.keys), (n, k) => { if (talking) { talking = false; audio.stop(); } audio.playNote('piano', freqOf(n)); onKey?.(n, k); });
    wrap.append(line, kb.node);
    api.stage.appendChild(wrap);
    const glow = n => { Object.values(kb.keys).forEach(k => k.classList.remove('glow')); if (n) kb.keys[n].classList.add('glow'); };
    const demo = async notes => {                              // vedlys pagroja, klavišai užsidega
      for (const [i, x] of notes.entries()) {
        if (!api.alive) return;
        audio.playNote('piano', freqOf(x.n), 0.3 + x.len * s.ms / 1000); kb.flash(x.n, x.len * s.ms * 0.8);
        if (line.children[i]) animate(line.children[i], 'pop', 300);
        await wait(x.len * s.ms);
      }
    };
    const how = ear ? 'song:ear' : api.level === 4 ? 'song:color' : 'song:q';
    api.setPrompt(how);
    const draw = notes => { line.innerHTML = ''; notes.forEach(x => { const d = el('i', x.len > 1 ? 'long' : ''); d.style.setProperty('--c', ear ? '#B9C2D3' : KEY_COLOR[x.n[0]]); line.appendChild(d); }); };
    draw(parse(s.p[0]));
    // groti galima iš karto, nelaukiant, kol vedlys baigs kalbėti (tik iš klausos – pirma išklausoma)
    if (ear) await api.say('song:' + s.id, how); else { talking = true; api.say('song:' + s.id, how); }
    for (let t = 0; t < api.tasks; t++) {
      if (!api.alive) return;
      const notes = parse(s.p[t]);
      draw(notes);
      if (ear) { await wait(350); await demo(notes); }
      let wrong = 0, slow = null;
      for (const [i, x] of notes.entries()) {
        const d = line.children[i];
        d.classList.add('now');
        wrap.dataset.next = expect = x.n;
        clearTimeout(slow);
        if (api.level <= 2) glow(x.n); else if (api.level === 3) slow = setTimeout(() => { if (expect === x.n && api.alive) glow(x.n); }, 2500);
        let miss = 0;
        await new Promise(resolve => {
          onKey = (n, k) => {
            if (n === x.n) { onKey = null; resolve(); return; }
            miss++; wrong++;
            animate(k, 'shake', 400);
            if (miss >= (ear ? 1 : 2) || api.level === 3) glow(x.n);         // parodoma, kurį spausti
          };
        });
        glow(null);
        d.classList.remove('now'); d.classList.add('ok'); d.style.setProperty('--c', KEY_COLOR[x.n[0]]);
      }
      clearTimeout(slow); delete wrap.dataset.next;
      if (wrong > 2) api.mistake();                            // viena ar dvi klaidelės dainoje – ne bėda
      await wait(450);
      audio.sfx.sparkle(); burst(line);
      api.step();
      await wait(650);
    }
    if (api.alive) await api.say('song:end');
  },
};

// ---------- ritmas ----------
const DRUM = [['tomlo', '#F2343B'], ['tomhi', '#3D6BFF'], ['clap', '#F5C400']];
// Raštas: [būgnas, tarpas iki kito smūgio (1 – trumpas, 2 – ilgas)]
function makePattern(level) {
  const n = [2 + rnd(3), 3 + rnd(2), 3 + rnd(2), 4 + rnd(2), 5 + rnd(2)][level - 1], drums = [1, 1, 2, 3, 2][level - 1], timed = level === 2 || level === 5;
  let out;
  do out = range(1, n).map(() => [rnd(drums), timed ? 1 + rnd(2) : 1]);
  while ((drums > 1 && new Set(out.map(x => x[0])).size < 2) || (timed && new Set(out.slice(0, -1).map(x => x[1])).size < 2));
  return { out, drums, timed };
}
// Ar tarpai tarp smūgių panašūs į rašto (vaikui leidžiama nemažai netikslumo)
export function sameRhythm(pattern, times) {
  const gaps = times.slice(1).map((t, i) => t - times[i]), want = pattern.slice(0, -1).map(x => x[1]);
  const avg = k => { const g = gaps.filter((_, i) => want[i] === k); return g.reduce((a, b) => a + b, 0) / g.length; };
  return !want.includes(1) || !want.includes(2) || (avg(2) > avg(1) * 1.3 && Math.min(...gaps.filter((_, i) => want[i] === 2)) > avg(1) * 1.1);
}
export const rhythm = {
  id: 'rhythm', world: 'studio', tasks: 4,
  async play(api) {
    api.screen.classList.add('quiz-mode');
    let last = '';
    for (let t = 0; t < api.tasks; t++) {
      if (!api.alive) return;
      api.clear();
      let p; do p = makePattern(api.level); while (JSON.stringify(p.out) === last);
      last = JSON.stringify(p.out);
      const wrap = el('div', 'rhy'), dots = el('div', 'rhy-dots'), row = el('div', 'rhy-drums'), m = mascot('rhy-guide');
      wrap.dataset.pat = last;
      p.out.forEach(([d, g]) => { const i = el('i', p.timed && g === 2 ? 'gap' : ''); i.style.setProperty('--c', DRUM[d][1]); dots.appendChild(i); });
      const drums = DRUM.slice(0, p.drums).map(([id, c], k) => {
        const b = el('div', 'rdrum', '<span></span>');
        b.dataset.k = k; b.style.setProperty('--c', c);
        b.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); hit(k); });
        row.appendChild(b);
        return b;
      });
      wrap.append(m, dots, row);
      api.stage.appendChild(wrap);
      const strike = k => { audio.drum(DRUM[k][0]); animate(drums[k], 'hit', 180); };
      let mine = null, hit = () => {}, tries = 0;
      const unit = api.level === 5 ? 380 : 460;
      const demo = async () => {
        wrap.classList.remove('turn');
        await wait(300);
        for (const [i, [k, g]] of p.out.entries()) { if (!api.alive) return; strike(k); animate(m, 'hop', 300); animate(dots.children[i], 'pop', 300); await wait(unit * g); }
      };
      api.setPrompt('rhy:q');
      if (!t) await api.say('rhy:q');
      for (;;) {
        await demo();
        if (!api.alive) return;
        wrap.classList.add('turn');
        if (!t && !tries) api.say('rhy:you');
        // vaiko eilė: vertinama, kai pasiekiamas smūgių skaičius arba kurį laiką nebemušama
        mine = [];
        const good = await new Promise(resolve => {
          let timer = null;
          const judge = () => { hit = strike; resolve(mine.length === p.out.length && (!p.timed || tries >= 2 || sameRhythm(p.out, mine.map(x => x[1])))); };
          hit = k => {
            if (!mine.length) audio.stop();
            strike(k);
            const i = mine.length;
            mine.push([k, performance.now()]);
            clearTimeout(timer);
            if (i >= p.out.length || (p.drums > 1 && p.out[i][0] !== k)) { hit = strike; resolve(false); return; }
            dots.children[i].classList.add('ok');
            timer = setTimeout(judge, mine.length === p.out.length ? 900 : 2600);
          };
        });
        wrap.classList.remove('turn');
        if (good) break;
        tries++;
        if (tries <= 2) api.mistake();
        audio.sfx.bad(); animate(dots, 'shake', 500);
        [...dots.children].forEach(x => x.classList.remove('ok'));
        await api.say('rhy:again');
      }
      await api.correct(row);
      api.step();
    }
  },
};
export const TUNE_PHRASES = ['song:q', 'song:color', 'song:ear', 'song:end', 'rhy:q', 'rhy:you', 'rhy:again', ...SONG_IDS.map(id => 'song:' + id)];
