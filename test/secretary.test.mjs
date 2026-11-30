import { test } from 'node:test';
import assert from 'node:assert/strict';
import S, { leadOf, shown, candidates, choice, first, second, rule, LISTED } from '../src/secretary.mjs';

// four minds of three houses: a1 and a2 are of one house (kin), b and c each of their own
const M = [{ name: 'a1', house: 'A' }, { name: 'a2', house: 'A' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }];
const NO = "I can't tell";
const LIST = [{ word: 'lyon', text: 'Lyon' }, { word: 'paris', text: 'Paris' }];

test('leadOf: the most right answers on the survey leads; of equals, the first by name', () => {
  const r = (n) => ({ geo: { asked: 10, right: n } });
  assert.equal(leadOf({ a: r(5), b: r(9), c: r(7) }, 'geo'), 'b');
  assert.equal(leadOf({ b: r(5), a: r(5) }, 'geo'), 'a', 'equal: the first by name, whatever the order they are written in');
  assert.equal(leadOf({ a: r(5), b: r(5) }, 'geo'), 'a');
  assert.equal(leadOf({ a: r(0) }, 'geo'), 'a', 'a mind with nothing right still leads when it is alone');
  assert.equal(leadOf({ a: r(5) }, 'sport'), null, 'no survey in that portfolio: nobody leads');
  assert.equal(leadOf({ a: { geo: { right: '9' } }, b: r(1) }, 'geo'), 'b', 'a count that is not a whole number is not a count');
  assert.equal(leadOf({ a: { geo: { right: 2.5 } } }, 'geo'), null);
});

test('leadOf: garbage in place of the survey names nobody, and never throws', () => {
  for (const x of [null, undefined, 7, 'x', true, [], [{ geo: { right: 3 } }]]) assert.equal(leadOf(x, 'geo'), null, JSON.stringify(x));
  assert.equal(leadOf(Object.assign(() => {}, { a: { geo: { right: 3 } } }), 'geo'), null, 'a function carrying a survey is not a survey');
  assert.equal(leadOf({ a: null, b: 7, c: { geo: null } }, 'geo'), null);
});

test('shown: the first line that says something, without quote marks, bullets or closing punctuation', () => {
  assert.equal(shown('Paris'), 'Paris');
  assert.equal(shown('\n  "Paris."  \nand more'), 'Paris');
  assert.equal(shown('- Ottawa'), 'Ottawa');
  assert.equal(shown('* “New Delhi”!'), 'New Delhi');
  assert.equal(shown('Paris, France'), 'Paris, France', 'punctuation inside the answer stays');
  assert.equal(shown('\n\n'), '');
  for (const x of [null, undefined, 7, {}, []]) assert.equal(shown(x), '');
  assert.equal(shown('x'.repeat(60)).length, LISTED);
  assert.equal(LISTED, 40);
});

test('candidates: one line for each answer the room gave, shortest wording, alphabetical, no names and no counts', () => {
  assert.deepEqual(candidates(M, ['Paris, France', 'Paris', 'Lyon', NO]), LIST);
  assert.deepEqual(candidates(M, ['Lyon', 'Paris', 'Paris', 'Paris']), LIST, 'three minds said Paris and one said Lyon: the list does not show it');
  assert.deepEqual(candidates(M, ['Paris B', 'Paris A', '', NO]), [{ word: 'paris', text: 'Paris A' }], 'of equal lengths, the first in alphabetical order');
  assert.deepEqual(candidates(M, ['Paris A', 'Paris B', '', NO]), [{ word: 'paris', text: 'Paris A' }]);
  assert.deepEqual(candidates(M, ['Zurich', 'Paris, France', 'Paris', 'Athens']).map((c) => c.text), ['Athens', 'Paris', 'Zurich']);
  assert.deepEqual(candidates(M, [NO, '', NO, '   ']), [], 'nobody answered: nothing to list');
});

test('candidates: only the minds the Chamber would hear are listed', () => {
  const odd = [{ name: '', house: 'A' }, { name: 'x', house: '' }, { name: 'y', house: 'B' }, { name: 'y', house: 'B' }];
  assert.deepEqual(candidates(odd, ['One', 'Two', 'Three', 'Four']), [{ word: 'three', text: 'Three' }], 'no name, no house, or named twice: not listed');
  for (const x of [null, undefined, 7, 'x', {}]) { assert.deepEqual(candidates(x, ['Paris']), []); assert.deepEqual(candidates(M, x), []); }
  assert.deepEqual(candidates([null, 7, {}], ['a', 'b', 'c']), []);
});

