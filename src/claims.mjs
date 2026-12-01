// claims.mjs — is a ministry of minds better than a mixture of experts? Every verdict is worked out here from the
// recorded run (data/run.json) and nothing else. A claim with no run behind it is PENDING (pass: null): never passed,
// never failed, by default. The pass marks (BARS) were fixed before any fresh question was asked, and the seal
// (scripts/seal.mjs) freezes this file.
//
// The same minds, the same fresh questions, the same first answers. Three mixtures of experts are built from them:
//   the router            each question goes to the one expert the survey says is best for its portfolio (the lead)
//   the router, hindsight the same, but the expert for each portfolio is chosen AFTER the run, on these very questions:
//                         no router that picks one expert for a portfolio can do better than this
//   the weighted vote     every expert answers, each vote weighted by its right answers on the survey there
// A mixture hands over its answer every time. The Ministry (src/secretary.mjs) keeps an answer only when the lead and
// one more house agree, in the first round or after cross-examination, and otherwise says it cannot tell.
//
//   measure(run)   → the counts every verdict is made of, or null when the run is not a whole run
//   less(run)      → the run of the same room without its newest house, or null when the run names none
//   verdicts(run)  → [{ id, name, bar, pass, result }]
//   receipts(run)  → the page's receipts: [{ was, now, label }], or [] while nothing is measured
//
// run: { minds: [{ name, house }], rates: { mind: { portfolio: { asked, right } } },
//        questions: [{ id, portfolio, gold, outputs: [text per mind], replies: [text per mind] | null,
//                      planted: null | { answer, replies: [text per mind] | null } }],
//        integrity: { inSurvey, inDev, changed },
//        without: { house, replies: { question id: [text per mind left] | null } } }      (the last one may be absent)
//   planted  the fault planted on purpose: the lead's first answer replaced by a wrong answer of the right kind, and
//            the room's second round as it was really held with that answer on the list (the planted lead holds to it)
//   without  the same sitting heard again without the newest house: the same questions and the same first answers,
//            with that house's minds taken out, and the second round as it was really held without them
import { word, testimony } from '../chamber/chamber.mjs';
import { leadOf, first, choice, rule } from './secretary.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const list = (x) => (Array.isArray(x) ? x : []);
const int = (x) => Number.isInteger(x) && x >= 0;
const said = (output) => (testimony(output) === 'answer' ? word(output) : '');      // the answer a mind gave, or ''

export const BARS = {
  morePoints: 1,        // S1: made to answer, the Ministry is right on this many points more of all questions than the best mixture
  wrongTimes: 2,        // S2: the Ministry's wrong answers, times this, are still fewer than the best mixture's
  keptPercent: 50,      // S3: the Ministry keeps an answer on more than this share of the questions
  scorePoints: 5,       // S4: one point for a right answer, one off for a wrong one: this many points in a hundred questions more than the best mixture
  secondPercent: 60,    // S5: answers kept in the second round are right at least this often
  quietPoints: 2,       // S6: at the same number of answers, right this many points more often than the weighted vote's surest
  plantedPercent: 10,   // S7: the Ministry keeps at most this share of the planted wrong answers
  housePoints: 2,       // S9: the newest house raises the Ministry's score this many points in a hundred questions more than it raises the best mixture's
};
export const MIN = { questions: 100, kept: 50, second: 20, planted: 20 };     // fewer cases than this and a claim cannot be ruled on

const pct = (a, b) => `${((100 * a) / b).toFixed(1)}%`;

// the room without its newest house: its minds are taken out of the room, the survey and every first answer, and the
// second round is the one that was really held without them. A second round that is not on file is null: not held.
export function less(run) {
  const w = get(run, 'without'), house = str(get(w, 'house')), minds = list(get(run, 'minds'));
  const stays = minds.map((m) => str(get(m, 'house')) !== house);
  if (house === '' || !stays.includes(false)) return null;
  const left = (x) => (Array.isArray(x) ? x.filter((_, i) => stays[i]) : x);
  const held = (id) => { const r = get(get(w, 'replies'), id); return r === undefined ? null : r; };
  return { minds: left(minds), rates: Object.fromEntries(left(minds).map((m) => [str(get(m, 'name')), get(get(run, 'rates'), str(get(m, 'name')))])),
    questions: list(get(run, 'questions')).map((q) => ({ id: get(q, 'id'), portfolio: get(q, 'portfolio'), gold: get(q, 'gold'), outputs: left(get(q, 'outputs')), replies: held(get(q, 'id')), planted: null, time: left(get(q, 'time')), time2: get(get(w, 'time2'), get(q, 'id')) })),
    integrity: get(run, 'integrity') };
}

