// cell.mjs — this build's three answers for the estate genome's birth check (seed.json, genome/).
//
// judge  a record of one ruling { minds, lead, outputs, replies, claim: { kept, answer } }: verified when the
//        Secretary's rule, run again on the same answers, keeps or flags as the record claims, with the same answer;
//        unverified when it does not; refused when what is given is not a whole record of a ruling.
// lane   in lane when what is given is such a record: minds (at least one with a name and a house), a named lead, a
//        text for each first answer, the second round's texts or null, and a claim that says kept or not.
// health the repository cannot see its page's visitors or callers from inside it, so it says so.
import { rule } from '../src/secretary.mjs';

const text = (x) => typeof x === 'string' && x.trim() !== '';
const texts = (x) => Array.isArray(x) && x.every((o) => typeof o === 'string');
const isRuling = (x) => Array.isArray(x?.minds) && x.minds.some((m) => text(m?.name) && text(m?.house)) && text(x?.lead) && texts(x?.outputs)
  && (x?.replies === null || texts(x?.replies)) && typeof x?.claim?.kept === 'boolean';

export async function judge(input) {
  if (!isRuling(input)) return 'refused';
  const again = rule(input.minds, input.lead, input.outputs, input.replies);
  if (again.open) return 'refused';                      // a second round that was needed and never held: not a whole record
  return again.kept === input.claim.kept && again.answer === (input.claim.answer ?? null) ? 'verified' : 'unverified';
}

export async function inLane(input) {
  return isRuling(input);
}

export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
