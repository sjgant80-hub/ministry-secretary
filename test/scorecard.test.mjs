import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { card, versus } from '../src/scorecard.mjs';
import { less } from '../src/claims.mjs';

// four minds of three houses; b leads geography on the survey, c leads language. The newest house is C.
const M = [{ name: 'a1', house: 'A' }, { name: 'a2', house: 'A' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }];
const r = (n) => ({ asked: 10, right: n });
const R = { a1: { geo: r(3), lang: r(1) }, a2: { geo: r(2), lang: r(1) }, b: { geo: r(9), lang: r(5) }, c: { geo: r(6), lang: r(8) } };
const NO = "I can't tell", ZERO = { inSurvey: 0, inDev: 0, changed: 0 };
const Q = (id, portfolio, gold, outputs, replies, time, time2) => ({ id, portfolio, gold, outputs, replies, planted: null, time, time2 });
// x1 kept at once in both rooms. x2 kept at once with C; without C a second round is held and it is flagged.
// x3 with C: the lead (c) says hot, the others cold: a second round, then flagged. Without C: b leads, cold is kept, wrong.
const X = () => ({ minds: M, rates: R, integrity: ZERO, questions: [
  Q('x1', 'geo', 'Paris', ['Paris', 'Paris', 'Paris', 'Paris'], null, [1, 2, 3, 4], null),
  Q('x2', 'geo', 'Paris', ['Lyon', 'Lyon', 'Paris', 'Paris'], null, [1.5, 2.5, 3.5, 4.5], null),
  Q('x3', 'lang', 'hot', ['cold', 'cold', 'cold', 'hot'], ['cold', 'cold', 'cold', 'hot'], [0.25, 0.5, 0.75, 1], [5, 6, 7, 8])],
  without: { house: 'C', replies: { x2: ['Lyon', 'Lyon', 'Paris'] }, time2: { x2: [9, 10, 11] } } });
const by = (rows) => Object.fromEntries(rows.map((x) => [x.id, x]));

test('the scorecard of a room, worked out by hand: right, wrong, calls and model time for each way of answering', () => {
  assert.deepEqual(card(X()), [
    { id: 'router', right: 3, wrong: 0, n: 3, calls: 3, seconds: 7.5 },          // b, b, then c: 3 + 3.5 + 1
    { id: 'hindsight', right: 3, wrong: 0, n: 3, calls: 3, seconds: null },       // a bound: nobody could have run it
    { id: 'vote', right: 3, wrong: 0, n: 3, calls: 12, seconds: 24.5 },           // every mind, once: 10 + 12 + 2.5
    { id: 'ministry', right: 2, wrong: 0, n: 3, calls: 16, seconds: 50.5 },       // and x3 again: 4 calls, 26 seconds
    { id: 'forced', right: 3, wrong: 0, n: 3, calls: 16, seconds: 50.5 },
  ]);
  assert.deepEqual(card(less(X())), [
    { id: 'router', right: 2, wrong: 1, n: 3, calls: 3, seconds: 7.25 },         // b every time: 3 + 3.5 + 0.75
    { id: 'hindsight', right: 2, wrong: 1, n: 3, calls: 3, seconds: null },
    { id: 'vote', right: 2, wrong: 1, n: 3, calls: 9, seconds: 15 },
    { id: 'ministry', right: 1, wrong: 1, n: 3, calls: 12, seconds: 45 },         // x2 again: 3 calls, 30 seconds
    { id: 'forced', right: 2, wrong: 1, n: 3, calls: 12, seconds: 45 },
  ]);
});

test('no scorecard from a run that is not whole, or whose second round is still to be held', () => {
  for (const x of [null, undefined, 7, 'x', [], {}, { minds: M }]) assert.equal(card(x), null);
  const open = X(); open.questions[2].replies = null;
  assert.equal(card(open), null);
  assert.equal(card(less({ ...X(), without: { house: 'C', replies: {} } })), null, 'the room without the house has not held its second round');
});

test('a question nobody answered has nothing to list: no second round is asked, and none is counted', () => {
  const run = X(); run.questions.push(Q('x4', 'geo', 'Paris', [NO, '', NO, ''], ['', '', '', ''], [1, 1, 1, 1], null));
  const c = by(card(run));
  assert.deepEqual([c.ministry.calls, c.ministry.seconds, c.vote.calls, c.vote.seconds, c.router.calls, c.router.seconds], [20, 54.5, 16, 28.5, 4, 8.5]);
  assert.deepEqual([c.ministry.right, c.ministry.wrong, c.forced.right, c.forced.wrong, c.router.wrong], [2, 0, 3, 0, 0], 'nothing said is neither right nor wrong');
});

test('made to answer, a wrong answer handed over is counted as wrong', () => {
  // the lead (b) says Rome and nobody seconds it: flagged; made to answer, the Ministry hands over Rome
  const run = X(); run.questions.push(Q('x4', 'geo', 'Paris', ['Lyon', 'Lyon', 'Rome', 'Nice'], [NO, NO, NO, NO], [1, 1, 1, 1], [2, 2, 2, 2]));
  const c = by(card(run));
  assert.deepEqual([c.ministry.right, c.ministry.wrong, c.forced.right, c.forced.wrong, c.router.right, c.router.wrong], [2, 0, 3, 1, 3, 1]);
  assert.deepEqual([c.ministry.calls, c.ministry.seconds], [24, 62.5]);
});

