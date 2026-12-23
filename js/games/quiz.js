// Viktorina: temos su klausimais (turinys – tools/quiz.txt -> data/quiz.json).
// Vedlys perskaito klausimą ir kiekvieną atsakymą, todėl vaikui skaityti nereikia.
import { QUIZ_TOPICS, QUIZ_ELSEWHERE, shuffle } from '../data.js';
import { el, tap } from '../ui.js';
import { pic } from '../art.js';
import * as audio from '../audio.js';

let loading = null;
export function loadQuiz() {
  if (!loading) loading = fetch('data/quiz.json').then(r => r.json()).catch(e => { loading = null; throw e; });
  return loading;
}

// Klausimas su balsu skaitomais atsakymais (tuo metu skaitoma kortelė paryškinama).
// card – klausimo kortelė (jau ekrane), q – klausimo frazės, opts – [{ p: paveikslėlis, t: tekstas, id: frazė, ok }],
// after – ką pasakyti atsakius teisingai, onRight – ką tada pakeisti kortelėje
export async function askAloud(api, { card, q, opts, after = [], onRight }) {
  let solved = false;
  const off = audio.onPhrase(id => {
    api.stage.querySelectorAll('.choice').forEach((b, i) => b.classList.toggle('speaking', !solved && !!id && id === opts[i].id));
  });
  // palietus kortelę: prieš atsakymą – pakartoja klausimą, po atsakymo – praleidžia paaiškinimą
  tap(card, () => { if (solved) audio.stop(); else audio.say(...q); });
  api.prompt(...q, ...opts.map(o => o.id));
  const solvedNow = api.choose(opts.map(o => {
    const node = el('div', 'quiz-a');
    if (o.p) node.appendChild(pic(o.p));
    if (o.t) node.appendChild(el('span', '')).textContent = o.t;
    return { node, correct: o.ok, say: after, onPick: o.ok ? () => { solved = true; onRight?.(); } : null };
  }), 'quiz-answers n' + opts.length + (opts.some(o => o.p) ? '' : ' text-only'));
  // ilgi žodžiai („Didžiuojasi“, „Micubišis“) sumažinami tiek, kad tilptų kortelėje
  api.stage.querySelectorAll('.quiz-a span').forEach(s => {
    const box = s.closest('.choice'), cs = getComputedStyle(box), room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (s.scrollWidth > room) s.style.fontSize = parseFloat(getComputedStyle(s).fontSize) * room / s.scrollWidth * 0.98 + 'px';
  });
  await solvedNow;
  off();
}

const makeTopic = (topic, world = 'quiz') => ({
  id: 'qz_' + topic, world, tasks: 6,
  async play(api) {
    api.screen.classList.add('quiz-mode');       // klausimas rašomas kortelėje, todėl burbulas nereikalingas
    const all = (await loadQuiz())[topic][api.level - 1].map((q, i) => ({ ...q, key: `${topic}:${api.level}:${i}` }));
    for (const q of shuffle(all).slice(0, api.tasks)) {
      if (!api.alive) return;
      api.clear();
      const card = el('div', 'quiz-q');
      const text = el('span', '', q.q);
      card.appendChild(text);
      api.stage.appendChild(card);
      await askAloud(api, {
        card, q: ['qz:' + q.key], after: ['qf:' + q.key],
        opts: shuffle(q.a.map(([p, t], i) => ({ p, t, id: 'qa:' + t, ok: i === 0 }))),
        onRight() { text.textContent = q.f; card.classList.add('fact'); },
      });
      api.step();
    }
  },
});

export const games = Object.fromEntries([...QUIZ_TOPICS.map(t => [t]), ...Object.entries(QUIZ_ELSEWHERE)].map(([t, w]) => ['qz_' + t, makeTopic(t, w)]));
