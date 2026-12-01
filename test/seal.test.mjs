import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, cpSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { sealed, check, make, HANDS } from '../scripts/seal.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const sha = (b) => createHash('sha256').update(b).digest('hex');
const have = (f) => existsSync(join(ROOT, f));

test('the seal covers every file that can change a result', () => {
  const s = sealed(ROOT);
  for (const f of ['src/secretary.mjs', 'src/claims.mjs', 'src/fresh.mjs', 'CLAIMS.md', 'chamber/chamber.mjs', 'vendor/constitution/law.mjs', 'vendor/constitution/exam.mjs',
    'vendor/constitution/raw-manifest.json', 'bench/room.mjs', 'bench/ask.mjs', 'bench/fresh.mjs', 'data/survey.json', 'data/used.json', 'data/dev.json']) assert.ok(s.includes(f), `${f} is not sealed`);
  assert.equal(HANDS.length, 10);
});

test('a seal is whole only while every sealed file has its bytes, and every file that should be sealed is in it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ms-seal-'));
  try {
    // a file the sittings have not written yet (the survey, the dev sitting) stands in as a stub: the seal's own rule is what is tested
    for (const f of sealed(ROOT)) { mkdirSync(join(dir, f, '..'), { recursive: true }); if (have(f)) cpSync(join(ROOT, f), join(dir, f)); else writeFileSync(join(dir, f), `{"stub":"${f}"}\n`); }
    mkdirSync(join(dir, 'data', 'late'), { recursive: true }); writeFileSync(join(dir, 'data', 'late', 'a-late-mind.json'), '{"name":"a-late-mind"}\n');
    assert.ok(sealed(dir).includes('data/late/a-late-mind.json'), 'a late sitting on file is sealed');
    assert.deepEqual(check(dir), { exists: false, hash: null, changed: [], missing: sealed(dir) }, 'no seal yet');
    const m = make(dir), s = check(dir);
    assert.equal(m.files, sealed(dir).length);
    assert.deepEqual([s.exists, s.changed, s.missing], [true, [], []]);
    assert.equal(s.hash, sha(readFileSync(join(dir, 'SEAL.json'))), 'the hash is of the seal file\'s own bytes');
    writeFileSync(join(dir, 'bench/room.mjs'), readFileSync(join(dir, 'bench/room.mjs'), 'utf8') + '\n// one line more\n');
    assert.deepEqual(check(dir).changed, ['bench/room.mjs'], 'a change to the room breaks the seal');
    rmSync(join(dir, 'data/survey.json'));
    assert.deepEqual(check(dir).changed.sort(), ['bench/room.mjs', 'data/survey.json'], 'a sealed file gone breaks the seal');
    const seal = JSON.parse(readFileSync(join(dir, 'SEAL.json'), 'utf8'));
    delete seal.files['chamber/chamber.mjs'];
    writeFileSync(join(dir, 'SEAL.json'), JSON.stringify(seal));
    assert.deepEqual(check(dir).missing, ['chamber/chamber.mjs'], 'a seal that leaves a file out is not whole');
    writeFileSync(join(dir, 'data', 'late', 'b-later-mind.json'), '{"name":"b-later-mind"}\n');
    assert.deepEqual(check(dir).missing, ['chamber/chamber.mjs', 'data/late/b-later-mind.json'], 'a late sitting added after the seal breaks it');
    writeFileSync(join(dir, 'data', 'late', 'a-late-mind.json'), '{"name":"a-late-mind","changed":true}\n');
    assert.ok(check(dir).changed.includes('data/late/a-late-mind.json'), 'a late sitting changed after the seal breaks it');
    writeFileSync(join(dir, 'CLAIMS.md'), 'a line\r\n');
    assert.throws(() => make(dir), /carriage return/, 'the seal hashes LF bytes only');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the sealed sitting refuses to start without a whole seal, keeps its answers under the seal, and writes the seal into the run', () => {
  const f = readFileSync(join(ROOT, 'bench/fresh.mjs'), 'utf8');
  assert.match(f, /if \(!seal\.exists\) \{[^\n]*process\.exit\(3\)/);
  assert.match(f, /if \(bad\.length\) \{[^\n]*process\.exit\(3\)/);
  assert.ok(f.includes('const dir = `sealed-${seal.hash.slice(0, 12)}`'), 'the answers are kept under the seal\'s name');
  assert.ok(f.includes("const run = { v: 'ministry-secretary-run/1', seal: seal.hash,"), 'the run records the seal');
  assert.ok(!readFileSync(join(ROOT, 'bench/dev.mjs'), 'utf8').includes('run.json'), 'the dev sitting never writes the run');
});

test('a run on file counts only with the seal it was made under, and that seal is still whole', () => {
  if (!have('data/run.json')) return;
  const run = JSON.parse(readFileSync(join(ROOT, 'data/run.json'), 'utf8')), s = check(ROOT);
  assert.ok(s.exists, 'a run with no seal');
  assert.equal(run.seal, s.hash, 'the run was made under another seal');
  assert.deepEqual([s.changed, s.missing], [[], []], 'the seal is not whole');
});

test('what was copied in is byte for byte what its source published', () => {
  const P = JSON.parse(readFileSync(join(ROOT, 'vendor/PROVENANCE.json'), 'utf8'));
  for (const [file, want] of Object.entries(P.files)) assert.equal(sha(readFileSync(join(ROOT, file))), want.sha256, `${file} is not the file ${want.from} published`);
  assert.deepEqual(Object.keys(P.files).sort(), ['chamber/chamber.mjs', 'vendor/constitution/exam.mjs', 'vendor/constitution/law.mjs', 'vendor/constitution/raw-manifest.json']);
});
