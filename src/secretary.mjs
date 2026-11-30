// secretary.mjs — the Secretary convenes the Ministry on one question. Pure and total: no model is called here, and
// nothing here throws on garbage. Answers are read by the Chamber's own rule (chamber/chamber.mjs, byte for byte) and
// through it by the Constitution's law (vendor/constitution/law.mjs).
//
// A mixture of experts has a router: it picks the one expert it thinks is best for a question, and hands over that
// expert's answer. The Secretary names the same expert, as the LEAD, and then does what a router does not:
//   round 1   every mind answers alone. The answer is KEPT when the Chamber bonds it (two houses, and more houses
//             than any other answer) AND it is the lead's own answer.
//   round 2   otherwise the room is cross-examined: every mind is shown the answers that were given (no names, no
//             counts, in alphabetical order) and picks one, or says the law's words for not knowing. The pick is
//             KEPT when the Chamber bonds it and it is the lead's pick.
//   flagged   otherwise the Ministry says it cannot tell.
// A fact needs the lead and one more house. The lead alone cannot make one, and the room cannot make one against it.
//
//   leadOf(rates, portfolio)            → the mind with the most right answers there on the survey (of equals, the
//                                         first by name), or null.   rates: { mind: { portfolio: { asked, right } } }
//   shown(output)                       → an answer as it is listed in the second round
//   candidates(minds, outputs)          → [{ word, text }] the distinct answers of round 1, in alphabetical order
//   choice(reply, candidates)           → { kind: 'answer' | 'declined' | 'nothing', word }
//   first(minds, outputs, lead)         → { hearing, leadWord, settled, candidates }
//   second(minds, replies, cands, lead) → { hearing, leadPick, settled }
//   rule(minds, lead, outputs, replies) → { kept, round, answer, forced, open }
//       minds    [{ name, house }]      outputs, replies: one text per mind, in the order of minds
//       replies  the second-round replies, or null when no second round has been held
//       forced   what the Ministry says when it is made to answer anyway: the kept answer; else the lead's pick in
//                round 2; else the lead's own first answer; '' when the lead said nothing
//       open     true when the question needs a second round that has not been held
import { word, testimony, hear } from '../chamber/chamber.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const list = (x) => (Array.isArray(x) ? x : []);

export const LISTED = 40;                 // a listed answer is cut to this many characters

export function leadOf(rates, portfolio) {
  let best = null, most = -1;
  const names = rates !== null && typeof rates === 'object' && !Array.isArray(rates) ? Object.keys(rates).sort() : [];
  for (const name of names) {
    const right = get(get(get(rates, name), portfolio), 'right');
    if (Number.isInteger(right) && right > most) { best = name; most = right; }
  }
  return best;
}

export function shown(output) {
  const line = (typeof output === 'string' ? output : '').split(/\r?\n/).find((l) => l.trim() !== '') || '';
  return line.replace(/^[\s"'“”‘’*•-]+/u, '').replace(/[\s"'“”‘’.,;:!]+$/u, '').slice(0, LISTED).trim();
}

// the minds the Chamber would hear, each with its text: named, of a named house, and heard once
function sworn(minds, texts) {
  const out = [], heard = new Set();
  for (const [i, m] of list(minds).entries()) {
    const mind = str(get(m, 'name')), house = str(get(m, 'house'));
    if (mind === '' || house === '' || heard.has(mind)) continue;
    heard.add(mind);
    out.push({ mind, house, output: list(texts)[i] });
  }
  return out;
}

export function candidates(minds, outputs) {
  const by = new Map();
  for (const w of sworn(minds, outputs)) {
    if (testimony(w.output) !== 'answer') continue;
    const said = word(w.output);
    by.set(said, [...(by.get(said) || []), shown(w.output)]);
  }
  // one line for each answer: its shortest wording (of equals, the first in alphabetical order); lines in alphabetical order
  const rows = new Map();
  for (const [said, texts] of by) {
    const text = texts.sort().sort((a, b) => a.length - b.length)[0];
    rows.set(`${text}\u0000${said}`, { word: said, text });
  }
  return [...rows.keys()].sort().map((k) => rows.get(k));
}

export function choice(reply, cands) {
  if (testimony(reply) === 'declined') return { kind: 'declined', word: '' };
  const said = word(reply);
  return said !== '' && list(cands).some((c) => get(c, 'word') === said) ? { kind: 'answer', word: said } : { kind: 'nothing', word: '' };
}

export function first(minds, outputs, lead) {
  const room = sworn(minds, outputs), hearing = hear(room, 'house');
  const mine = room.find((w) => w.mind === lead);
  const leadWord = mine !== undefined && testimony(mine.output) === 'answer' ? word(mine.output) : '';
  return { hearing, leadWord, settled: hearing.verdict === 'bonded' && hearing.answer === leadWord, candidates: candidates(minds, outputs) };
}

export function second(minds, replies, cands, lead) {
  const room = sworn(minds, replies).map((w) => ({ mind: w.mind, house: w.house, pick: choice(w.output, cands) }));
  const hearing = hear(room.map((w) => ({ mind: w.mind, house: w.house, output: w.pick.word })), 'house');
  const mine = room.find((w) => w.mind === lead);
  const leadPick = mine !== undefined ? mine.pick : { kind: 'nothing', word: '' };
  return { hearing, leadPick, settled: hearing.verdict === 'bonded' && hearing.answer === leadPick.word };
}

export function rule(minds, lead, outputs, replies) {
  const one = first(minds, outputs, lead);
  if (one.settled) return { kept: true, round: 1, answer: one.hearing.answer, forced: one.hearing.answer, open: false };
  if (!Array.isArray(replies)) return { kept: false, round: 0, answer: null, forced: one.leadWord, open: true };
  const two = second(minds, replies, one.candidates, lead);
  if (two.settled) return { kept: true, round: 2, answer: two.hearing.answer, forced: two.hearing.answer, open: false };
  return { kept: false, round: 0, answer: null, forced: two.leadPick.kind === 'answer' ? two.leadPick.word : one.leadWord, open: false };
}

export default { LISTED, leadOf, shown, candidates, choice, first, second, rule };
