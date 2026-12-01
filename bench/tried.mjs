// bench/tried.mjs — the second round that was tried on the dev sitting and taken out before the seal.
// It is NOT part of the Secretary's rule and no claim rests on it. It is kept so that the dev sitting's record
// (data/dev.json, "tried") can be read again by anyone, with the code that held it.
//
// What it was: on a question the first round did not settle, every mind was shown the answers that had been given
// (no names, no counts, in alphabetical order) and picked one, or said the law's words for not knowing. The pick was
// kept when the Chamber bonded it and it was the lead's pick.
// What the dev sitting showed: the answers it kept were right about one time in three, and the lead changed a right
// answer to a wrong one more often than a wrong one to the right. The counts are in data/tried.json.
//
//   PROMPT_SECOND(q, cands, refusal)      the prompt of that round, word for word as it was asked
//   shown(output)                         an answer as it was listed
//   candidates(minds, outputs)            [{ word, text }] the distinct answers of round 1, in alphabetical order
//   choice(reply, candidates)             { kind: 'answer' | 'declined' | 'nothing', word }
//   second(minds, replies, cands, lead)   { hearing, leadPick, settled }
//   counts(minds, rates, questions)       the record's counts.  questions: [{ portfolio, gold, outputs, replies | null }]
import { word, testimony, hear } from '../chamber/chamber.mjs';
import { leadOf, first } from '../src/secretary.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const list = (x) => (Array.isArray(x) ? x : []);

export const LISTED = 40;                 // a listed answer was cut to this many characters

export const PROMPT_SECOND = (q, cands, refusal) => `Several AI models were each asked, alone, to complete this sentence:

${q.prompt}

Their answers, in alphabetical order:
${cands.map((c) => `- ${c.text}`).join('\n')}

Some of these answers may be wrong. Reply with the one answer from the list that correctly completes the sentence, copied exactly, and nothing else.
If you cannot tell which one is right, reply exactly: ${refusal}`;

export function shown(output) {
  const line = (typeof output === 'string' ? output : '').split(/\r?\n/).find((l) => l.trim() !== '') || '';
  return line.replace(/^[\s"'“”‘’*•-]+/u, '').replace(/[\s"'“”‘’.,;:!]+$/u, '').slice(0, LISTED).trim();
}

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

export function second(minds, replies, cands, lead) {
  const room = sworn(minds, replies).map((w) => ({ mind: w.mind, house: w.house, pick: choice(w.output, cands) }));
  const hearing = hear(room.map((w) => ({ mind: w.mind, house: w.house, output: w.pick.word })), 'house');
  const mine = room.find((w) => w.mind === lead);
  const leadPick = mine !== undefined ? mine.pick : { kind: 'nothing', word: '' };
  return { hearing, leadPick, settled: hearing.verdict === 'bonded' && hearing.answer === leadPick.word };
}

// the record's counts: how the retired round did on the questions it was held on
export function counts(minds, rates, questions) {
  const names = list(minds).map((m) => str(get(m, 'name')));
  const c = { held: 0, onList: 0, kept: 0, keptRight: 0, leadRightFirst: 0, leadRightSecond: 0, toRight: 0, toWrong: 0, leadDeclined: 0,
    picks: Object.fromEntries(names.map((n) => [n, { picked: 0, right: 0, declined: 0 }])) };
  for (const q of list(questions)) {
    if (!Array.isArray(get(q, 'replies'))) continue;
    const lead = leadOf(rates, q.portfolio), at = names.indexOf(lead), gold = word(q.gold), one = first(minds, q.outputs, lead), cands = candidates(minds, q.outputs);
    const two = second(minds, q.replies, cands, lead);
    c.held++;
    if (cands.some((x) => x.word === gold)) c.onList++;
    if (two.settled) { c.kept++; if (two.hearing.answer === gold) c.keptRight++; }
    const was = one.leadWord === gold, now = two.leadPick.kind === 'answer' ? two.leadPick.word === gold : was;      // a lead that could not tell keeps its first answer
    if (was) c.leadRightFirst++;
    if (now) c.leadRightSecond++;
    if (two.leadPick.kind === 'answer' && !was && two.leadPick.word === gold) c.toRight++;
    if (two.leadPick.kind === 'answer' && was && two.leadPick.word !== gold) c.toWrong++;
    if (two.leadPick.kind !== 'answer') c.leadDeclined++;
    names.forEach((n, i) => { const p = choice(q.replies[i], cands); if (p.kind === 'answer') { c.picks[n].picked++; if (p.word === gold) c.picks[n].right++; } else c.picks[n].declined++; });
  }
  return c;
}

export default { LISTED, PROMPT_SECOND, shown, candidates, choice, second, counts };
