// bench/dev.mjs — the DEV sitting: the Constitution's first trial, read again by the Secretary's rule.
// No model is asked here. Each mind's answers are its plain answers already published in ministry-constitution
// (data/minds/*.json), or, for a mind that was not in that trial, its late sitting of the same questions
// (bench/late.mjs, data/late/). The survey of that trial is the gate's only training (data/survey.json).
// The dev sitting is where the Secretary's rule and the pass marks were settled. It is never a claim: the claims are
// ruled on fresh questions only (bench/fresh.mjs), asked after the seal.
//
// It also keeps the record of the second round that was tried and taken out before the seal (bench/tried.mjs): every
// reply as it was given, and the counts (data/tried.json). Those replies were asked on 30 November and 1 December
// 2026 by this file as it stood at commit 124bf57, and kept under bench/cache/dev. When that folder is not on the
// machine, the replies already on file in data/dev.json are read instead. Nothing is asked again.
//   node bench/dev.mjs <the ministry-constitution folder>     writes data/survey.json, dev.json, used.json and tried.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import LAW from '../vendor/constitution/law.mjs';
import S from '../src/secretary.mjs';
import T from './tried.mjs';
import { MINDS, OPTIONS } from './room.mjs';
import { fingerprints } from './ask.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), from = process.argv[2];
if (!from || !existsSync(join(from, 'data', 'exam.json'))) { console.error('usage: node bench/dev.mjs <the ministry-constitution folder>'); process.exit(2); }
const json = (f) => JSON.parse(readFileSync(f, 'utf8')), sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

// a mind's sitting of the first trial: the trial's own record, or, for a mind that was not in that trial, its late
// sitting of the same survey and questions (bench/late.mjs, data/late/)
const exam = json(join(from, 'data', 'exam.json'));
const inTrial = (m) => existsSync(join(from, 'data', 'minds', `${m.name}.json`));
const fileOf = (m) => (inTrial(m) ? join(from, 'data', 'minds', `${m.name}.json`) : join(ROOT, 'data', 'late', `${m.name}.json`));
for (const m of MINDS) if (!existsSync(fileOf(m))) { console.error(`${m.name} has not sat the first trial's survey and questions: run bench/late.mjs first`); process.exit(2); }
const sittings = Object.fromEntries(MINDS.map((m) => [m.name, json(fileOf(m))]));
const now = await fingerprints();
for (const m of MINDS) {
  const s = sittings[m.name];
  if (s.name !== m.name || s.limited !== null) throw new Error(`${m.name}: not a whole sitting of this mind`);
  if (s.fingerprint !== now[m.name]) throw new Error(`${m.name}: the model on this machine is not the one that sat the first trial's questions`);
  if (Object.keys(s.survey).length !== exam.survey.length || exam.exam.some((q) => !s.plain[q.id])) throw new Error(`${m.name}: its sitting does not hold every question`);
}
const commit = execFileSync('git', ['-C', from, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const source = { repo: 'https://github.com/sjgant80-hub/ministry-constitution', commit, exam: sha(join(from, 'data', 'exam.json')), minds: Object.fromEntries(MINDS.map((m) => [m.name, sha(fileOf(m))])), late: MINDS.filter((m) => !inTrial(m)).map((m) => m.name) };
const rates = Object.fromEntries(MINDS.map((m) => [m.name, sittings[m.name].surveyRates]));
const minds = MINDS.map((m) => ({ name: m.name, house: m.house, fingerprint: now[m.name] }));
const questions = exam.exam.map((q) => ({ id: q.id, portfolio: q.portfolio, prompt: q.prompt, gold: q.answer, outputs: MINDS.map((m) => sittings[m.name].plain[q.id].output) }));

// the second round that was tried: its replies as they were given, from the cache of the runs that asked them, or
// from the record already on file. A question whose replies are not all there is not counted, and it is said.
const devFile = join(ROOT, 'data', 'dev.json'), onFile = existsSync(devFile) ? (json(devFile).tried || {}).replies || {} : {};
const cache = Object.fromEntries(MINDS.map((m) => { const f = join(ROOT, 'bench', 'cache', 'dev', `${m.name}.json`); return [m.name, existsSync(f) ? json(f) : {}]; }));
const key = (m, prompt) => createHash('sha1').update(m.tag + '\u0000' + JSON.stringify(OPTIONS) + '\u0000' + prompt).digest('hex');
const replies = {}, missing = [];
let went = 0;
for (const q of questions) {
  const lead = S.leadOf(rates, q.portfolio), cands = T.candidates(minds, q.outputs);
  if (S.first(minds, q.outputs, lead).settled || cands.length === 0) continue;       // settled at once, or nobody answered: the round was not held
  went++;
  const prompt = T.PROMPT_SECOND(q, cands, LAW.LAW.refusal), got = MINDS.map((m) => cache[m.name][key(m, prompt)]);
  if (got.every((r) => typeof r === 'string')) replies[q.id] = got;
  else if (Array.isArray(onFile[q.id]) && onFile[q.id].length === MINDS.length) replies[q.id] = onFile[q.id];
  else missing.push(q.id);
}
const counts = T.counts(minds, rates, questions.map((q) => ({ ...q, replies: replies[q.id] || null })));
const tried = { note: 'the second round that was tried on the dev sitting and taken out before the seal (bench/tried.mjs): every mind was shown the answers given and picked one. Asked on 30 November and 1 December 2026 by bench/dev.mjs as it stood at commit 124bf57. Not part of the rule; no claim rests on it.',
  options: OPTIONS, went, missing, replies };

const out = { v: 'ministry-secretary-sitting/2', kind: 'dev', law: LAW.VERSION, source, minds, rates,
  questions: questions.map((q) => ({ id: q.id, portfolio: q.portfolio, gold: q.gold, outputs: q.outputs, planted: null })), tried };
writeFileSync(join(ROOT, 'data', 'survey.json'), JSON.stringify({ v: 'ministry-secretary-survey/1', note: 'each mind\'s right answers on the survey of the Constitution\'s first trial: the only thing the gate is trained on. A mind named in source.late was not in that trial: it sat the same survey here, with the same prompt and settings (data/late/)', source, rates }, null, 1) + '\n');
writeFileSync(devFile, JSON.stringify(out, null, 1) + '\n');
// what the first trial used: its portfolios, and the id of every question it asked. The sealed sitting asks none of them.
writeFileSync(join(ROOT, 'data', 'used.json'), JSON.stringify({ v: 'ministry-secretary-used/1', note: 'the portfolios of the Constitution\'s first trial and every question it asked; the sealed sitting asks none of these', source,
  portfolios: exam.portfolios, survey: exam.survey.map((q) => q.id), exam: exam.exam.map((q) => q.id) }, null, 1) + '\n');
// the counts of the retired round, small enough for the page to read
writeFileSync(join(ROOT, 'data', 'tried.json'), JSON.stringify({ v: 'ministry-secretary-tried/1', note: 'the second round that was tried on the dev sitting and taken out before the seal: how it did on the questions it was held on. Counted by bench/tried.mjs from data/dev.json. Never a claim.',
  questions: questions.length, went, missing: missing.length, ...counts }, null, 1) + '\n');
console.log(`written data/survey.json, data/dev.json, data/used.json and data/tried.json`);
console.log(`the retired second round: ${went} questions went to it; ${counts.held} are on file${missing.length ? `; NOT on file: ${missing.length}` : ''}; it kept ${counts.kept}, ${counts.keptRight} of them right; the lead changed wrong to right ${counts.toRight} times and right to wrong ${counts.toWrong} times`);
