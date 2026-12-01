// scorecard.mjs — one table for one room, every axis: who is right, who answers at all, who is wrong, and what it costs.
// "Better than a mixture of experts" is not one number. A mixture answers every time and asks one model once. The
// Ministry asks the whole room, some questions twice, and may say it cannot tell. So each is shown on every axis, and
// who is better is said axis by axis. Every count is worked out here from the recorded run and nothing else.
//
//   card(run)    → the rows of the run's room, or null when the run is not whole:
//                  [{ id, right, wrong, n, calls, seconds }]   id: router · hindsight · vote · ministry · forced
//       right, wrong   answers handed over that were right, and that were wrong (saying "I can't tell" is neither)
//       calls          how many times a model was asked, over the whole sitting
//       seconds        the model time those calls took, as recorded (null when a time is not on file)
//   versus(a, b) → who is better on each axis, 'a', 'b' or 'level' (null when it cannot be said), or null for no rows:
//                  { accuracy, precision, coverage, score, wrong, calls, seconds }
//
// The times: run.questions[i].time is the seconds each mind took over its first answer, and .time2 the seconds each
// took in the second round (null when none was held). The router's time is its one expert's first answer. The
// hindsight router has no time: it is a bound, picked after the sitting, and nobody could have run it.
import { leadOf, first } from './secretary.mjs';
import { measure } from './claims.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const count = (x) => Number.isInteger(x) && x >= 0;
const time = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const times = (x, k) => (Array.isArray(x) && x.length === k && x.every(time) ? x : null);
const add = (a, b) => (a === null || b === null ? null : a + b);
const total = (xs) => (xs === null ? null : xs.reduce((t, x) => t + x, 0));

export function card(run) {
  const m = measure(run);
  if (m === null || m.open > 0) return null;
  const names = run.minds.map((x) => x.name);
  let asked = 0, lead1 = 0, all1 = 0, all2 = 0;
  for (const q of run.questions) {
    const lead = leadOf(run.rates, q.portfolio), t1 = times(get(q, 'time'), names.length);
    lead1 = add(lead1, t1 === null ? null : t1[names.indexOf(lead)]);
    all1 = add(all1, total(t1));
    const one = first(run.minds, q.outputs, lead);
    if (!one.settled && one.candidates.length > 0) { asked += names.length; all2 = add(all2, total(times(get(q, 'time2'), names.length))); }
  }
  const whole = m.n * names.length + asked, ms = (s) => (s === null ? null : Math.round(s * 1000) / 1000);
  const row = (id, right, wrong, calls, seconds) => ({ id, right, wrong, n: m.n, calls, seconds: ms(seconds) });
  return [
    row('router', m.routeRight, m.routeWrong, m.n, lead1),
    row('hindsight', m.hindRight, m.hindWrong, m.n, null),
    row('vote', m.mixRight, m.mixWrong, m.n * names.length, all1),
    row('ministry', m.keptRight, m.kept - m.keptRight, whole, add(all1, all2)),
    row('forced', m.forcedRight, m.forcedWrong, whole, add(all1, all2)),
  ];
}

const isRow = (r) => [get(r, 'right'), get(r, 'wrong'), get(r, 'n'), get(r, 'calls')].every(count) && (get(r, 'seconds') === null || time(get(r, 'seconds')));
const side = (x, y) => (x > y ? 'a' : x < y ? 'b' : 'level');      // the larger wins

export function versus(a, b) {
  if (!isRow(a) || !isRow(b) || a.n !== b.n) return null;
  const said = a.right + a.wrong, saidB = b.right + b.wrong;
  return {
    accuracy: side(a.right, b.right),                                             // right answers, of all the questions
    precision: said === 0 || saidB === 0 ? null : side(a.right * saidB, b.right * said),    // right answers, of the answers handed over
    coverage: side(said, saidB),                                                  // answers handed over, of all the questions
    score: side(a.right - a.wrong, b.right - b.wrong),                           // one point for a right answer, one off for a wrong one
    wrong: side(b.wrong, a.wrong),                                               // wrong answers handed over: the fewer wins
    calls: side(b.calls, a.calls),                                               // model calls: the fewer wins
    seconds: a.seconds === null || b.seconds === null ? null : side(b.seconds, a.seconds),   // model time: the less wins
  };
}

export default { card, versus };
