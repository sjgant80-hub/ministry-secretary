// bench/fresh.mjs — the SEALED sitting: fresh questions, asked after the seal, ruled on by src/claims.mjs.
//   node bench/fresh.mjs <the folder holding the fact set>
// It will not start unless the seal is whole (scripts/seal.mjs). Its answers are kept in a folder named by the seal,
// so nothing asked before the seal is reused. An answer already there is not asked again, so a sitting that is cut
// off carries on. STOP_AT=<ISO time> stops it cleanly at that time.
//   1 deal        the questions the first trial did not use (src/fresh.mjs), checked against the fact set's manifest
//   2 the hearing every mind answers every question plainly, alone. No mind is shown what another said.
//   3 planted     on one question in five a wrong answer of the right kind is named, by rule, to stand in the lead's
//                 place (src/fresh.mjs). No model is asked: the rest of the room said what it said.
//   4 the run     data/run.json, with the model time of every answer. It names the newest house, so the same sitting
//                 can be heard without it. It is NOT published until data/published.json says so.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import LAW from '../vendor/constitution/law.mjs';
import EXAM from '../vendor/constitution/exam.mjs';
import F from '../src/fresh.mjs';
import { MINDS, NEWEST, PER, EVERY, PROMPT_PLAIN } from './room.mjs';
import { askAll, fingerprints } from './ask.mjs';
import { check as sealCheck } from '../scripts/seal.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), raw = process.argv[2];
if (!raw) { console.error('usage: node bench/fresh.mjs <the folder holding the fact set>'); process.exit(2); }
const json = (f) => JSON.parse(readFileSync(f, 'utf8')), sha = (b) => createHash('sha256').update(b).digest('hex');
const say = (s) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${s}`);
const stopAt = process.env.STOP_AT ? new Date(process.env.STOP_AT) : undefined;

const seal = sealCheck(ROOT), bad = [...seal.changed.map((f) => `changed after the seal: ${f}`), ...seal.missing.map((f) => `not in the seal: ${f}`)];
if (!seal.exists) { console.error('no SEAL.json: make the seal (node scripts/seal.mjs) and commit it before the sealed sitting'); process.exit(3); }
if (bad.length) { console.error(['the seal is not whole:', ...bad].join('; ')); process.exit(3); }
const dir = `sealed-${seal.hash.slice(0, 12)}`;

// 1 the fresh questions
const used = json(join(ROOT, 'data', 'used.json')), survey = json(join(ROOT, 'data', 'survey.json')), manifest = json(join(ROOT, 'vendor', 'constitution', 'raw-manifest.json')), relations = {};
for (const f of new Set(used.portfolios.flatMap((p) => p.relations))) {
  const b = readFileSync(join(raw, f));
  if (!manifest.files[f] || sha(b) !== manifest.files[f].sha256) throw new Error(`${f}: not the file the manifest names`);
  relations[f] = JSON.parse(b.toString('utf8'));
}
const questions = F.fresh(EXAM.deal(relations, used.portfolios, 1000000), [...used.survey, ...used.exam], used.portfolios, PER);
const inSurvey = questions.filter((q) => used.survey.includes(q.id)).length, inDev = questions.filter((q) => used.exam.includes(q.id)).length;
say(`${questions.length} fresh questions: ${JSON.stringify(Object.fromEntries(used.portfolios.map((p) => [p.id, questions.filter((q) => q.portfolio === p.id).length])))}`);

// the minds: the same models that sat the dev sitting (data/dev.json holds each one's fingerprint, and is sealed)
const now = await fingerprints(), dev = json(join(ROOT, 'data', 'dev.json'));
const changed = MINDS.filter((m) => (dev.minds.find((x) => x.name === m.name) || {}).fingerprint !== now[m.name]).length;
const minds = MINDS.map((m) => ({ name: m.name, house: m.house, fingerprint: now[m.name] })), rates = survey.rates;

// 2 the hearing (each answer's model time is kept with it)
const times = new Map();
const heard = await askAll('the hearing', questions.flatMap((q) => MINDS.map((m) => ({ mind: m.name, key: `${q.id}|${m.name}`, prompt: PROMPT_PLAIN(q) }))), { dir, stopAt, times });

// 3 the planted fault: which questions, and the wrong answer that stands in the lead's place
const plan = new Map(F.planted(questions, EVERY).map((p) => [p.id, p.answer]));
say(`${plan.size} planted answers`);

// 4 the run
const run = { v: 'ministry-secretary-run/1', seal: seal.hash, law: LAW.VERSION, minds, rates,
  questions: questions.map((q) => ({ id: q.id, portfolio: q.portfolio, gold: q.answer, outputs: MINDS.map((m) => heard.get(`${q.id}|${m.name}`)),
    planted: plan.has(q.id) ? { answer: plan.get(q.id) } : null, time: MINDS.map((m) => times.get(`${q.id}|${m.name}`)) })),
  integrity: { inSurvey, inDev, changed }, without: { house: NEWEST } };
writeFileSync(join(ROOT, 'data', 'run.json'), JSON.stringify(run, null, 1) + '\n');
say('written data/run.json. It is NOT published until data/published.json says so.');
