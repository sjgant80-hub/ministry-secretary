// fresh.mjs — which questions the sealed sitting asks, and where a fault is planted, by rule. Pure and total.
// Nothing here is picked by hand: the order of the public fact set and the rules below decide.
//
//   fresh(dealt, used, portfolios, per) → the questions of the sealed sitting: for each portfolio in turn, the first
//       `per` questions of the whole deal that the first trial did not use (its survey half, then its exam half)
//       dealt       { survey: [question], exam: [question] }   the Constitution's own deal of every fact (exam.mjs)
//       used        the ids of every question the first trial asked, in its survey or its exam
//       question    { id, portfolio, relation, prompt, answer }
//   planted(questions, every) → [{ id, answer }] a wrong answer of the right kind for one question in `every`
//       (the first, then every `every`-th after it): the answer on file of the next question of the same relation
//       whose answer is a different one. A question with no such neighbour gets none.
import { word } from '../chamber/chamber.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const list = (x) => (Array.isArray(x) ? x : []);
const count = (x) => (Number.isInteger(x) ? Math.max(0, x) : 0);

export function fresh(dealt, used, portfolios, per) {
  const seen = new Set(list(used).filter((x) => typeof x === 'string')), out = [];
  const all = [...list(get(dealt, 'survey')), ...list(get(dealt, 'exam'))].filter((q) => str(get(q, 'id')) !== '');
  for (const p of list(portfolios)) {
    const id = str(get(p, 'id'));
    if (id === '') continue;
    const mine = [];
    for (const q of all) if (get(q, 'portfolio') === id && !seen.has(q.id)) { mine.push(q); seen.add(q.id); }       // each question once
    out.push(...mine.slice(0, count(per)));
  }
  return out;
}

export function planted(questions, every) {
  const qs = list(questions), step = count(every), out = [];
  if (step === 0) return out;
  qs.forEach((q, i) => {
    if (i % step !== 0 || str(get(q, 'id')) === '') return;
    const gold = word(get(q, 'answer')), kind = get(q, 'relation');
    const other = [...qs.slice(i + 1), ...qs.slice(0, i)].find((x) => get(x, 'relation') === kind && word(get(x, 'answer')) !== '' && word(get(x, 'answer')) !== gold);
    if (other !== undefined) out.push({ id: q.id, answer: str(other.answer) });
  });
  return out;
}

export default { fresh, planted };
