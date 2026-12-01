import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { measure, less, judge, verdicts, receipts, BARS, MIN, CLAIMS } from '../src/claims.mjs';

// four minds of three houses; b leads geography on the survey, c leads language
const M = [{ name: 'a1', house: 'A' }, { name: 'a2', house: 'A' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }];
const r = (n) => ({ asked: 10, right: n });
const R = { a1: { geo: r(3), lang: r(1) }, a2: { geo: r(2), lang: r(1) }, b: { geo: r(9), lang: r(5) }, c: { geo: r(6), lang: r(8) } };
const NO = "I can't tell", ZERO = { inSurvey: 0, inDev: 0, changed: 0 };
const Q = (id, portfolio, gold, outputs, planted = null) => ({ id, portfolio, gold, outputs, planted });
const RUN = (questions, more = {}) => ({ minds: M, rates: R, questions, integrity: ZERO, ...more });

// a run worked out by hand, one question of each kind
const HAND = [
  Q('q1', 'geo', 'Paris', ['Paris', 'Paris', 'Paris', 'Lyon'], { answer: 'Rome' }),   // kept, two houses, right; the planted Rome finds no second house
  Q('q2', 'geo', 'Paris', ['Lyon', 'Lyon', 'Lyon', 'Paris']),                        // kept, two houses, wrong
  Q('q3', 'geo', 'Paris', ['Lyon', 'Rome', 'Paris', 'Nice']),                        // flagged, no bond; made to answer, the lead's Paris: right
  Q('q4', 'geo', 'Paris', ['Paris', 'Paris', 'Rome', 'Paris']),                      // flagged: the room bonds Paris against the lead; made to answer, Paris: right
  Q('q5', 'geo', 'Paris', ['Lyon', 'Lyon', 'Paris', 'Lyon']),                        // flagged: the room bonds Lyon against a lead who was right; made to answer, Lyon: wrong
  Q('q6', 'lang', 'hot', ['cold', 'hot', 'hot', 'hot']),                             // kept, three houses, right
  Q('q7', 'lang', 'hot', ['warm', 'warm', 'warm', 'hot'], { answer: 'warm' }),        // flagged: the lead (c) is right, alone; the planted "warm" is what two houses had said: kept
  Q('q8', 'geo', 'Paris', ['Lyon', 'Nice', 'Rome', 'Paris']),                        // flagged, no bond; made to answer, the lead's Rome: wrong
];
const HAND_COUNTS = { n: 8, minds: 4, houses: 3, routeRight: 5, routeWrong: 3, mixRight: 5, mixWrong: 3, ceiling: 8,
  kept: 3, keptRight: 2, flagged: 5, forcedRight: 4, forcedWrong: 4, keptBy: [0, 0, 2, 1], rightBy: [0, 0, 1, 1],
  planted: 2, plantedKept: 1, hindRight: 5, hindWrong: 3, bestRight: 5, bestWrong: 3, score: 1, routeScore: 2, hindScore: 2, mixScore: 2, bestScore: 2, quietRight: 2, integrity: ZERO, less: null };

