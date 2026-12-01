import { test } from 'node:test';
import assert from 'node:assert/strict';
import S, { leadOf, first, rule } from '../src/secretary.mjs';

// four minds of three houses: a1 and a2 are of one house (kin), b and c each of their own
const M = [{ name: 'a1', house: 'A' }, { name: 'a2', house: 'A' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }];
// five minds of four houses
const M4 = [...M, { name: 'd', house: 'D' }];
const NO = "I can't tell";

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

test('first: settled only when the Chamber bonds an answer AND it is the lead\'s own', () => {
  const ok = first(M, ['Paris', 'Paris', 'Paris', 'Lyon'], 'b');
  assert.deepEqual([ok.hearing.verdict, ok.hearing.answer, ok.leadWord, ok.settled], ['bonded', 'paris', 'paris', true]);
  assert.deepEqual(Object.keys(ok).sort(), ['hearing', 'leadWord', 'settled']);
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
  const twice = first([{ name: 'b', house: 'B' }, { name: 'b', house: 'C' }, { name: 'c', house: 'C' }], ['Paris', 'Paris', 'Lyon'], 'b');
  assert.deepEqual([twice.hearing.verdict, twice.settled], ['split', false], 'a mind is heard once: its second voice is not a second house');
  const homeless = first([{ name: 'x', house: '' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }], ['Paris', 'Paris', 'Paris'], 'x');
  assert.deepEqual([homeless.hearing.verdict, homeless.leadWord, homeless.settled], ['bonded', '', false], 'a mind with no house cannot lead');
  const later = first([{ name: 'x', house: '' }, { name: 'x', house: 'B' }, { name: 'c', house: 'C' }], ['Lyon', 'Paris', 'Paris'], 'x');
  assert.deepEqual([later.hearing.verdict, later.leadWord, later.settled], ['bonded', 'paris', true], 'the lead is the mind of that name the Chamber hears: the one with a house');
  for (const x of [null, undefined, 7, 'x', {}, [null]]) { assert.equal(first(x, x, x).settled, false); assert.equal(first(M, x, 'b').settled, false); }
});

test('rule: kept when the lead and one more house gave it; how many houses gave it', () => {
  assert.deepEqual(rule(M, 'b', ['Paris', 'Paris', 'Paris', 'Lyon']), { kept: true, answer: 'paris', houses: 2, forced: 'paris' });
  assert.deepEqual(rule(M, 'b', ['Paris', 'Lyon', 'Paris', 'Paris']), { kept: true, answer: 'paris', houses: 3, forced: 'paris' }, 'three houses gave Paris; one mind of house A said Lyon');
  assert.deepEqual(rule(M4, 'b', ['Paris', 'Paris', 'Paris', 'Paris', 'Paris']), { kept: true, answer: 'paris', houses: 4, forced: 'paris' });
  assert.deepEqual(rule(M4, 'd', ['Lyon', 'Lyon', 'Paris', 'Paris', 'Paris']), { kept: true, answer: 'paris', houses: 3, forced: 'paris' }, 'three houses against one');
});

test('rule: flagged when the lead stands alone, says nothing, or the houses are level', () => {
  assert.deepEqual(rule(M, 'b', ['Paris', 'Paris', 'Rome', 'Lyon']), { kept: false, answer: null, houses: 0, forced: 'rome' }, 'no two houses agree: made to answer, it gives the lead\'s own answer');
  assert.deepEqual(rule(M, 'b', ['Paris', 'Paris', 'Lyon', 'Paris']), { kept: false, answer: null, houses: 0, forced: 'paris' }, 'the room cannot make a fact against the lead; made to answer, it gives the answer the room bonded');
  assert.deepEqual(rule(M, 'b', ['Paris', 'Paris', NO, 'Paris']), { kept: false, answer: null, houses: 0, forced: 'paris' }, 'a lead that cannot tell keeps nothing; made to answer, the room\'s bonded answer');
  assert.deepEqual(rule(M, 'b', ['Paris', 'Paris', NO, 'Lyon']), { kept: false, answer: null, houses: 0, forced: '' }, 'neither a bond nor a lead answer: nothing to give');
  assert.deepEqual(rule(M, 'b', [NO, '', NO, '']), { kept: false, answer: null, houses: 0, forced: '' }, 'nobody answered');
  assert.deepEqual(rule(M4, 'b', ['Paris', 'Paris', 'Paris', 'Lyon', 'Lyon']), { kept: false, answer: null, houses: 0, forced: 'paris' }, 'two houses each: no bond, so made to answer it gives the lead\'s own');
  assert.deepEqual(rule(M4, 'c', ['Paris', 'Paris', 'Paris', 'Lyon', 'Lyon']), { kept: false, answer: null, houses: 0, forced: 'lyon' }, 'the same room, the other lead');
});

test('nothing throws on garbage, in any place', () => {
  const junk = [null, undefined, 7, 'x', [], {}, () => {}, [null], [{}], NaN];
  for (const a of junk) for (const b of junk) {
    assert.doesNotThrow(() => { leadOf(a, b); first(a, b, a); rule(a, b, a); rule(M, a, b); });
    assert.equal(rule(a, b, a).kept, false);
  }
  assert.deepEqual(Object.keys(S).sort(), ['first', 'leadOf', 'rule']);
});