test('choice: a listed answer, the law\'s words for not knowing, or nothing', () => {
  assert.deepEqual(choice('Paris.', LIST), { kind: 'answer', word: 'paris' });
  assert.deepEqual(choice('- Lyon', LIST), { kind: 'answer', word: 'lyon' });
  assert.deepEqual(choice(NO, LIST), { kind: 'declined', word: '' });
  assert.deepEqual(choice('Rome', LIST), { kind: 'nothing', word: '' }, 'an answer that is not on the list has no voice');
  assert.deepEqual(choice('', LIST), { kind: 'nothing', word: '' });
  assert.deepEqual(choice('', [{ word: '' }]), { kind: 'nothing', word: '' }, 'saying nothing never matches, even a broken list');
  for (const x of [null, undefined, 7, 'x', {}, [null, 7, {}]]) assert.deepEqual(choice('Paris', x), { kind: 'nothing', word: '' });
  for (const x of [null, undefined, 7, {}, []]) assert.deepEqual(choice(x, LIST), { kind: 'nothing', word: '' });
});

test('first: settled only when the Chamber bonds an answer AND it is the lead\'s own', () => {
  const ok = first(M, ['Paris', 'Paris', 'Paris', 'Lyon'], 'b');
  assert.deepEqual([ok.hearing.verdict, ok.hearing.answer, ok.leadWord, ok.settled], ['bonded', 'paris', 'paris', true]);
  assert.deepEqual(ok.candidates, LIST);
  const against = first(M, ['Paris', 'Paris', 'Lyon', 'Paris'], 'b');
  assert.deepEqual([against.hearing.verdict, against.hearing.answer, against.leadWord, against.settled], ['bonded', 'paris', 'lyon', false], 'the room cannot make a fact against the lead');
  const split = first(M, ['Paris', 'Paris', 'Lyon', 'Rome'], 'a1');
  assert.deepEqual([split.hearing.verdict, split.leadWord, split.settled], ['split', 'paris', false], 'the lead and its kin are one house: not a fact');
  const quiet = first(M, ['Paris', 'Paris', 'Paris', NO], 'c');
  assert.deepEqual([quiet.hearing.verdict, quiet.leadWord, quiet.settled], ['bonded', '', false], 'a lead that said it cannot tell has no answer to keep');
});

test('first: a lead who is not in the room settles nothing, and nothing throws', () => {
  for (const lead of ['nobody', '', null, undefined, 7]) assert.equal(first(M, ['Paris', 'Paris', 'Paris', 'Paris'], lead).settled, false, String(lead));
  const nameless = first([{ name: '', house: 'A' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }], ['Paris', 'Paris', 'Paris'], '');
  assert.deepEqual([nameless.hearing.verdict, nameless.leadWord, nameless.settled], ['bonded', '', false], 'a mind with no name cannot lead');
  for (const x of [null, undefined, 7, 'x', {}, [null]]) { assert.equal(first(x, x, x).settled, false); assert.equal(first(M, x, 'b').settled, false); }
});

test('second: each mind picks from the list; kept only when the Chamber bonds the pick AND it is the lead\'s pick', () => {
  const ok = second(M, ['Paris', 'Paris', 'Paris.', 'Lyon'], LIST, 'b');
  assert.deepEqual([ok.hearing.verdict, ok.hearing.answer, ok.leadPick, ok.settled], ['bonded', 'paris', { kind: 'answer', word: 'paris' }, true]);
  const off = second(M, ['Rome', 'Rome', 'Rome', 'Paris'], LIST, 'c');
  assert.deepEqual([off.hearing.verdict, off.settled], ['dissolved', false], 'answers that are not on the list have no voice, however many give them');
  const shy = second(M, [NO, NO, 'Paris', NO], LIST, 'b');
  assert.deepEqual([shy.hearing.verdict, shy.leadPick.word, shy.settled], ['dissolved', 'paris', false], 'the lead alone cannot make a fact');
  const against = second(M, ['Paris', 'Paris', 'Lyon', 'Paris'], LIST, 'b');
  assert.deepEqual([against.hearing.verdict, against.hearing.answer, against.leadPick.word, against.settled], ['bonded', 'paris', 'lyon', false]);
  const leadShy = second(M, ['Paris', 'Paris', NO, 'Paris'], LIST, 'b');
  assert.deepEqual([leadShy.hearing.verdict, leadShy.leadPick, leadShy.settled], ['bonded', { kind: 'declined', word: '' }, false]);
  const silent = second(M, [NO, NO, NO, NO], LIST, 'b');
  assert.deepEqual([silent.hearing.verdict, silent.settled], ['silent', false], 'nothing said is never a fact');
});

