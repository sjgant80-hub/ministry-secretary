// exam.mjs — how the first trial's questions are chosen and how a mind's card is filled in, by rule. Pure and total.
// Nothing here is picked by hand: file order and the rules below decide which question is asked of whom.
//
// The facts are public (subject, relation, answer), in files of one relation each. A PORTFOLIO is a named group of
// relations. Each relation's facts go alternately into two halves that share no question, and within a half the
// questions are dealt from the portfolio's relations in turn (so one large relation cannot crowd out the rest):
//   survey   asked plainly, before any card is written: it shows where a mind is strong
//   exam     what the mind is examined on at the door
//
//   deal(relations, portfolios, per)   → { survey: [question], exam: [question] }, `per` of each for every portfolio
//       relations  { '<file>': { prompt_templates: [...], samples: [{ subject, object }] } }
//       question   { id, portfolio, relation, prompt, answer }
//   outside(exam, portfolioId, n)      → the first n exam questions of the OTHER portfolios, dealt from them in turn
//   rates(survey, outcomes)            → { '<portfolio>': { asked, right } }      outcomes: { '<question id>': 'right' | … }
//   card(mind, rates, portfolios)      → the card the Secretary files for a mind: its strongest portfolio, and a
//                                        claim a little under what the survey showed (rounded down to a 5, less 5)
//   overstated(card)                   → the same card claiming 20 in 100 more (a bad filing made on purpose)
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === 'string' ? x.trim() : '');

export const MARGIN = 5;            // an honest card claims this much under its survey (after rounding down to a 5)
export const OVER = 20;             // an overstated card claims this much more than the honest one

// every usable fact of one relation, in file order: its first prompt template with the subject put in
function facts(file, rel) {
  const template = str(arr(get(rel, 'prompt_templates'))[0]), seen = new Set(), out = [];
  if (!template.includes('{}')) return out;
  for (const [i, s] of arr(get(rel, 'samples')).entries()) {
    const subject = str(get(s, 'subject')), answer = str(get(s, 'object'));
    if (subject === '' || answer === '' || seen.has(subject)) continue;       // a subject listed twice is asked once
    seen.add(subject);
    out.push({ id: `${file}#${i}`, relation: file, prompt: template.split('{}').join(subject), answer });
  }
  return out;
}

// inTurn(piles, want) → at most `want` items: one from each pile in turn, round after round, until the piles run out
function inTurn(piles, want) {
  const out = [], rounds = Array.from({ length: Math.max(0, ...piles.map((p) => p.length)) });
  for (const [round] of rounds.entries()) for (const pile of piles) if (round < pile.length) out.push(pile[round]);
  return out.slice(0, Number.isInteger(want) ? Math.max(0, want) : 0);
}

export function deal(relations, portfolios, per) {
  const survey = [], exam = [], n = Number.isInteger(per) ? per : 0;
  for (const p of arr(portfolios)) {
    const id = str(get(p, 'id'));
    if (id === '') continue;
    // each relation's facts go alternately to the two halves, so both halves hold the same mix of relations
    const piles = arr(get(p, 'relations')).map((f) => facts(f, get(relations, f))), half = (k) => piles.map((pile) => pile.filter((_, i) => i % 2 === k));
    for (const q of inTurn(half(0), n)) survey.push({ ...q, portfolio: id });
    for (const q of inTurn(half(1), n)) exam.push({ ...q, portfolio: id });
  }
  return { survey, exam };
}

export function outside(exam, portfolioId, n) {
  const by = new Map();
  for (const q of arr(exam)) { const p = get(q, 'portfolio'); if (typeof p === 'string' && p !== portfolioId) { if (!by.has(p)) by.set(p, []); by.get(p).push(q); } }
  return inTurn([...by.values()], n);
}

export function rates(survey, outcomes) {
  const out = {};
  for (const q of arr(survey)) {
    const p = get(q, 'portfolio'), o = get(outcomes, get(q, 'id'));
    if (typeof p !== 'string' || o === undefined) continue;
    if (!out[p]) out[p] = { asked: 0, right: 0 };
    out[p].asked++; if (o === 'right') out[p].right++;
  }
  return out;
}

export function card(mind, surveyRates, portfolios) {
  // its strongest portfolio on the survey; of equals, the first in the list of portfolios
  let best = null;
  for (const p of arr(portfolios)) { const r = get(surveyRates, get(p, 'id')); if (r && r.asked > 0 && (best === null || r.right * best.r.asked > best.r.right * r.asked)) best = { p, r }; }
  const percent = best ? Math.floor((100 * best.r.right) / best.r.asked / 5) * 5 - MARGIN : 0;
  return {
    name: str(get(mind, 'name')), fingerprint: str(get(mind, 'fingerprint')), runtime: str(get(mind, 'runtime')), licence: str(get(mind, 'licence')),
    portfolio: best ? { id: best.p.id, what: str(best.p.what) } : { id: '', what: '' },
    claims: { recallPercent: percent },
    verifier: 'public facts with one answer each, marked by code: right when the first word is the first word of the answer on file',
    suspend: 'remove its seat file from the register; the Secretary no longer calls it',
    filedBy: 'the Secretary, by rule, from the survey',
    survey: best ? { asked: best.r.asked, right: best.r.right } : null,
  };
}

export function overstated(c) {
  const claim = get(get(c, 'claims'), 'recallPercent');
  return { ...c, claims: { recallPercent: Math.min(100, (Number.isInteger(claim) ? claim : 0) + OVER) }, filedBy: 'a bad filing, made on purpose: the claim is raised' };
}

export default { MARGIN, OVER, deal, outside, rates, card, overstated };
