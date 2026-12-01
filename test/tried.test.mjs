// The second round that was tried on the dev sitting and taken out before the seal (bench/tried.mjs). It is not part
// of the rule, and no claim rests on it. These tests keep its reading honest, so the dev record can be read again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import T, { PROMPT_SECOND, shown, candidates, choice, second, counts, LISTED } from '../bench/tried.mjs';

const M = [{ name: 'a1', house: 'A' }, { name: 'a2', house: 'A' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }];
const NO = "I can't tell";
const LIST = [{ word: 'lyon', text: 'Lyon' }, { word: 'paris', text: 'Paris' }];

test('the prompt of the retired round, word for word', () => {
  assert.equal(PROMPT_SECOND({ prompt: 'The capital of France is' }, LIST, NO), `Several AI models were each asked, alone, to complete this sentence:

The capital of France is

Their answers, in alphabetical order:
- Lyon
- Paris

Some of these answers may be wrong. Reply with the one answer from the list that correctly completes the sentence, copied exactly, and nothing else.
If you cannot tell which one is right, reply exactly: I can't tell`);
});

test('shown: the first line that says something, without quote marks, bullets or closing punctuation', () => {
  assert.equal(shown('Paris'), 'Paris');
  assert.equal(shown('\n  "Paris."  \nand more'), 'Paris');
  assert.equal(shown('- Ottawa'), 'Ottawa');
  assert.equal(shown('* “New Delhi”!'), 'New Delhi');
  assert.equal(shown('Paris, France'), 'Paris, France', 'punctuation inside the answer stays');
  for (const x of [null, undefined, 7, {}, [], '\n\n']) assert.equal(shown(x), '');
  assert.equal(shown('x'.repeat(60)).length, LISTED);
});

test('candidates: one line for each answer the room gave, shortest wording, alphabetical, no names and no counts', () => {
  assert.deepEqual(candidates(M, ['Paris, France', 'Paris', 'Lyon', NO]), LIST);
  assert.deepEqual(candidates(M, ['Lyon', 'Paris', 'Paris', 'Paris']), LIST, 'three minds said Paris and one said Lyon: the list does not show it');
  assert.deepEqual(candidates(M, ['Paris B', 'Paris A', '', NO]), [{ word: 'paris', text: 'Paris A' }], 'of equal lengths, the first in alphabetical order');
  assert.deepEqual(candidates(M, [NO, '', NO, '   ']), [], 'nobody answered: nothing to list');
  for (const x of [null, undefined, 7, 'x', {}]) { assert.deepEqual(candidates(x, ['Paris']), []); assert.deepEqual(candidates(M, x), []); }
});

test('choice: a listed answer, the law\'s words for not knowing, or nothing', () => {
  assert.deepEqual(choice('Paris.', LIST), { kind: 'answer', word: 'paris' });
  assert.deepEqual(choice(NO, LIST), { kind: 'declined', word: '' });
  assert.deepEqual(choice('Rome', LIST), { kind: 'nothing', word: '' }, 'an answer that is not on the list has no voice');
  for (const x of [null, undefined, 7, 'x', {}, [null, 7, {}]]) assert.deepEqual(choice('Paris', x), { kind: 'nothing', word: '' });
});

test('second: kept only when the Chamber bonds the pick AND it is the lead\'s pick', () => {
  const ok = second(M, ['Paris', 'Paris', 'Paris.', 'Lyon'], LIST, 'b');
  assert.deepEqual([ok.hearing.verdict, ok.hearing.answer, ok.leadPick, ok.settled], ['bonded', 'paris', { kind: 'answer', word: 'paris' }, true]);
  const against = second(M, ['Paris', 'Paris', 'Lyon', 'Paris'], LIST, 'b');
  assert.deepEqual([against.hearing.verdict, against.leadPick.word, against.settled], ['bonded', 'lyon', false]);
  const shy = second(M, ['Paris', 'Paris', NO, 'Paris'], LIST, 'b');
  assert.deepEqual([shy.leadPick, shy.settled], [{ kind: 'declined', word: '' }, false]);
  for (const x of [null, undefined, 7, 'x', {}, [null]]) assert.equal(second(x, x, x, x).settled, false);
});

test('counts: the record of the retired round, worked out by hand', () => {
  const r = (n) => ({ asked: 10, right: n }), R = { a1: { geo: r(3) }, a2: { geo: r(2) }, b: { geo: r(9) }, c: { geo: r(6) } };
  const Q = (outputs, replies) => ({ portfolio: 'geo', gold: 'Paris', outputs, replies });
  const c = counts(M, R, [
    Q(['Paris', 'Paris', 'Paris', 'Lyon'], null),                                       // settled in round 1: the round was not held
    Q(['Lyon', 'Lyon', 'Rome', 'Paris'], ['Paris', 'Paris', 'Paris', 'Paris']),          // the lead: wrong to right, and kept, right
    Q(['Lyon', 'Lyon', 'Paris', 'Lyon'], ['Lyon', 'Lyon', 'Lyon', 'Lyon']),              // the lead: right to wrong, and kept, wrong
    Q(['Lyon', 'Rome', 'Paris', 'Nice'], [NO, NO, NO, NO]),                              // the lead could not tell: its first answer stands, right
    Q(['Lyon', 'Nice', 'Rome', 'Berlin'], ['Lyon', 'Nice', 'Lyon', 'Rome']),             // the right answer was not on the list; kept, wrong
  ]);
  assert.deepEqual({ ...c, picks: undefined }, { held: 4, onList: 3, kept: 3, keptRight: 1, leadRightFirst: 2, leadRightSecond: 2, toRight: 1, toWrong: 1, leadDeclined: 1, picks: undefined });
  assert.deepEqual(c.picks, { a1: { picked: 3, right: 1, declined: 1 }, a2: { picked: 3, right: 1, declined: 1 }, b: { picked: 3, right: 1, declined: 1 }, c: { picked: 3, right: 1, declined: 1 } });
  for (const x of [null, undefined, 7, 'x', {}]) assert.equal(counts(M, R, x).held, 0);
  assert.deepEqual(Object.keys(T).sort(), ['LISTED', 'PROMPT_SECOND', 'candidates', 'choice', 'counts', 'second', 'shown']);
});