test('a time that is not on file is not made up: the model time is not said', () => {
  const sec = (run) => card(run).map((x) => x.seconds);
  for (const bad of [undefined, null, [1, 2, 3], [1, 2, 3, 4, 5], [1, 2, 3, '4'], [1, 2, 3, -1], [1, 2, 3, NaN], [1, 2, 3, Infinity], 'x']) {
    const run = X(); run.questions[1].time = bad;
    assert.deepEqual(sec(run), [null, null, null, null, null], JSON.stringify(bad));
  }
  for (const bad of [undefined, null, [5, 6, 7], [5, 6, 7, '8'], [5, 6, 7, -8]]) {
    const run = X(); run.questions[2].time2 = bad;
    assert.deepEqual(sec(run), [7.5, null, 24.5, null, null], `the second round's time: ${JSON.stringify(bad)}`);
  }
  // a second round's time on file for a question that had none is not counted
  const extra = X(); extra.questions[0].time2 = [100, 100, 100, 100];
  assert.deepEqual(sec(extra), [7.5, null, 24.5, 50.5, 50.5]);
  // no time taken is a time: nothing
  const none = X(); none.questions[0].time = [0, 0, 0, 0];
  assert.deepEqual(sec(none), [4.5, null, 14.5, 40.5, 40.5]);
});

test('the model time is said to a thousandth of a second, with no stray digits', () => {
  const run = X(); run.questions[0].time = [0.1, 0.2, 0.0004, 0.3]; run.questions[1].time = [0, 0, 0.0004, 0]; run.questions[2].time = [0, 0, 0, 0.0004]; run.questions[2].time2 = [0, 0, 0, 0];
  assert.deepEqual(card(run).map((x) => x.seconds), [0.001, null, 0.601, 0.601, 0.601]);
});

test('versus: who is better, axis by axis', () => {
  const c = by(card(X()));
  assert.deepEqual(versus(c.ministry, c.router), { accuracy: 'b', precision: 'level', coverage: 'b', score: 'b', wrong: 'level', calls: 'b', seconds: 'b' });
  const row = (right, wrong, calls, seconds, n = 100) => ({ id: 'x', right, wrong, n, calls, seconds });
  const a = row(60, 5, 700, 900), b = row(70, 30, 100, 80);
  // a: right on fewer, but 60 of its 65 answers are right against 70 of 100; it answers less, scores more, is wrong less, costs more
  assert.deepEqual(versus(a, b), { accuracy: 'b', precision: 'a', coverage: 'b', score: 'a', wrong: 'a', calls: 'b', seconds: 'b' });
  assert.deepEqual(versus(b, a), { accuracy: 'a', precision: 'b', coverage: 'a', score: 'b', wrong: 'b', calls: 'a', seconds: 'a' });
  assert.deepEqual(versus(a, a), { accuracy: 'level', precision: 'level', coverage: 'level', score: 'level', wrong: 'level', calls: 'level', seconds: 'level' });
  // precision is right answers of the answers handed over: 3 of 4 is better than 70 of 100, and 6 of 8 is level with 3 of 4
  assert.equal(versus(row(3, 1, 1, 1), b).precision, 'a');
  assert.equal(versus(row(6, 2, 1, 1), row(3, 1, 1, 1)).precision, 'level');
  assert.equal(versus(row(6, 2, 1, 1), row(3, 1, 1, 1)).coverage, 'a');
  // coverage counts wrong answers too; the score takes them away
  assert.deepEqual([versus(row(10, 30, 1, 1), row(20, 5, 1, 1)).coverage, versus(row(10, 30, 1, 1), row(20, 5, 1, 1)).score], ['a', 'b']);
  assert.deepEqual([versus(row(10, 0, 1, 1), row(20, 15, 1, 1)).score, versus(row(10, 0, 1, 1), row(20, 10, 1, 1)).score], ['a', 'level']);
  // one that handed over nothing has no precision to speak of
  assert.equal(versus(row(0, 0, 1, 1), b).precision, null);
  assert.equal(versus(b, row(0, 0, 1, 1)).precision, null);
  assert.equal(versus(row(0, 0, 1, 1), b).coverage, 'b');
  // a time not on file: the time is not compared, the rest is
  assert.deepEqual([versus(row(60, 5, 700, null), b).seconds, versus(a, row(70, 30, 100, null)).seconds, versus(row(60, 5, 700, null), b).calls], [null, null, 'b']);
  assert.equal(versus(row(1, 1, 5, 0), row(1, 1, 5, 2)).seconds, 'a', 'no time at all is less than some');
});

test('versus: rows of two different sittings, or things that are not rows, are not compared', () => {
  const ok = { id: 'x', right: 1, wrong: 1, n: 3, calls: 3, seconds: 1 };
  assert.notEqual(versus(ok, ok), null);
  assert.equal(versus(ok, { ...ok, n: 4 }), null);
  for (const bad of [null, undefined, 7, 'x', [], {}, { ...ok, right: -1 }, { ...ok, right: 1.5 }, { ...ok, wrong: '1' }, { ...ok, n: null }, { ...ok, calls: undefined }, { ...ok, seconds: undefined }, { ...ok, seconds: -1 }, { ...ok, seconds: '1' }, { ...ok, seconds: NaN }]) {
    assert.equal(versus(bad, ok), null, JSON.stringify(bad)); assert.equal(versus(ok, bad), null, JSON.stringify(bad));
  }
});

test('nothing throws on garbage', () => {
  const junk = [null, undefined, 7, 'x', [], {}, () => {}, [null], NaN, { minds: 7, rates: 'x', questions: [null, 7, {}] }];
  for (const x of junk) for (const y of junk) assert.doesNotThrow(() => { card(x); versus(x, y); });
  assert.deepEqual(Object.keys(K).sort(), ['card', 'versus']);
});
