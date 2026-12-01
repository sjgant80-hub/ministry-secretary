// secretary.mjs — the Secretary convenes the Ministry on one question. Pure and total: no model is called here, and
// nothing here throws on garbage. Answers are read by the Chamber's own rule (chamber/chamber.mjs, byte for byte) and
// through it by the Constitution's law (vendor/constitution/law.mjs).
//
// A mixture of experts has a router: it picks the one expert it thinks is best for a question, and hands over that
// expert's answer. The Secretary names the same expert, as the LEAD, and then does what a router does not:
//   the hearing   every mind answers alone. None sees what another says.
//   kept          the answer is KEPT when the Chamber bonds it (two houses give it, and more houses than give any
//                 other answer) AND it is the lead's own answer.
//   flagged       otherwise the Ministry says it cannot tell.
// A fact needs the lead and one more house. The lead alone cannot make one, and the room cannot make one against it.
//
// There is no second round. One was built and tried on the dev sitting: every mind was shown the answers that had
// been given and picked one. The answers it kept were right about one time in three, so it was taken out before the
// seal (CLAIMS.md, "What the dev sitting showed"; the code that held it is bench/tried.mjs).
//
//   leadOf(rates, portfolio)       → the mind with the most right answers there on the survey (of equals, the
//                                    first by name), or null.   rates: { mind: { portfolio: { asked, right } } }
//   first(minds, outputs, lead)    → { hearing, leadWord, settled }
//   rule(minds, lead, outputs)     → { kept, answer, houses, forced }
//       minds    [{ name, house }]      outputs: one text per mind, in the order of minds
//       houses   how many houses gave the kept answer (0 when nothing is kept)
//       forced   what the Ministry says when it is made to answer anyway: the answer the room bonded, with the lead
//                or against it; else the lead's own answer; '' when there is neither
import { word, testimony, hear } from '../chamber/chamber.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const list = (x) => (Array.isArray(x) ? x : []);

export function leadOf(rates, portfolio) {
  let best = null, most = -1;
  const names = rates !== null && typeof rates === 'object' && !Array.isArray(rates) ? Object.keys(rates).sort() : [];
  for (const name of names) {
    const right = get(get(get(rates, name), portfolio), 'right');
    if (Number.isInteger(right) && right > most) { best = name; most = right; }
  }
  return best;
}

export function first(minds, outputs, lead) {
  const room = list(minds).map((m, i) => ({ mind: str(get(m, 'name')), house: str(get(m, 'house')), output: list(outputs)[i] }));
  const hearing = hear(room, 'house');
  // the lead is a mind the Chamber hears: it has a name, and a house
  const mine = room.find((w) => w.mind !== '' && w.house !== '' && w.mind === lead);
  const leadWord = mine !== undefined && testimony(mine.output) === 'answer' ? word(mine.output) : '';
  return { hearing, leadWord, settled: hearing.verdict === 'bonded' && hearing.answer === leadWord };
}

export function rule(minds, lead, outputs) {
  const one = first(minds, outputs, lead), bonded = one.hearing.verdict === 'bonded';
  if (one.settled) return { kept: true, answer: one.hearing.answer, houses: one.hearing.tally[0].houses.length, forced: one.hearing.answer };
  return { kept: false, answer: null, houses: 0, forced: bonded ? one.hearing.answer : one.leadWord };
}

export default { leadOf, first, rule };
