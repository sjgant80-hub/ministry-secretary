// chamber.mjs — the Chamber's rule. Minds answer apart, before any sees another's answer. An answer is kept only
// when two houses give it. Everything else is flagged or let go, however sure the mind that gave it.
//
//   word(output)           → the answer as the law reads it: the first word of the first line, or '' when there is none
//   testimony(output)      → 'answer' | 'declined' | 'nothing'
//   hear(witnesses, by)    → { verdict, answer, tally: [{ word, houses, minds }] }
//       witnesses  [{ mind, house, output }]: each mind once, with what it said on its own
//       by         'house' (the rule), or 'mind' (every mind counted as a house of its own: kept for comparison only)
//       verdict    'bonded'     one answer is given by more houses than any other answer, and by at least two
//                  'split'      two or more different answers were given, and none is bonded: flagged
//                  'dissolved'  one answer only was given, and only one house gave it: nobody backs it
//                  'silent'     no witness gave an answer
//       answer     the bonded word; null for every other verdict
//
// A house is every mind made from the same weights. Minds of one house saying the same thing are one voice.
// Answers are read by the Constitution's own rule (vendor/constitution/law.mjs), which this file does not change.
// Pure and total: nothing here throws on any input.
import { read } from '../vendor/constitution/law.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const list = (x) => (Array.isArray(x) ? x : []);
// the law's own way of flattening a line: lower case, punctuation to spaces, one space between words
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean).join(' ');

export const QUORUM = 2;                  // the fewest houses that must give an answer for it to be kept
export const VERDICTS = ['bonded', 'split', 'dissolved', 'silent'];

export function word(output) {
  return norm((typeof output === 'string' ? output : '').split(/\r?\n/).find((l) => l.trim() !== '') || '').split(' ')[0];
}

export function testimony(output) {
  if (read(output, '') === 'declined') return 'declined';
  return word(output) === '' ? 'nothing' : 'answer';
}

export function hear(witnesses, by) {
  const voices = new Map(), heard = new Set();
  for (const w of list(witnesses)) {
    const mind = str(get(w, 'mind')), house = by === 'mind' ? mind : str(get(w, 'house')), output = get(w, 'output');
    if (mind === '' || house === '' || heard.has(mind)) continue;          // no name or no house: no voice; a mind speaks once
    heard.add(mind);
    if (testimony(output) !== 'answer') continue;
    const said = word(output), voice = voices.get(said) || { word: said, houses: new Set(), minds: [] };
    voice.houses.add(house); voice.minds.push(mind); voices.set(said, voice);
  }
  // the answers in alphabetical order, then the ones with the most houses first (equals stay in alphabetical order)
  const tally = [...voices.keys()].sort().map((k) => voices.get(k)).map((v) => ({ word: v.word, houses: [...v.houses].sort(), minds: v.minds.sort() }))
    .sort((a, b) => b.houses.length - a.houses.length);
  if (tally.length === 0) return { verdict: 'silent', answer: null, tally };
  const first = tally[0].houses.length, next = tally.length > 1 ? tally[1].houses.length : 0;
  if (first >= QUORUM && first > next) return { verdict: 'bonded', answer: tally[0].word, tally };
  return { verdict: tally.length > 1 ? 'split' : 'dissolved', answer: null, tally };
}

export default { QUORUM, VERDICTS, word, testimony, hear };
