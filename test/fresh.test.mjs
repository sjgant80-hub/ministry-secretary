import { test } from 'node:test';
import assert from 'node:assert/strict';
import F, { fresh, planted } from '../src/fresh.mjs';

const q = (id, portfolio, relation = 'r', answer = 'x') => ({ id, portfolio, relation, prompt: `${id} is`, answer });
const ids = (xs) => xs.map((x) => x.id);

test('fresh: for each portfolio in turn, the first questions the first trial did not use; survey half, then exam half', () => {
  const dealt = { survey: [q('s1', 'geo'), q('s2', 'geo'), q('s3', 'lang')], exam: [q('e1', 'geo'), q('e2', 'lang'), q('e3', 'lang')] };
  const P = [{ id: 'geo' }, { id: 'lang' }];
  assert.deepEqual(ids(fresh(dealt, ['s1', 'e2'], P, 2)), ['s2', 'e1', 's3', 'e3']);
  assert.deepEqual(ids(fresh(dealt, ['s1', 'e2'], P, 1)), ['s2', 's3']);
  assert.deepEqual(ids(fresh(dealt, ['s1', 'e2'], [{ id: 'lang' }, { id: 'geo' }], 2)), ['s3', 'e3', 's2', 'e1'], 'in the order of the portfolios');
  assert.deepEqual(ids(fresh(dealt, ['s1', 'e2'], P, 100)), ['s2', 'e1', 's3', 'e3'], 'a portfolio with fewer left gives all it has');
  assert.deepEqual(ids(fresh(dealt, [], P, 100)), ['s1', 's2', 'e1', 's3', 'e2', 'e3']);
  assert.deepEqual(ids(fresh(dealt, ['s1', 's2', 'e1', 's3', 'e2', 'e3'], P, 100)), [], 'nothing left');
  for (const per of [0, -3, 1.5, '2', null, undefined]) assert.deepEqual(fresh(dealt, [], P, per), [], String(per));
});

test('fresh: a question is asked once, and only whole questions of a named portfolio are dealt', () => {
  assert.deepEqual(ids(fresh({ survey: [q('x', 'geo')], exam: [q('x', 'geo'), q('y', 'geo')] }, [], [{ id: 'geo' }], 9)), ['x', 'y'], 'the same id in both halves is one question');
  const odd = { survey: [q('', 'geo'), { portfolio: 'geo' }, null, 7, q('a', 'geo'), q('b', 'sport')], exam: 'x' };
  assert.deepEqual(ids(fresh(odd, [7, null, 'zzz'], [{ id: '' }, {}, null, { id: 'geo' }], 9)), ['a']);
  assert.deepEqual(ids(fresh(odd, 'a', [{ id: 'geo' }], 9)), ['a'], 'a list of used ids that is not a list uses nothing');
  assert.deepEqual(ids(fresh(odd, ['a'], [{ id: 'geo' }], 9)), []);
});

test('planted: one question in every few gets a wrong answer of the right kind, from the next question of its relation', () => {
  const qs = [q('a', 'geo', 'cap', 'Paris'), q('b', 'geo', 'cap', 'Paris.'), q('c', 'geo', 'cap', 'Lyon'), q('d', 'geo', 'cap', 'Rome'), q('e', 'geo', 'cur', 'Yen'), q('f', 'geo', 'cur', 'Euro')];
  assert.deepEqual(planted(qs, 2), [{ id: 'a', answer: 'Lyon' }, { id: 'c', answer: 'Rome' }, { id: 'e', answer: 'Euro' }], 'a skips b: the same answer is not a wrong one');
  assert.deepEqual(planted(qs, 1).map((p) => `${p.id}:${p.answer}`), ['a:Lyon', 'b:Lyon', 'c:Rome', 'd:Paris', 'e:Euro', 'f:Yen'], 'the last of a relation goes round to its first');
  assert.deepEqual(planted(qs, 5), [{ id: 'a', answer: 'Lyon' }, { id: 'f', answer: 'Yen' }]);
  assert.deepEqual(planted(qs, 6), [{ id: 'a', answer: 'Lyon' }]);
  for (const every of [0, -1, 2.5, '2', null, undefined]) assert.deepEqual(planted(qs, every), [], String(every));
});

test('planted: no neighbour with a different answer, no planted answer; broken neighbours are passed over', () => {
  assert.deepEqual(planted([q('a', 'geo', 'cap', 'Paris'), q('b', 'geo', 'cap', 'Paris'), q('c', 'geo', 'cur', 'Yen')], 1), [], 'every answer of the relation is the same, or it is alone');
  const qs = [q('a', 'geo', 'cap', 'Paris'), q('b', 'geo', 'cap', ''), q('c', 'geo', 'cap', '...'), { id: 'd', relation: 'cap' }, null, q('e', 'geo', 'cap', ' Oslo ')];
  assert.deepEqual(planted(qs, 9), [{ id: 'a', answer: 'Oslo' }], 'an empty answer is not an answer to plant');
  assert.deepEqual(planted([q('', 'geo', 'cap', 'Paris'), q('b', 'geo', 'cap', 'Lyon')], 2), [], 'a question with no id gets none');
  assert.deepEqual(planted([{ relation: 'cap', answer: 'Paris' }, q('b', 'geo', 'cap', 'Lyon')], 1), [{ id: 'b', answer: 'Paris' }]);
});

test('nothing throws on garbage', () => {
  const junk = [null, undefined, 7, 'x', [], {}, () => {}, [null], [{}], NaN];
  for (const a of junk) for (const b of junk) assert.doesNotThrow(() => { fresh(a, b, a, b); fresh(a, b, b, 3); planted(a, b); planted(a, 1); });
  assert.deepEqual(Object.keys(F).sort(), ['fresh', 'planted']);
});
