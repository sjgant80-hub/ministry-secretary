import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import * as room from '../bench/room.mjs';
const { MINDS, OPTIONS, PROMPT_PLAIN } = room;

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = (xs) => new Set(xs).size;

test('the room: every mind has a name of its own, a tag, a house, a maker and a licence', () => {
  assert.equal(count(MINDS.map((m) => m.name)), MINDS.length, 'two minds share a name');
  assert.equal(count(MINDS.map((m) => m.tag)), MINDS.length, 'two minds share a model tag');
  for (const m of MINDS) for (const k of ['name', 'tag', 'house', 'maker', 'licence']) assert.ok(typeof m[k] === 'string' && m[k].length > 0, `${m.name} has no ${k}`);
  // a house is one set of weights, so it has one maker
  for (const h of new Set(MINDS.map((m) => m.house))) assert.equal(count(MINDS.filter((m) => m.house === h).map((m) => m.maker)), 1, `the house ${h} has two makers`);
});

test('the words say the room the code holds: how many minds, houses and makers', () => {
  const minds = WORDS[MINDS.length], houses = WORDS[count(MINDS.map((m) => m.house))], makers = WORDS[count(MINDS.map((m) => m.maker))];
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  assert.ok(read('CLAIMS.md').includes(`${cap(minds)} minds of ${houses} houses, from ${makers} makers`), 'CLAIMS.md does not say the room');
  assert.ok(read('CLAIMS.md').includes(`to the same ${minds} models`), 'CLAIMS.md does not say how many models sit the sealed sitting');
  assert.ok(read('page/template.html').includes(`${cap(minds)} AI models of ${houses} houses, from ${makers} makers`), 'the page does not say the room');
  for (const maker of new Set(MINDS.map((m) => m.maker))) { assert.ok(read('CLAIMS.md').includes(`(${maker})`), `CLAIMS.md does not name ${maker}`); assert.ok(read('page/template.html').includes(maker), `the page does not name ${maker}`); }
  for (const h of new Set(MINDS.map((m) => m.house))) assert.ok(read('CLAIMS.md').includes(`**${h}**`), `CLAIMS.md does not name the house ${h}`);
});

test('CLAIMS.md states every claim and its pass mark word for word as the kernel holds them', async () => {
  const { CLAIMS } = await import('../src/claims.mjs'), text = read('CLAIMS.md');
  for (const c of CLAIMS) assert.ok(text.includes(`**${c.id} · ${c.name}.** ${c.bar[0].toUpperCase()}${c.bar.slice(1)}.`), `CLAIMS.md does not state ${c.id} as the kernel does`);
  assert.equal((text.match(/^\*\*S\d+ · /gm) || []).length, CLAIMS.length, 'CLAIMS.md states a claim the kernel does not hold');
  const { NEWEST } = await import('../bench/room.mjs');
  assert.ok(MINDS.some((m) => m.house === NEWEST) && MINDS.some((m) => m.house !== NEWEST), 'the newest house is a house of the room, and not the whole room');
  assert.equal(MINDS[MINDS.length - 1].house, NEWEST, 'the newest house sits last in the room');
});

test('the one prompt is the sentence alone, and the sealed sitting asks nothing else', () => {
  const q = { prompt: 'The capital of France is' };
  assert.equal(PROMPT_PLAIN(q), 'Complete the sentence. Reply with the missing words only, nothing else.\n\nThe capital of France is');
  assert.deepEqual(OPTIONS, { temperature: 0, seed: 7, num_ctx: 2048, num_predict: 16 });
  assert.deepEqual(Object.keys(room).filter((k) => k.startsWith('PROMPT')), ['PROMPT_PLAIN'], 'the room holds one prompt');
  const f = read('bench/fresh.mjs');
  assert.equal((f.match(/await askAll\(/g) || []).length, 1, 'the sealed sitting asks the minds once');
  assert.ok(f.includes('prompt: PROMPT_PLAIN(q)') && !f.includes('tried.mjs') && !f.includes('PROMPT_SECOND'), 'the sealed sitting shows a mind what another said');
  for (const k of ['src/secretary.mjs', 'src/claims.mjs', 'src/scorecard.mjs', 'src/fresh.mjs']) assert.ok(!read(k).split('\n').some((l) => l.startsWith('import') && l.includes('tried.mjs')), `${k} reads the round that was taken out`);
});

test('a late sitter is asked nothing before its prompt and settings are checked against the first trial\'s own code', () => {
  const f = read('bench/late.mjs');
  const settings = f.indexOf('JSON.stringify(trial.OPTIONS) !== JSON.stringify(OPTIONS)'), prompt = f.indexOf('trial.PROMPT_PLAIN(q) !== PROMPT_PLAIN(q)'), asks = f.indexOf('await askAll(');
  assert.ok(settings > 0 && prompt > 0 && asks > 0, 'a check or the asking is gone');
  assert.ok(settings < asks && prompt < asks, 'it asks before it checks');
  assert.ok(f.includes('LAW.read(output, q.answer)') && f.includes('EXAM.rates(survey,'), 'its answers are not read by the law, or its rates not by the trial\'s rule');
  assert.ok(f.includes('if (limit) {') && f.indexOf('continue; }') < f.indexOf('writeFileSync('), 'a smoke test writes a sitting');
});

test('the dev sitting takes a mind\'s sitting from the first trial, or from its late sitting, and says which; it asks no model', () => {
  const f = read('bench/dev.mjs');
  assert.ok(!f.includes('askAll'), 'the dev sitting asks a model');
  assert.ok(f.includes("join(from, 'data', 'minds', `${m.name}.json`) : join(ROOT, 'data', 'late', `${m.name}.json`)"));
  assert.ok(f.includes('late: MINDS.filter((m) => !inTrial(m)).map((m) => m.name)'), 'the late sitters are not named in the source');
  assert.ok(f.includes('s.fingerprint !== now[m.name]'), 'a changed model could sit the dev sitting');
});
