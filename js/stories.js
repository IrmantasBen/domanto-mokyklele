// Pasakos, kuriose vaikas renkasi, kas bus toliau (turinys – data/stories.json).
// Balso frazės: st:<pasaka> (pavadinimas), st:<pasaka>:<scena>, sc:<pasaka>:<scena>:<pasirinkimas>, sq:<pasaka>:<klausimas>.
import * as audio from './audio.js';
import { getState, save, emit } from './store.js';
import { shuffle } from './data.js';
import { el, button, tap, animate, confetti } from './ui.js';
import { pic } from './art.js';
import { mascot } from './mascots.js';
import { scene } from './story-art.js';
import { askAloud } from './games/quiz.js';
import { showBooks } from './book.js';

let loading = null;
export function loadStories() {
  if (!loading) loading = fetch('data/stories.json').then(r => r.json()).catch(e => { loading = null; throw e; });
  return loading;
}
const endings = story => Object.keys(story.scenes).filter(k => story.scenes[k].end);
const found = id => getState().stories[id] || [];

export async function showStories(app) {
  if (!app.enter('world theme-stories', 'stories', app.hub)) return;
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🐉 Pasakos'));
  const grid = el('div', 'game-grid n6 story-grid');
  const mine = button('bk-banner', '<span>📖</span><div><b>Mano knygelės</b><small>Sukurk savo pasaką ir įgarsink ją</small></div><i>✏️</i>', () => { audio.sfx.flip(); showBooks(app); });
  app.screen.append(top, mine, grid);
  audio.say('wd:stories', 'st:pick');
  const list = await loadStories().catch(() => []);
  if (!app.screen.contains(grid)) return;
  list.forEach((s, i) => {
    const t = button('game-tile story-tile', '', () => { audio.sfx.tap(); openStory(app, s); });
    t.style.setProperty('--c', s.color);
    t.style.animationDelay = i * 0.06 + 's';
    const got = found(s.id).length;
    t.append(el('span', 'icon gt-icon', s.icon), el('span', 'gt-title', s.title),
      el('span', 'story-ends', endings(s).map((_, k) => `<i class="${k < got ? 'on' : ''}">★</i>`).join('')));
    grid.appendChild(t);
  });
}

export function openStory(app, story, start = 'start') {
  if (!app.enter('story theme-stories', 'story', () => showStories(app))) return;
  const { screen } = app;
  const visited = new Set();
  let turn = 0, cur = start;

  const top = el('div', 'topbar');
  const replay = button('round replay', '<span>🔊</span>', () => tell());
  top.append(button('round home', '<span>⬅</span>', app.back), el('div', 'story-name', `${story.icon} ${story.title}`), replay);
  const main = el('div', 'story-main');
  const view = el('div', 'story-pic'), side = el('div', 'story-side');
  const text = el('p', 'story-text'), m = mascot('small');
  side.append(text, m);
  main.append(view, side);
  const acts = el('div', 'story-acts');
  screen.append(top, main, acts);
  audio.setCaptionElement(null);
  tap(text, () => tell()); tap(m, () => tell());
  const offSpeak = audio.onSpeaking(on => m.classList.toggle('talking', on));
  const offPhrase = audio.onPhrase(id => acts.querySelectorAll('[data-say]').forEach(b => b.classList.toggle('speaking', !!id && b.dataset.say === id)));
  screen._cleanup = () => { offSpeak(); offPhrase(); };

  const line = () => `st:${story.id}:${cur}`;
  async function tell() {
    const my = ++turn, s = story.scenes[cur];
    acts.classList.remove('ready');
    await audio.say(cur === 'start' ? 'st:' + story.id : null, line(), ...(s.ch || []).map((_, i) => `sc:${story.id}:${cur}:${i}`));
    if (my === turn && screen.contains(acts)) acts.classList.add('ready');
  }
  function show(id) {
    cur = id; visited.add(id);
    const s = story.scenes[id];
    view.innerHTML = scene(s.bg);
    s.p.forEach(([p, x, y, w], i) => {
      const n = pic(p, 'sp');
      n.style.cssText = `left:${x}%;top:${y}%;--w:${w};animation-delay:${i * 0.12}s`;
      view.appendChild(n);
    });
    animate(view, 'story-in', 400);
    text.textContent = s.t;
    acts.innerHTML = '';
    acts.className = 'story-acts';
    if (s.end) finish(id);
    else if (s.ch) s.ch.forEach(([p, label, to], i) => {
      const b = button('story-choice', '', () => { audio.sfx.pop(); show(to); });
      b.dataset.say = `sc:${story.id}:${id}:${i}`; b.dataset.to = to;
      b.append(pic(p), el('span', '', label));
      acts.appendChild(b);
    });
    else {
      const b = button('big next story-next', '<span>▶</span>', () => { audio.sfx.tap(); show(s.next); });
      b.dataset.to = s.next;
      acts.appendChild(b);
    }
    tell();
  }
  function finish(id) {
    const st = getState();
    emit('story');
    if (!found(story.id).includes(id)) { st.stories[story.id] = [...found(story.id), id]; save(); confetti(50); }
    const all = endings(story), got = found(story.id);
    const again = button('big again', '↻', () => { audio.sfx.tap(); visited.clear(); show(start); });
    const next = button('big next', '<span>▶</span>', () => { audio.sfx.tap(); questions(app, story, visited); });
    acts.append(again, el('div', 'story-found', `${all.map(e => `<i class="${got.includes(e) ? 'on' : ''}">★</i>`).join('')}<b>Pabaigos: ${got.length} iš ${all.length}</b>`), next);
  }
  show(start);
}

// Po pasakos – keli klausimai, ar vaikas suprato (klausiama tik apie tai, ką jis girdėjo)
async function questions(app, story, visited) {
  const qs = story.quiz.map((q, i) => ({ ...q, i })).filter(q => !q.if || visited.has(q.if));
  await app.play({
    id: 'stories', world: 'stories', tasks: qs.length,
    async play(api) {
      api.screen.classList.add('quiz-mode');
      for (const q of qs) {
        if (!api.alive) return;
        api.clear();
        const card = el('div', 'quiz-q', `<span>${q.q}</span>`);
        api.stage.appendChild(card);
        await askAloud(api, { card, q: [`sq:${story.id}:${q.i}`], opts: shuffle(q.a.map(([p, t], k) => ({ p, t, id: 'qa:' + t, ok: k === 0 }))) });
        api.step();
      }
    },
  }, { short: true });
  showStories(app);
}