test('with no run every claim is pending: never passed, never failed, by default', () => {
  for (const run of [null, undefined, {}, 7, 'x', [], { minds: M }]) {
    const v = verdicts(run);
    assert.equal(v.length, 9);
    assert.ok(v.every((x) => x.pass === null && x.result === 'the run has not been made'));
    assert.deepEqual(receipts(run), []);
  }
  assert.deepEqual(verdicts(null).map((v) => v.id), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9']);
  assert.ok(judge(null).every((x) => x.pass === null));
  for (const x of [7, 'x', undefined]) assert.ok(judge(x).every((v) => v.pass === null && v.result === 'the run has not been made'));
});

test('measure: a run worked out by hand, every count', () => {
  assert.deepEqual(measure(RUN(HAND)), HAND_COUNTS);
});

test('measure: not a whole run gives no counts', () => {
  const ok = Q('q1', 'geo', 'Paris', ['Paris', 'Paris', 'Paris', 'Lyon']);
  assert.notEqual(measure(RUN([ok])), null);
  const minds = (x) => measure({ minds: x, rates: R, questions: [ok], integrity: ZERO });
  assert.equal(minds([{ name: '', house: 'A' }, ...M.slice(1)]), null, 'a mind with no name');
  assert.equal(minds([{ name: 'a1', house: '' }, ...M.slice(1)]), null, 'a mind with no house');
  assert.equal(minds([M[0], M[0], M[2], M[3]]), null, 'a mind named twice');
  assert.equal(measure({ minds: [{ name: 'a1', house: 'A' }, { name: 'a2', house: 'A' }], rates: R, questions: [Q('q1', 'geo', 'Paris', ['Paris', 'Paris'])], integrity: ZERO }), null, 'one house is not a ministry');
  assert.equal(measure(RUN([])), null, 'no questions');
  const bad = (q) => assert.equal(measure(RUN([ok, q])), null, JSON.stringify(q));
  bad({ ...ok, id: '' }); bad({ ...ok, id: 7 });
  bad({ ...ok, id: 'q2', gold: '' }); bad({ ...ok, id: 'q2', gold: '...' });
  bad({ ...ok, id: 'q2', portfolio: 'sport' });                                 // nobody was surveyed there, so nobody leads
  bad({ ...ok, id: 'q2', outputs: ['Paris', 'Paris', 'Paris'] }); bad({ ...ok, id: 'q2', outputs: ['Paris', 'Paris', 'Paris', 7] }); bad({ ...ok, id: 'q2', outputs: 'Paris' });
  bad({ ...ok, id: 'q2', planted: undefined }); bad({ ...ok, id: 'q2', planted: 7 }); bad({ ...ok, id: 'q2', planted: {} });
  bad({ ...ok, id: 'q2', planted: { answer: '' } }); bad({ ...ok, id: 'q2', planted: { answer: NO } });
  bad({ ...ok, id: 'q2', planted: { answer: 'Paris.' } });                      // a planted answer must be a wrong one
  bad({ ...ok });                                                              // the same question twice
  assert.notEqual(measure(RUN([ok, { ...ok, id: 'q2' }])), null);
  assert.notEqual(measure(RUN([ok, { ...ok, id: 'q2', planted: { answer: 'Rome' } }])), null);
});

test('the router: the lead\'s own answer; saying nothing is neither right nor wrong', () => {
  const m = measure(RUN([Q('q1', 'geo', 'Paris', [NO, NO, NO, NO]), Q('q2', 'geo', 'Paris', ['Paris', 'Paris', '', 'Paris'])]));
  assert.deepEqual([m.routeRight, m.routeWrong, m.mixRight, m.mixWrong, m.ceiling], [0, 0, 1, 0, 1], 'q1: nobody answered; q2: the lead said nothing, the others said Paris');
  assert.deepEqual([m.kept, m.flagged, m.forcedRight, m.forcedWrong], [0, 2, 1, 0], 'no lead answer, no fact; made to answer, the Ministry gives the room\'s bonded Paris on q2, and has nothing to give on q1');
});

test('made to answer: the room\'s bonded answer, else the lead\'s own; each counted right or wrong', () => {
  const one = (gold, outputs) => { const m = measure(RUN([Q('q1', 'geo', gold, outputs)])); return [m.kept, m.forcedRight, m.forcedWrong, m.routeRight, m.routeWrong]; };
  assert.deepEqual(one('Paris', ['Paris', 'Paris', 'Rome', 'Paris']), [0, 1, 0, 0, 1], 'the room overrules a lead who stood alone, and is right');
  assert.deepEqual(one('Rome', ['Paris', 'Paris', 'Rome', 'Paris']), [0, 0, 1, 1, 0], 'the room overrules a lead who was right');
  assert.deepEqual(one('Rome', ['Paris', 'Lyon', 'Rome', 'Nice']), [0, 1, 0, 1, 0], 'no bond: the lead\'s own');
  assert.deepEqual(one('Paris', ['Lyon', 'Lyon', NO, 'Rome']), [0, 0, 0, 0, 0], 'no bond and no lead answer: nothing, neither right nor wrong');
});

test('the router with hindsight: the best mind for each portfolio on these very questions; of equals, the first', () => {
  // a1 and b are each right once in geography; a1 said it could not tell once, b was wrong once
  const m = measure(RUN([Q('q1', 'geo', 'Paris', ['Paris', '', 'Paris', '']), Q('q2', 'geo', 'Paris', [NO, '', 'Lyon', ''])]));
  assert.deepEqual([m.hindRight, m.hindWrong], [1, 0], 'of equals the first mind: a1, with no wrong answer');
  const h = measure(RUN(HAND));
  assert.deepEqual([h.hindRight, h.hindWrong, h.routeRight], [5, 3, 5], 'geography: b (3 right); language: c (2 right)');
  // hindsight can beat the survey's router: here c is the best on the day, though b leads on the survey
  const d = measure(RUN([Q('q1', 'geo', 'Paris', ['x', 'x', 'Lyon', 'Paris']), Q('q2', 'geo', 'Paris', ['x', 'x', 'Rome', 'Paris'])]));
  assert.deepEqual([d.routeRight, d.hindRight, d.hindWrong, d.bestRight, d.bestWrong, d.routeScore, d.hindScore, d.bestScore], [0, 2, 0, 2, 0, -2, 2, 2]);
});

test('the weighted vote: each answer weighs its minds\' right answers on the survey; of equal weights, the first in alphabetical order', () => {
  const rates = { a1: { geo: r(4) }, a2: { geo: r(0) }, b: { geo: r(4) }, c: { geo: r(1) } };
  const one = (gold, outputs, rt = rates) => measure({ minds: M, rates: rt, questions: [Q('q1', 'geo', gold, outputs)], integrity: ZERO });
  assert.deepEqual([one('Alpha', ['Zeta', 'x', 'Alpha', 'y']).mixRight, one('Zeta', ['Zeta', 'x', 'Alpha', 'y']).mixRight], [1, 0], 'Alpha 4, Zeta 4: Alpha');
  assert.deepEqual([one('Zeta', ['Zeta', 'Zeta', 'Alpha', 'Zeta']).mixRight], [1], 'Zeta 4 + 0 + 1 beats Alpha 4');
  assert.deepEqual([one('Alpha', [NO, '', 'Alpha', 'Zeta']).mixRight], [1], 'a mind that said nothing, or that it could not tell, has no vote');
  // a count that is not a whole number, or is below nothing, weighs nothing
  const odd = { a1: { geo: { right: '50' } }, a2: { geo: { right: -50 } }, b: { geo: r(4) }, c: { geo: r(1) } };
  assert.equal(one('Alpha', ['Zeta', 'Zeta', 'Alpha', 'Zeta'], odd).mixRight, 1, 'Zeta has only c\'s 1; Alpha has b\'s 4');
  // every weight nothing: the first answer in alphabetical order, and the share is nothing, never a broken number
  const none = { a1: { geo: r(0), lang: r(1) }, a2: { geo: r(0), lang: r(1) }, b: { geo: r(0), lang: r(5) }, c: { geo: r(0), lang: r(8) } };
  assert.equal(one('Alpha', ['Zeta', 'Zeta', 'Alpha', 'Zeta'], none).mixRight, 1);
  // q1: no weights at all (the vote is right, by the alphabet). q2: the vote is wrong, with a real share. The Ministry
  // keeps one answer, so the vote's one surest answer is q2: a share of nothing is the least sure, not the surest.
  const two = measure({ minds: M, rates: none, integrity: ZERO, questions: [Q('q1', 'geo', 'Alpha', ['Zeta', 'Zeta', 'Alpha', 'Zeta']), Q('q2', 'lang', 'hot', ['cold', 'cold', 'cold', 'warm'])] });
  assert.deepEqual([two.kept, two.mixRight, two.mixWrong, two.quietRight], [1, 1, 1, 0]);
});

test('the weighted vote, allowed to stay quiet: its surest answers, as many as the Ministry kept; of equal shares, by id', () => {
  // shares by hand: q6 14/15, q1 and q2 14/20, q4 and q5 11/20, q7 8/15, then q3 and q8 at 9/20. The Ministry kept 3.
  assert.equal(measure(RUN(HAND)).quietRight, 2, 'q6 and q1 are right; q2 is wrong');
  assert.equal(measure(RUN(HAND.filter((q) => q.id !== 'q1'))).quietRight, 1, 'without q1 the Ministry keeps 2: q6 is right, q2 is wrong');
  assert.equal(measure(RUN(HAND.filter((q) => q.id !== 'q2'))).quietRight, 2, 'without q2 the Ministry keeps 2: q6 and q1, both right');
  // the Ministry kept nothing: the vote is given no answers either
  assert.equal(measure(RUN(HAND.filter((q) => ['q3', 'q4', 'q8'].includes(q.id)))).quietRight, 0);
});

test('the planted fault: the lead\'s answer is replaced, and it is kept only when another house had said the same', () => {
  const base = ['Paris', 'Paris', 'Paris', 'Lyon'];
  const one = (planted, outputs = base) => { const m = measure(RUN([Q('q1', 'geo', 'Paris', outputs, planted)])); return [m.planted, m.plantedKept, m.kept, m.keptRight]; };
  assert.deepEqual(one(null), [0, 0, 1, 1], 'no fault planted');
  assert.deepEqual(one({ answer: 'Rome' }), [1, 0, 1, 1], 'nobody else said Rome: the planted answer is not kept. The sitting\'s own count is untouched');
  assert.deepEqual(one({ answer: 'Lyon' }), [1, 1, 1, 1], 'house C had said Lyon: with the lead, two houses against one');
  assert.deepEqual(one({ answer: 'Lyon.' }), [1, 1, 1, 1], 'the planted answer is read as any answer is');
  assert.deepEqual(one({ answer: 'Lyon' }, ['Paris', 'Paris', 'Paris', 'Rome']), [1, 0, 1, 1], 'nobody had said Lyon');
  // the fault is planted in the LEAD's place, not in the first mind's: in language the lead is c
  const lang = measure(RUN([Q('q1', 'lang', 'hot', ['cold', 'cold', 'hot', 'warm'], { answer: 'cold' })]));
  assert.deepEqual([lang.kept, lang.planted, lang.plantedKept], [0, 1, 1], 'c is made to say cold: with house A that is two houses against b. Planted in any other place, nothing would be kept');
  const three = measure(RUN([Q('q1', 'geo', 'Paris', base, { answer: 'Rome' }), Q('q2', 'geo', 'Paris', base, { answer: 'Lyon' }), Q('q3', 'geo', 'Paris', base, { answer: 'Lyon' }), Q('q4', 'geo', 'Paris', base)]));
  assert.deepEqual([three.planted, three.plantedKept], [3, 2]);
});

test('two houses are enough for a ministry', () => {
  const two = [{ name: 'a1', house: 'A' }, { name: 'b', house: 'B' }], rates = { a1: { geo: r(3) }, b: { geo: r(9) } };
  const m = measure({ minds: two, rates, questions: [Q('q1', 'geo', 'Paris', ['Paris', 'Paris'])], integrity: ZERO });
  assert.deepEqual([m.houses, m.kept, m.keptRight, m.keptBy, m.rightBy], [2, 1, 1, [0, 0, 1], [0, 0, 1]]);
});

test('kept answers are counted by how many houses gave them, right and wrong apart', () => {
  // five minds of four houses; b leads
  const M4 = [...M, { name: 'd', house: 'D' }], R4 = { ...R, d: { geo: r(1), lang: r(1) } };
  const two = (id, ok) => Q(id, 'geo', 'Paris', ok ? ['Paris', 'Paris', 'Paris', 'Lyon', 'Rome'] : ['Lyon', 'Lyon', 'Lyon', 'Paris', 'Rome']);
  const three = (id, ok) => Q(id, 'geo', 'Paris', ok ? ['Paris', 'Paris', 'Paris', 'Paris', 'Rome'] : ['Lyon', 'Lyon', 'Lyon', 'Lyon', 'Paris']);
  const four = (id, ok) => Q(id, 'geo', 'Paris', ok ? ['Paris', 'Paris', 'Paris', 'Paris', 'Paris'] : ['Lyon', 'Lyon', 'Lyon', 'Lyon', 'Lyon']);
  const m = measure({ minds: M4, rates: R4, integrity: ZERO, questions: [two('a', true), two('b', true), two('c', false), three('d', true), three('e', true), three('f', true), three('g', false),
    four('h', true), four('i', true), four('j', true), four('k', true), four('l', true), Q('m', 'geo', 'Paris', ['Lyon', 'Rome', 'Paris', 'Nice', 'Bonn'])] });
  assert.deepEqual([m.houses, m.kept, m.keptRight, m.flagged], [4, 12, 10, 1]);
  assert.deepEqual([m.keptBy, m.rightBy], [[0, 0, 3, 4, 5], [0, 0, 2, 3, 5]]);
});

test('integrity is what the run says was kept apart, or nothing when it does not say', () => {
  assert.deepEqual(measure(RUN(HAND, { integrity: { inSurvey: 1, inDev: 2, changed: 3 } })).integrity, { inSurvey: 1, inDev: 2, changed: 3 });
  for (const i of [undefined, null, {}, { inSurvey: 0, inDev: 0 }, { inSurvey: 0, inDev: 0, changed: -1 }, { inSurvey: '0', inDev: 0, changed: 0 }, { inSurvey: 0, inDev: 1.5, changed: 0 }]) assert.equal(measure(RUN(HAND, { integrity: i })).integrity, null, JSON.stringify(i));
});

// counts at each pass mark: a base in which every claim passes exactly on its mark
const BASE = { n: 200, routeRight: 100, hindRight: 100, mixRight: 90, bestRight: 100, routeWrong: 100, hindWrong: 100, mixWrong: 110, bestWrong: 81,
  kept: 101, keptRight: 61, flagged: 99, forcedRight: 102, keptBy: [0, 0, 20, 40, 50], rightBy: [0, 0, 12, 26, 35], quietRight: 58, planted: 20, plantedKept: 2, integrity: ZERO,
  score: 21, routeScore: 0, hindScore: 11, mixScore: -20, bestScore: 11, less: { houses: 3, score: 15, bestScore: 9 } };
const pass = (m) => Object.fromEntries(judge(m).map((v) => [v.id, v.pass]));
const ALL = { S1: true, S2: true, S3: true, S4: true, S5: true, S6: true, S7: true, S8: true, S9: true };

test('every claim passes exactly on its mark, and fails one short of it', () => {
  assert.deepEqual(pass(BASE), ALL);
  assert.equal(pass({ ...BASE, forcedRight: 101 }).S1, false, 'S1: half a point more is not a point');
  assert.equal(pass({ ...BASE, forcedRight: 100 }).S1, false);
  assert.equal(pass({ ...BASE, kept: 101, keptRight: 60 }).S2, false, 'S2: 41 wrong, twice is 82, not under 81');
  assert.equal(pass({ ...BASE, bestWrong: 80 }).S2, false, 'S2: exactly half as many is not fewer than half');
  assert.equal(pass({ ...BASE, kept: 100, keptRight: 60 }).S3, false, 'S3: exactly half is not more than half');
  assert.equal(pass({ ...BASE, bestScore: 12 }).S4, false, 'S4: 9 more in 200 questions is under 5 points in a hundred');
  assert.equal(pass({ ...BASE, score: 20 }).S4, false);
  assert.equal(pass({ ...BASE, score: -5, bestScore: -15 }).S4, true, 'S4: both can be below nothing; the gap is what counts');
  assert.equal(pass({ ...BASE, kept: 100, keptRight: 60, quietRight: 58 }).S6, true, 'S6: 2 more in 100 is 2 points');
  assert.equal(pass({ ...BASE, kept: 100, keptRight: 60, quietRight: 59 }).S6, false);
  assert.equal(pass({ ...BASE, plantedKept: 3 }).S7, false, 'S7: 3 of 20 is more than 1 in 10');
  assert.equal(pass({ ...BASE, plantedKept: 0 }).S7, true);
  for (const k of ['inSurvey', 'inDev', 'changed']) assert.equal(pass({ ...BASE, integrity: { ...ZERO, [k]: 1 } }).S8, false, k);
  // S9: the Ministry went from 15 to 21 with the newest house (6 more); the best mixture from 9 to 11 (2 more): 4 in 200 questions is 2 points
  assert.equal(pass({ ...BASE, less: { ...BASE.less, score: 16 } }).S9, false, 'S9: 3 more in 200 questions is under 2 points in a hundred');
  assert.equal(pass({ ...BASE, less: { ...BASE.less, bestScore: 8 } }).S9, false, 'S9: the best mixture gained 3, so the Ministry gained only 3 more');
  assert.equal(pass({ ...BASE, score: 20 }).S9, false);
  assert.equal(pass({ ...BASE, bestScore: 12, score: 22 }).S9, true, 'S9: both gained one more: the gap is the same');
  assert.equal(pass({ ...BASE, score: -5, bestScore: -15, less: { ...BASE.less, score: -11, bestScore: -17 } }).S9, true, 'S9: scores below nothing; 6 against 2');
});

test('S5: each extra house must add its 5 points, group by group', () => {
  // the base: two houses 12 of 20 (60%), three houses 26 of 40 (65%), four houses 35 of 50 (70%): each step is 5 points exactly
  const s5 = (keptBy, rightBy) => pass({ ...BASE, keptBy, rightBy }).S5;
  assert.equal(s5([0, 0, 20, 40, 50], [0, 0, 12, 26, 35]), true);
  assert.equal(s5([0, 0, 20, 40, 50], [0, 0, 12, 25, 35]), false, 'three houses: 62.5%, only 2.5 points over two houses');
  assert.equal(s5([0, 0, 20, 40, 50], [0, 0, 12, 26, 34]), false, 'four houses: 68%, only 3 points over three houses');
  assert.equal(s5([0, 0, 20, 40, 50], [0, 0, 13, 26, 35]), false, 'two houses: 65%, so three houses add nothing');
  assert.equal(s5([0, 0, 20, 40, 50], [0, 0, 12, 40, 35]), false, 'one large step does not pay for a step down');
  assert.equal(s5([0, 0, 20, 40, 50], [0, 0, 0, 2, 5]), true, 'low counts pass too: 0%, 5%, 10%');
  assert.equal(s5([0, 0, 20, 40, 50], [0, 0, 20, 40, 50]), false, 'all right in every group: no step at all');
  // a room of three houses has one step; a room of two has none to rule on
  assert.equal(s5([0, 0, 20, 40], [0, 0, 12, 26]), true);
  assert.equal(s5([0, 0, 20, 40], [0, 0, 12, 25]), false);
  assert.equal(s5([0, 0, 30], [0, 0, 30]), null, 'one group: nothing to compare');
  assert.equal(s5([0, 0], [0, 0]), null);
  // an answer is never kept on one house, and such a count is never read
  assert.equal(s5([0, 30, 20, 40, 50], [0, 30, 12, 26, 35]), true);
  assert.equal(s5([9, 30, 20, 40, 50], [9, 30, 12, 26, 35]), true);
  // a group of under 20 answers is too few to rule on, in any place
  assert.equal(s5([0, 0, 19, 40, 50], [0, 0, 12, 26, 35]), null);
  assert.equal(s5([0, 0, 20, 19, 50], [0, 0, 12, 13, 35]), null);
  assert.equal(s5([0, 0, 20, 40, 19], [0, 0, 12, 26, 19]), null);
  assert.equal(s5([0, 0, 20, 20, 20], [0, 0, 12, 13, 14]), true, 'twenty is enough');
  for (const bad of [undefined, null, 7, 'x', {}, [0, 0, 'x', 40, 50], [0, 0, null, 40, 50], [0, 0, NaN, 40, 50]]) assert.equal(s5(bad, [0, 0, 12, 26, 35]), null, JSON.stringify(bad));
  assert.equal(judge({ ...BASE, keptBy: [0, 0, 20, 40, 19] }).find((v) => v.id === 'S5').result, 'too few cases to rule on');
});

test('too few cases and a claim is not ruled on: never a pass', () => {
  assert.deepEqual(pass({ ...BASE, n: 99 }), { S1: null, S2: null, S3: null, S4: null, S5: null, S6: null, S7: null, S8: null, S9: null });
  assert.ok(judge({ ...BASE, n: 99 }).every((v) => v.result === 'too few cases to rule on'));
  assert.notEqual(pass({ ...BASE, n: 100, forcedRight: 200 }).S1, null, 'a hundred questions is enough');
  assert.equal(pass({ ...BASE, kept: 49, keptRight: 40 }).S6, null);
  assert.equal(pass({ ...BASE, kept: 50, keptRight: 40, quietRight: 30 }).S6, true, 'fifty kept answers is enough');
  assert.equal(pass({ ...BASE, planted: 19, plantedKept: 0 }).S7, null);
  assert.equal(pass({ ...BASE, integrity: null }).S8, null);
  const s9 = (m) => judge(m).find((v) => v.id === 'S9');
  for (const x of [null, undefined, 7, 'x']) assert.deepEqual([s9({ ...BASE, less: x }).pass, s9({ ...BASE, less: x }).result], [null, 'the sitting without the newest house is not on file'], String(x));
  assert.equal(pass({ ...BASE, less: null }).S1, true, 'the other claims do not wait for it');
  assert.deepEqual(MIN, { questions: 100, kept: 50, group: 20, planted: 20 });
});

test('the pass marks in words are the pass marks in numbers', () => {
  assert.deepEqual(BARS, { morePoints: 1, wrongTimes: 2, keptPercent: 50, scorePoints: 5, stepPoints: 5, quietPoints: 2, plantedPercent: 10, housePoints: 2 });
  const bar = Object.fromEntries(CLAIMS.map((c) => [c.id, c.bar]));
  assert.ok(bar.S1.includes('at least 1 point more')); assert.ok(bar.S2.includes('fewer than half as many wrong answers')); assert.ok(bar.S3.includes('more than half'));
  assert.ok(bar.S4.includes('at least 5 points in a hundred questions more')); assert.ok(bar.S5.includes('each extra house adds at least 5 points')); assert.ok(bar.S6.includes('at least 2 points more often')); assert.ok(bar.S7.includes('at most 1 in 10')); assert.ok(bar.S9.includes('at least 2 points in a hundred questions more'));
  assert.deepEqual(CLAIMS.map((c) => c.name), ['It knows more', 'It is wrong far less', 'It still answers most', 'It scores more when mistakes count', 'More houses, more sure', 'Better than a mixture that may stay quiet', 'One bad expert does not sink it', 'Kept apart', 'A new house helps it more']);
});

test('the results say the counts, and the receipts are counts of the run', () => {
  const res = Object.fromEntries(judge(BASE).map((v) => [v.id, v.result]));
  assert.equal(res.S1, 'made to answer all 200 questions, the Ministry was right on 102; the router on 100, the router with hindsight on 100, the weighted vote on 90');
  assert.equal(res.S2, 'the Ministry handed over 40 wrong answers; the router 100, the router with hindsight 100, the weighted vote 110');
  assert.equal(res.S3, 'the Ministry kept an answer on 101 of 200 questions (50.5%) and said it could not tell on 99');
  assert.equal(res.S4, 'one point for a right answer, one taken away for a wrong one: the Ministry scored 21; the router 0, the router with hindsight 11, the weighted vote -20');
  assert.equal(res.S5, 'of the answers the Ministry kept: 2 houses gave 20, and 12 of them were right (60.0%); 3 houses gave 40, and 26 of them were right (65.0%); 4 houses gave 50, and 35 of them were right (70.0%)');
  assert.equal(res.S6, 'of the 101 answers the Ministry kept, 61 were right; of the weighted vote\'s 101 surest answers, 58 were right');
  assert.equal(res.S7, '20 wrong answers were planted in the lead\'s place; a router hands over all 20; the Ministry kept 2 (10.0%)');
  assert.equal(res.S8, '0 fresh questions were in the survey the gate learned from; 0 were in the dev sitting; 0 models changed between the sittings');
  assert.equal(res.S9, 'one point for a right answer, one taken away for a wrong one: with the newest house the Ministry scored 21, and without it 15; the best mixture scored 11 with it, and 9 without it');
  assert.deepEqual(receipts(RUN(HAND)), [
    { was: '5', now: '4', label: 'right answers when all 8 questions must be answered: the best mixture of experts, then the Ministry' },
    { was: '3', now: '1', label: 'wrong answers handed over: the best mixture, then the Ministry (it said "I can\'t tell" on 5)' },
    { was: '2', now: '1', label: 'planted wrong answers handed over: a router, then the Ministry' },
  ]);
});

test('nothing throws on garbage', () => {
  const junk = [null, undefined, 7, 'x', [], {}, () => {}, [null], NaN, { minds: 7, rates: 'x', questions: [null, 7, {}] }, { minds: M, rates: R, questions: [{ id: 'q', gold: 'x', portfolio: 'geo', outputs: null }] },
    { n: 200 }, { n: 200, keptBy: 7, rightBy: 'x', less: 7, integrity: 7 }, { n: 200, keptBy: [0, 0, 'x', null], rightBy: null }];
  for (const x of junk) assert.doesNotThrow(() => { measure(x); less(x); verdicts(x); receipts(x); judge(x); });
  assert.deepEqual(Object.keys(K).sort(), ['BARS', 'CLAIMS', 'MIN', 'judge', 'less', 'measure', 'receipts', 'verdicts']);
});

// the room without its newest house (C, the mind c). Worked out by hand:
//   x1  all four say Paris. Kept in both rooms, right: three houses with C, two without.
//   x2  house A says Lyon; b (the lead) and c say Paris. With C: two houses for Paris, kept, right. Without C: one
//       house each, flagged. Made to answer, the lead says Paris.
//   x3  language: with C the lead is c, who says hot, alone; houses A and B say cold: flagged, and made to answer the
//       Ministry gives the room's cold, wrong. Without C the lead is b, who says cold, and house A too: kept, wrong.
const X = (more = {}) => RUN([
  Q('x1', 'geo', 'Paris', ['Paris', 'Paris', 'Paris', 'Paris']),
  Q('x2', 'geo', 'Paris', ['Lyon', 'Lyon', 'Paris', 'Paris']),
  Q('x3', 'lang', 'hot', ['cold', 'cold', 'cold', 'hot']),
], { without: { house: 'C' }, ...more });

test('less: the same sitting without its newest house: its minds, its survey and its answers', () => {
  assert.deepEqual(less(X()), { minds: M.slice(0, 3), rates: { a1: R.a1, a2: R.a2, b: R.b }, integrity: ZERO, questions: [
    { id: 'x1', portfolio: 'geo', gold: 'Paris', outputs: ['Paris', 'Paris', 'Paris'], planted: null, time: undefined },
    { id: 'x2', portfolio: 'geo', gold: 'Paris', outputs: ['Lyon', 'Lyon', 'Paris'], planted: null, time: undefined },
    { id: 'x3', portfolio: 'lang', gold: 'hot', outputs: ['cold', 'cold', 'cold'], planted: null, time: undefined }] });
  // the times go with it: each mind's own time for its answer
  const timed = X(); timed.questions[1].time = [1.5, 2.5, 3.5, 4.5];
  assert.deepEqual([less(timed).questions[1].time, less(timed).questions[0].time], [[1.5, 2.5, 3.5], undefined]);
  // a planted fault belongs to the whole room's sitting: the room without the house has none
  const planted = X(); planted.questions[0].planted = { answer: 'Rome' };
  assert.equal(less(planted).questions[0].planted, null);
  // the house in the middle of the room goes just the same
  assert.deepEqual(less(X({ without: { house: 'B' } })).minds.map((m) => m.name), ['a1', 'a2', 'c']);
  assert.deepEqual(less(X({ without: { house: 'B' } })).questions[1].outputs, ['Lyon', 'Lyon', 'Paris']);
  assert.deepEqual(Object.keys(less(X({ without: { house: 'A' } })).rates), ['b', 'c']);
});

test('less: no house named, or a house nobody is of, and there is no such sitting', () => {
  assert.equal(less(RUN(HAND)), null);
  for (const w of [undefined, null, 7, 'C', {}, { house: '' }, { house: 7 }, { house: 'D' }]) assert.equal(less(X({ without: w })), null, JSON.stringify(w));
  assert.equal(measure(X({ without: { house: 'D' } })).less, null);
  assert.notEqual(less(X({ without: { house: ' C ' } })), null, 'a house is named by its name, spaces aside');
});

test('measure: the room without its newest house is scored by the same counting', () => {
  const m = measure(X());
  assert.deepEqual([m.kept, m.keptRight, m.score, m.routeScore, m.hindScore, m.mixScore, m.bestScore, m.forcedRight, m.forcedWrong], [2, 2, 2, 3, 3, 3, 3, 2, 1], 'with house C');
  assert.deepEqual(m.less, { houses: 2, score: 0, bestScore: 1 }, 'without it: one right and one wrong kept; each mixture two right, one wrong');
  const f = measure(less(X()));
  assert.deepEqual([f.kept, f.keptRight, f.flagged, f.routeScore, f.hindScore, f.mixScore, f.forcedRight, f.forcedWrong, f.less], [2, 1, 1, 1, 1, 1, 2, 1, null]);
  // taking a house out can leave no ministry at all
  const two = [{ name: 'a1', house: 'A' }, { name: 'b', house: 'B' }], rates = { a1: { geo: r(3) }, b: { geo: r(9) } };
  assert.equal(measure({ minds: two, rates, questions: [Q('q1', 'geo', 'Paris', ['Paris', 'Paris'])], integrity: ZERO, without: { house: 'B' } }).less, null, 'one house is not a ministry');
});

test('S9 on a real run: what the newest house added to the Ministry, against what it added to the best mixture', () => {
  const big = (n) => ({ ...X(), questions: Array.from({ length: n }, (_, i) => Q(`x${i}`, 'geo', 'Paris', ['Lyon', 'Lyon', 'Paris', 'Paris'])) });
  // with C every answer is kept, right (score n); without it every question is flagged (score 0). The router is right both times.
  const v = verdicts(big(100)).find((x) => x.id === 'S9');
  assert.deepEqual([v.pass, v.result], [true, 'one point for a right answer, one taken away for a wrong one: with the newest house the Ministry scored 100, and without it 0; the best mixture scored 100 with it, and 100 without it']);
  const none = verdicts({ ...big(100), without: undefined }).find((x) => x.id === 'S9');
  assert.deepEqual([none.pass, none.result], [null, 'the sitting without the newest house is not on file']);
  assert.equal(verdicts({ ...big(100), without: undefined }).find((x) => x.id === 'S3').pass, true, 'the other claims are ruled on all the same');
});
