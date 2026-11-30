import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { page, KERNELS, body } from '../scripts/make-page.mjs';
import STANDARD from '../vendor/house/standard.mjs';
import { judge, inLane } from '../genome/cell.mjs';

const root = new URL('..', import.meta.url), ROOT = fileURLToPath(root).replace(/[\\/]$/, '');
const read = (p) => readFileSync(new URL(p, root), 'utf8').split('\r\n').join('\n');
const html = read('index.html'), seed = JSON.parse(read('seed.json'));

test('index.html is exactly the build of page/ and the kernels, baked from the recorded run', async () => {
  assert.equal(html, await page(ROOT), 'run node scripts/make-page.mjs');
});

test('every kernel is inlined byte for byte', () => {
  for (const [ns, file] of KERNELS) assert.ok(html.includes(`const ${ns} = (() => {\n${body(read(file), file).code}\n`), `${file} is not inlined as built`);
});

test('the page meets the house standard: the ship gate', () => {
  const r = STANDARD.check(html);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join(' | '));
});

test('nothing on the page is dead: every button is wired, every link on the page has somewhere to go', () => {
  const template = read('page/template.html'), app = read('page/app.js'), ids = [...template.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const m of template.matchAll(/<button[^>]*\sid="([^"]+)"/g)) assert.ok(app.includes(`$('${m[1]}').addEventListener('click'`), `the button #${m[1]} does nothing`);
  for (const m of template.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), `a link goes to #${m[1]}, which is not on the page`);
  const visible = html.slice(html.indexOf('<body>'), html.indexOf('<script type="module">'));
  for (const m of visible.matchAll(/href="([^"#][^"]*)"/g)) if (!/^https?:/.test(m[1])) assert.ok(existsSync(new URL(m[1], root)), `a link goes to ${m[1]}, which is not in the repository`);
});

test('the genome cell tells a true record of a ruling from a false one', async () => {
  const { good, bad } = seed.judge.cases, NO = "I can't tell";
  assert.equal(await judge(good), 'verified'); assert.equal(await judge(bad), 'unverified', 'the room cannot make a fact against the lead');
  assert.equal(await judge({ ...bad, claim: { kept: false } }), 'verified', 'a flagged question claims no answer');
  assert.equal(await judge({ ...bad, claim: { kept: false, answer: null } }), 'verified');
  assert.equal(await judge({ ...bad, claim: { kept: false, answer: 'paris' } }), 'unverified');
  assert.equal(await judge({ ...good, claim: { kept: true, answer: 'lyon' } }), 'unverified', 'kept, but not that answer');
  assert.equal(await judge({ ...good, claim: { kept: true } }), 'unverified');
  assert.equal(await judge({ ...good, claim: { kept: false, answer: 'paris' } }), 'unverified', 'the right answer, but the record says it was not kept');
  // settled in the first round: no second round on file, and none needed
  const once = { minds: good.minds, lead: 'mind-3', outputs: ['Paris', 'Paris', 'Paris', 'Lyon'], replies: null, claim: { kept: true, answer: 'paris' } };
  assert.equal(await judge(once), 'verified');
  assert.equal(await judge({ ...good, replies: null }), 'refused', 'a second round that was needed and never held: not a whole record');
  assert.equal(await judge({ ...good, replies: [NO, NO, NO, NO], claim: { kept: false } }), 'verified');
  for (const x of [null, undefined, 7, 'x', {}, { ...good, minds: 'x' }, { ...good, minds: [] }, { ...good, minds: [{ name: '', house: 'A' }] }, { ...good, minds: [{ name: 'x', house: ' ' }] }, { ...good, minds: [null, 7] },
    { ...good, lead: '' }, { ...good, lead: '  ' }, { ...good, lead: 7 }, { ...good, outputs: 'Paris' }, { ...good, outputs: ['Paris', 7] }, { ...good, replies: undefined }, { ...good, replies: 'x' }, { ...good, replies: [7] },
    { ...good, claim: null }, { ...good, claim: {} }, { ...good, claim: { kept: 'yes', answer: 'paris' } }]) {
    assert.equal(await judge(x), 'refused', JSON.stringify(x)); assert.equal(await inLane(x), false);
  }
  assert.equal(await inLane(bad), true, 'a false record is still a record: in lane, and unverified');
  assert.equal(await inLane({ ...good, replies: null }), true);
  assert.deepEqual(await (await import('../genome/cell.mjs')).health(), { used: null, dependedOn: null, lastEarned: null });
  assert.equal(await inLane(seed.boundary.inLane), true); assert.equal(await inLane(seed.boundary.outOfLane), false);
  assert.ok(seed.purpose.length >= 20 && seed.purpose.length <= 400);
});

test('the cases the page offers behave as their buttons say', async () => {
  const { rule, first } = await import('../src/secretary.mjs'), app = read('page/app.js');
  const CASES = Function(`return ${app.match(/^const CASES = (.*);$/m)[1]};`)(), ROOM = Function(`return ${app.match(/^const ROOM = (.*);$/m)[1]};`)(), LEAD = app.match(/^const LEAD = '([^']+)';$/m)[1];
  const minds = ROOM.map(([, name, house]) => ({ name, house }));
  const r = (k) => rule(minds, LEAD, CASES[k][0], CASES[k][1]);
  assert.deepEqual(Object.keys(CASES).map((k) => [k, r(k).kept, r(k).round, r(k).answer]), [['once', true, 1, 'paris'], ['turn', true, 2, 'paris'], ['split', false, 0, null], ['plant', false, 0, null]]);
  assert.equal(first(minds, CASES.turn[0], LEAD).leadWord, 'rome', 'the lead was wrong first, and changed its mind');
  assert.equal(r('plant').forced, 'rome', 'the planted answer is what a router would hand over; the Ministry flags it');
  assert.deepEqual(minds.map((m) => m.house), ['A', 'A', 'B', 'C']); assert.equal(LEAD, 'Mind 3');
  const template = read('page/template.html');
  for (const [id] of ROOM) for (const half of ['a', 'b']) assert.ok(template.includes(`id="${id}${half}"`), `the page has no box #${id}${half}`);
});

test('the README states the gate record\'s own numbers, and nothing is said to be measured while no sitting is published', () => {
  const g = JSON.parse(read('data/gates.json')), readme = read('README.md'), published = JSON.parse(read('data/published.json'));
  assert.equal(g.clean, true);
  assert.ok(readme.includes(`| **${g.killed} / ${g.total}** | planted bugs caught`), 'the README gate line is not the record\'s');
  assert.deepEqual(Object.keys(g.files).sort(), ['genome/cell.mjs', 'src/claims.mjs', 'src/fresh.mjs', 'src/secretary.mjs']);
  const visible = html.slice(html.indexOf('<body>'), html.indexOf('<script type="module">'));
  if (published.run !== true) {
    assert.ok(readme.includes('nothing is measured yet')); assert.ok(visible.includes('The eight tests on fresh questions have not been run.'));
    assert.equal(existsSync(new URL('data/run.json', root)), false, 'a sealed sitting on file that is not published');
  } else {
    for (const stale of ['have not been run', 'It is not proved yet', 'nothing to read here', 'No fresh question has been asked yet']) assert.ok(!visible.includes(stale), `the page still says "${stale}"`);
    assert.ok(!readme.includes('nothing is measured yet'), 'the README still says nothing is measured');
  }
});