test('second: a lead who is not in the room settles nothing, and nothing throws', () => {
  for (const lead of ['nobody', '', null, undefined]) { const r = second(M, ['Paris', 'Paris', 'Paris', 'Paris'], LIST, lead); assert.deepEqual([r.leadPick, r.settled], [{ kind: 'nothing', word: '' }, false]); }
  for (const x of [null, undefined, 7, 'x', {}, [null]]) { assert.equal(second(x, x, x, x).settled, false); assert.equal(second(M, x, LIST, 'b').settled, false); assert.equal(second(M, ['Paris', 'Paris', 'Paris', 'Paris'], x, 'b').settled, false); }
});

test('rule: kept in round 1, kept in round 2, or flagged; and what it says when made to answer anyway', () => {
  assert.deepEqual(rule(M, 'b', ['Paris', 'Paris', 'Paris', 'Lyon'], null), { kept: true, round: 1, answer: 'paris', forced: 'paris', open: false });
  assert.deepEqual(rule(M, 'b', ['Paris', 'Paris', 'Paris', 'Lyon'], ['Lyon', 'Lyon', 'Lyon', 'Lyon']), { kept: true, round: 1, answer: 'paris', forced: 'paris', open: false }, 'a settled question is not opened again');
  // b leads and said Rome; the room said Paris and Lyon: no bond with the lead, so the room is cross-examined
  const r1 = ['Paris', 'Paris', 'Rome', 'Lyon'];
  assert.deepEqual(rule(M, 'b', r1, null), { kept: false, round: 0, answer: null, forced: 'rome', open: true }, 'the second round has not been held yet');
  for (const x of [undefined, 'x', 7, {}]) assert.equal(rule(M, 'b', r1, x).open, true);
  assert.deepEqual(rule(M, 'b', r1, ['Paris', 'Paris', 'Paris', 'Lyon']), { kept: true, round: 2, answer: 'paris', forced: 'paris', open: false }, 'the lead saw Paris on the list, took it, and one more house agreed');
  assert.deepEqual(rule(M, 'b', r1, ['Paris', 'Paris', 'Lyon', 'Rome']), { kept: false, round: 0, answer: null, forced: 'lyon', open: false }, 'flagged; made to answer, it gives the lead\'s pick');
  assert.deepEqual(rule(M, 'b', r1, ['Paris', 'Paris', NO, 'Paris']), { kept: false, round: 0, answer: null, forced: 'rome', open: false }, 'flagged; the lead could not tell, so made to answer it gives its first answer');
  assert.deepEqual(rule(M, 'b', ['Paris', 'Paris', NO, 'Lyon'], ['Paris', 'Paris', NO, 'Lyon']), { kept: false, round: 0, answer: null, forced: '', open: false }, 'a lead that never answered has nothing to give');
  assert.deepEqual(rule(M, 'b', r1, []), { kept: false, round: 0, answer: null, forced: 'rome', open: false }, 'a second round in which nobody spoke');
});

test('nothing throws on garbage, in any place', () => {
  const junk = [null, undefined, 7, 'x', [], {}, () => {}, [null], [{}], NaN];
  for (const a of junk) for (const b of junk) {
    assert.doesNotThrow(() => { leadOf(a, b); shown(a); candidates(a, b); choice(a, b); first(a, b, a); second(a, b, a, b); rule(a, b, a, b); rule(M, a, b, a); });
  }
  assert.deepEqual(Object.keys(S).sort(), ['LISTED', 'candidates', 'choice', 'first', 'leadOf', 'rule', 'second', 'shown']);
});