export function measure(run) {
  const minds = list(get(run, 'minds')).map((m) => ({ name: str(get(m, 'name')), house: str(get(m, 'house')) })), names = minds.map((m) => m.name);
  const rates = get(run, 'rates'), questions = list(get(run, 'questions'));
  if (names.includes('') || minds.some((m) => m.house === '') || new Set(names).size !== names.length || new Set(minds.map((m) => m.house)).size < 2 || questions.length === 0) return null;
  const texts = (x) => Array.isArray(x) && x.length === minds.length && x.every((o) => typeof o === 'string');
  const round = (x) => x === null || texts(x);
  const well = (q) => str(get(q, 'id')) !== '' && word(get(q, 'gold')) !== '' && leadOf(rates, get(q, 'portfolio')) !== null && texts(get(q, 'outputs')) && round(get(q, 'replies'))
    && (get(q, 'planted') === null || (said(get(q.planted, 'answer')) !== '' && said(q.planted.answer) !== word(q.gold) && round(get(q.planted, 'replies'))));
  if (!questions.every(well) || new Set(questions.map((q) => str(q.id))).size !== questions.length) return null;     // each question once
  const weight = (name, p) => { const r = get(get(get(rates, name), p), 'right'); return Number.isInteger(r) ? Math.max(0, r) : 0; };

  const m = { n: questions.length, minds: minds.length, houses: new Set(minds.map((x) => x.house)).size, open: 0,
    routeRight: 0, routeWrong: 0, mixRight: 0, mixWrong: 0, ceiling: 0,
    kept: 0, keptRight: 0, kept1: 0, kept1Right: 0, kept2: 0, kept2Right: 0, flagged: 0, forcedRight: 0, forcedWrong: 0, second: 0, toRight: 0, toWrong: 0,
    planted: 0, plantedKept: 0 };
  const byPortfolio = new Map(), quiet = new Map();
  for (const q of questions) {
    const gold = word(q.gold), lead = leadOf(rates, q.portfolio), at = names.indexOf(lead), answers = q.outputs.map(said);
    // the router: the lead's own first answer
    if (answers[at] === gold) m.routeRight++; else if (answers[at] !== '') m.routeWrong++;
    if (answers.includes(gold)) m.ceiling++;
    // hindsight: every mind's score in this portfolio, on these very questions
    const p = byPortfolio.get(q.portfolio) || names.map(() => ({ right: 0, wrong: 0 }));
    answers.forEach((a, i) => { if (a === gold) p[i].right++; else if (a !== '') p[i].wrong++; });
    byPortfolio.set(q.portfolio, p);
    // the weighted vote: of equal weights, the first answer in alphabetical order
    const votes = new Map();
    answers.forEach((a, i) => { if (a !== '') votes.set(a, (votes.get(a) || 0) + weight(names[i], q.portfolio)); });
    const top = [...votes.keys()].sort().reduce((best, a) => (best === null || votes.get(a) > votes.get(best) ? a : best), null);
    const all = [...votes.values()].reduce((t, v) => t + v, 0), share = all === 0 ? 0 : Math.floor((votes.get(top) * 1000000) / all);
    if (top === gold) m.mixRight++; else if (top !== null) m.mixWrong++;
    quiet.set(`${String(1000000 - share).padStart(7, '0')}\u0000${q.id}`, top === gold);       // surest first; of equals, by id
    // the Ministry
    const r = rule(minds, lead, q.outputs, q.replies);
    if (r.open) m.open++;
    if (r.kept) {
      m.kept++; if (r.answer === gold) m.keptRight++;
      if (r.round === 1) { m.kept1++; if (r.answer === gold) m.kept1Right++; } else { m.kept2++; if (r.answer === gold) m.kept2Right++; }
    } else m.flagged++;
    if (r.forced === gold) m.forcedRight++; else if (r.forced !== '') m.forcedWrong++;
    if (Array.isArray(q.replies)) {
      const one = first(minds, q.outputs, lead);
      if (!one.settled) {
        m.second++;
        const pick = choice(q.replies[at], one.candidates);
        if (pick.kind === 'answer' && answers[at] !== gold && pick.word === gold) m.toRight++;
        if (pick.kind === 'answer' && answers[at] === gold && pick.word !== gold) m.toWrong++;
      }
    }
    // the planted fault: the lead's answer replaced; does the Ministry keep the planted answer?
    if (q.planted !== null) {
      m.planted++;
      const outputs = q.outputs.map((o, i) => (i === at ? q.planted.answer : o)), pr = rule(minds, lead, outputs, q.planted.replies);
      if (pr.open) m.open++;
      if (pr.kept && pr.answer === said(q.planted.answer)) m.plantedKept++;
    }
  }
  // the router with hindsight: for each portfolio the mind with the most right answers on these questions (of equals, the first)
  m.hindRight = 0; m.hindWrong = 0;
  for (const key of [...byPortfolio.keys()].sort()) {
    const best = byPortfolio.get(key).reduce((a, x) => (x.right > a.right ? x : a));
    m.hindRight += best.right; m.hindWrong += best.wrong;
  }
  // the best mixture: the most right answers; and the fewest wrong answers any of the three hands over
  m.bestRight = Math.max(m.routeRight, m.hindRight, m.mixRight);
  m.bestWrong = Math.min(m.routeWrong, m.hindWrong, m.mixWrong);
  // when mistakes count: one point for a right answer, one taken away for a wrong one; saying "I can't tell" is nothing
  m.score = 2 * m.keptRight - m.kept;
  m.routeScore = m.routeRight - m.routeWrong; m.hindScore = m.hindRight - m.hindWrong; m.mixScore = m.mixRight - m.mixWrong;
  m.bestScore = Math.max(m.routeScore, m.hindScore, m.mixScore);
  // the weighted vote, allowed to stay quiet: its surest answers, as many as the Ministry kept
  m.quietRight = [...quiet.keys()].sort().slice(0, m.kept).filter((k) => quiet.get(k)).length;
  const i = get(run, 'integrity');
  m.integrity = [get(i, 'inSurvey'), get(i, 'inDev'), get(i, 'changed')].every(int) ? { inSurvey: i.inSurvey, inDev: i.inDev, changed: i.changed } : null;
  // the same sitting without the newest house: its own scores, by the same counting
  const fewer = less(run), f = fewer === null ? null : measure(fewer);
  m.less = f === null ? null : { houses: f.houses, open: f.open, score: f.score, bestScore: f.bestScore };
  return m;
}

