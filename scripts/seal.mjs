// seal.mjs — freeze everything that can change a result before the sealed sitting is held: the kernels, the claims
// file, the Chamber's rule and the Constitution's law as copied in, the room (its minds, settings and prompts), the
// sitting's own hands, the survey the gate learned from, every late sitting, the dev sitting (it holds each model's
// fingerprint, which the sealed sitting checks), and the list of what the first trial used. Writes SEAL.json
// (a SHA-256 of each file's bytes). A run counts only when it records this seal's own hash: bench/fresh.mjs refuses
// to start without a whole seal, keeps its answers under the seal's name, and writes the hash into the run.
//   node scripts/seal.mjs            make the seal
//   node scripts/seal.mjs --check    CI: every sealed file still has the bytes it froze
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const sha = (b) => createHash('sha256').update(b).digest('hex');
export const HANDS = ['chamber/chamber.mjs', 'vendor/constitution/law.mjs', 'vendor/constitution/exam.mjs', 'vendor/constitution/raw-manifest.json',
  'bench/room.mjs', 'bench/ask.mjs', 'bench/fresh.mjs', 'data/survey.json', 'data/used.json', 'data/dev.json'];
// every late sitting on file is sealed too (data/late/): the survey of a mind that was not in the first trial
const lates = (root) => (existsSync(join(root, 'data', 'late')) ? readdirSync(join(root, 'data', 'late')).filter((f) => f.endsWith('.json')).sort().map((f) => `data/late/${f}`) : []);
export const sealed = (root = '.') => [...readdirSync(join(root, 'src')).filter((f) => f.endsWith('.mjs')).sort().map((f) => `src/${f}`), 'CLAIMS.md', ...HANDS, ...lates(root)];

// is the seal whole? { exists, hash: the sha256 of SEAL.json's bytes, changed: sealed files that differ or are gone,
// missing: files that should be sealed and are not in the seal }
export function check(root = '.') {
  const at = join(root, 'SEAL.json');
  if (!existsSync(at)) return { exists: false, hash: null, changed: [], missing: sealed(root) };
  const bytes = readFileSync(at), seal = JSON.parse(bytes.toString('utf8')), files = seal.files || {};
  const changed = Object.entries(files).filter(([f, h]) => !existsSync(join(root, f)) || sha(readFileSync(join(root, f))) !== h).map(([f]) => f);
  return { exists: true, hash: sha(bytes), changed, missing: sealed(root).filter((f) => !Object.hasOwn(files, f)) };
}

export function make(root = '.') {
  const files = Object.fromEntries(sealed(root).map((f) => { const b = readFileSync(join(root, f)); if (b.includes(13)) throw new Error(`${f} has a carriage return: the seal hashes LF bytes only`); return [f, sha(b)]; }));
  writeFileSync(join(root, 'SEAL.json'), JSON.stringify({ v: 'ministry-secretary-seal/1', note: 'every file that can change a result, frozen before the sealed run', files }, null, 1) + '\n');
  return { files: Object.keys(files).length, hash: sha(readFileSync(join(root, 'SEAL.json'))) };
}

if (process.argv[1] && process.argv[1].replaceAll('\\', '/').endsWith('/scripts/seal.mjs')) {
  if (process.argv[2] === '--check') {
    const s = check();
    if (!s.exists) { console.log('no seal yet: nothing sealed can have changed'); process.exit(0); }
    const bad = [...s.changed.map((f) => `changed after the seal: ${f}`), ...s.missing.map((f) => `not in the seal: ${f}`)];
    console.log(bad.length ? bad.join('\n') : `every sealed file has the bytes it froze (seal sha256 ${s.hash.slice(0, 12)})`);
    process.exit(bad.length ? 1 : 0);
  }
  const m = make();
  console.log(`SEAL.json: ${m.files} files · seal sha256 ${m.hash.slice(0, 12)}`);
}
