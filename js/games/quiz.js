// Viktorina: temos su klausimais (turinys – tools/quiz.txt -> data/quiz.json).
// Giliukas perskaito klausimą ir kiekvieną atsakymą, todėl vaikui skaityti nereikia.
import { QUIZ_TOPICS, shuffle } from '../data.js';
import { el, tap } from '../ui.js';
import { pic } from '../art.js';
import * as audio from '../audio.js';

let loading = null;
export function loadQuiz() {
  if (!loading) loading = fetch('data/quiz.json').then(r => r.json()).catch(e => { loading = null; throw e; });
  return loading;
}

const makeTopic = topic => ({
  id: 'qz_' + topic, world: 'quiz', tasks: 6,
  async play(api) {
    api.screen.classList.add('quiz-mode');       // klausimas rašomas kortelėje, todėl burbulas nereikalingas
    const all = (await loadQuiz())[topic][api.level - 1].map((q, i) => ({ ...q, key: `${topic}:${api.level}:${i}` }));
    for (const q of shuffle(all).slice(0, api.tasks)) {
      if (!api.alive) return;
      api.clear();
      let solved = false;
      const card = el('div', 'quiz-q');
      const text = el('span', '', q.q);
      card.appendChild(text);
      api.stage.appendChild(card);
      const opts = shuffle(q.a.map(([p, t], i) => ({ p, t, ok: i === 0 })));
      // tuo metu, kai skaitomas atsakymas, jo kortelė paryškinama
      const off = audio.onPhrase(id => {
        api.stage.querySelectorAll('.choice').forEach((b, i) => b.classList.toggle('speaking', !solved && !!id && id === 'qa:' + opts[i].t));
      });
      // palietus kortelę: prieš atsakymą – pakartoja klausimą, po atsakymo – praleidžia paaiškinimą
      tap(card, () => { if (solved) audio.stop(); else audio.say('qz:' + q.key); });
      api.prompt('qz:' + q.key, ...opts.map(o => 'qa:' + o.t));
      await api.choose(opts.map(o => {
        const node = el('div', 'quiz-a');
        node.append(pic(o.p), el('span', '', o.t));
        return {
          node, correct: o.ok, say: ['qf:' + q.key],
          onPick: o.ok ? () => { solved = true; text.textContent = q.f; card.classList.add('fact'); } : null,
        };
      }), 'quiz-answers n' + opts.length);
      off();
      api.step();
    }
  },
});

export const games = Object.fromEntries(QUIZ_TOPICS.map(t => ['qz_' + t, makeTopic(t)]));