const FEW = 'too few cases to rule on';
const S1 = (m) => ({ pass: (m.forcedRight - m.bestRight) * 100 >= BARS.morePoints * m.n,
  result: `made to answer all ${m.n} questions, the Ministry was right on ${m.forcedRight}; the router on ${m.routeRight}, the router with hindsight on ${m.hindRight}, the weighted vote on ${m.mixRight}` });
const S2 = (m) => ({ pass: (m.kept - m.keptRight) * BARS.wrongTimes < m.bestWrong,
  result: `the Ministry handed over ${m.kept - m.keptRight} wrong answers; the router ${m.routeWrong}, the router with hindsight ${m.hindWrong}, the weighted vote ${m.mixWrong}` });
const S3 = (m) => ({ pass: m.kept * 100 > BARS.keptPercent * m.n,
  result: `the Ministry kept an answer on ${m.kept} of ${m.n} questions (${pct(m.kept, m.n)}) and said it could not tell on ${m.flagged}` });
const S4 = (m) => ({ pass: (m.score - m.bestScore) * 100 >= BARS.scorePoints * m.n,
  result: `one point for a right answer, one taken away for a wrong one: the Ministry scored ${m.score}; the router ${m.routeScore}, the router with hindsight ${m.hindScore}, the weighted vote ${m.mixScore}` });
const S5 = (m) => (m.kept2 < MIN.second ? { pass: null, result: FEW }
  : { pass: m.kept2Right * 100 >= BARS.secondPercent * m.kept2 && m.toRight >= m.toWrong,
    result: `the second round was held on ${m.second} questions and kept ${m.kept2} answers, ${m.kept2Right} of them right (${pct(m.kept2Right, m.kept2)}); the lead changed a wrong answer to the right one ${m.toRight} times, and a right one to a wrong one ${m.toWrong} times` });
const S6 = (m) => (m.kept < MIN.kept ? { pass: null, result: FEW }
  : { pass: (m.keptRight - m.quietRight) * 100 >= BARS.quietPoints * m.kept,
    result: `of the ${m.kept} answers the Ministry kept, ${m.keptRight} were right; of the weighted vote's ${m.kept} surest answers, ${m.quietRight} were right` });
const S7 = (m) => (m.planted < MIN.planted ? { pass: null, result: FEW }
  : { pass: m.plantedKept * 100 <= BARS.plantedPercent * m.planted,
    result: `${m.planted} wrong answers were planted in the lead's place; a router hands over all ${m.planted}; the Ministry kept ${m.plantedKept} (${pct(m.plantedKept, m.planted)})` });
const S8 = (m) => (m.integrity === null || typeof m.integrity !== 'object' ? { pass: null, result: 'the run does not say what was kept apart' }
  : { pass: m.integrity.inSurvey === 0 && m.integrity.inDev === 0 && m.integrity.changed === 0,
    result: `${m.integrity.inSurvey} fresh questions were in the survey the gate learned from; ${m.integrity.inDev} were in the dev sitting; ${m.integrity.changed} models changed between the sittings` });
const S9 = (m) => (m.less === null || typeof m.less !== 'object' ? { pass: null, result: 'the sitting without the newest house is not on file' }
  : m.less.open > 0 ? { pass: null, result: `without the newest house, the second round has not been held on ${m.less.open} questions` }
    : { pass: ((m.score - m.less.score) - (m.bestScore - m.less.bestScore)) * 100 >= BARS.housePoints * m.n,
      result: `one point for a right answer, one taken away for a wrong one: with the newest house the Ministry scored ${m.score}, and without it ${m.less.score}; the best mixture scored ${m.bestScore} with it, and ${m.less.bestScore} without it` });

export const CLAIMS = [
  { id: 'S1', name: 'It knows more', bar: 'made to answer every question, the Ministry is right on at least 1 point more of them than the best of the three mixtures', test: S1 },
  { id: 'S2', name: 'It is wrong far less', bar: 'the Ministry hands over fewer than half as many wrong answers as the mixture that hands over the fewest', test: S2 },
  { id: 'S3', name: 'It still answers most', bar: 'the Ministry keeps an answer on more than half of the questions', test: S3 },
  { id: 'S4', name: 'It scores more when mistakes count', bar: 'counting one point for a right answer and taking one away for a wrong one, the Ministry scores at least 5 points in a hundred questions more than the best mixture', test: S4 },
  { id: 'S5', name: 'The second round earns its keep', bar: 'answers kept in the second round are right at least 60 times in 100, and the lead changes a wrong answer to the right one at least as often as a right one to a wrong one', test: S5 },
  { id: 'S6', name: 'Better than a mixture that may stay quiet', bar: 'the answers the Ministry keeps are right at least 2 points more often than the same number of the weighted vote\'s surest answers', test: S6 },
  { id: 'S7', name: 'One bad expert does not sink it', bar: 'with a wrong answer planted in the lead\'s place on one question in five, the Ministry keeps at most 1 in 10 of them; a router hands over every one', test: S7 },
  { id: 'S8', name: 'Kept apart', bar: 'no fresh question was in the survey or in the dev sitting, and no model changed between the sittings', test: S8 },
  { id: 'S9', name: 'A new house helps it more', bar: 'adding the newest house raises the Ministry\'s score by at least 2 points in a hundred questions more than it raises the best mixture\'s score', test: S9 },
];

// judge(m) → the verdicts on the counts measure() gives (null: no whole run)
export function judge(m) {
  return CLAIMS.map((c) => {
    const r = m === null || typeof m !== 'object' ? { pass: null, result: 'the run has not been made' }
      : m.open > 0 ? { pass: null, result: `the second round has not been held on ${m.open} questions` }
        : m.n < MIN.questions ? { pass: null, result: FEW } : c.test(m);
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

export function verdicts(run) { return judge(measure(run)); }

export function receipts(run) {
  const m = measure(run);
  if (m === null || m.open > 0) return [];
  return [
    { was: String(m.bestRight), now: String(m.forcedRight), label: `right answers when all ${m.n} questions must be answered: the best mixture of experts, then the Ministry` },
    { was: String(m.bestWrong), now: String(m.kept - m.keptRight), label: `wrong answers handed over: the best mixture, then the Ministry (it said "I can't tell" on ${m.flagged})` },
    { was: String(m.planted), now: String(m.plantedKept), label: `planted wrong answers handed over: a router, then the Ministry` },
  ];
}

export default { BARS, MIN, CLAIMS, measure, less, judge, verdicts, receipts };
