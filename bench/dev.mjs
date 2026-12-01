// bench/dev.mjs — the DEV sitting: the Constitution's first trial, heard again with a second round.
// Round 1 is not asked again: it is every mind's plain answer already published in ministry-constitution
// (data/minds/*.json), or, for a mind that was not in that trial, its late sitting of the same questions
// (bench/late.mjs, data/late/). The survey of that trial is the gate's only training (data/survey.json). Round 2 is asked here.
// The dev sitting is where the Secretary's rule and the pass marks are settled. It is never a claim: the claims are
// ruled on fresh questions only (bench/fresh.mjs), asked after the seal.
//   node bench/dev.mjs <the ministry-constitution folder>        writes data/survey.json and data/dev.json
//   DEV_LIMIT=n   a smoke test: only the first n second-round questions, nothing written
//   STOP_AT=<ISO time>   stop cleanly at that time (the answers so far are kept; run it again to carry on)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import LAW from '../vendor/constitution/law.mjs';
import S from '../src/secretary.mjs';
import { MINDS, NEWEST, PROMPT_SECOND } from './room.mjs';
import { askAll, fingerprints } from './ask.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), from = process.argv[2];
if (!from || !existsSync(join(from, 'data', 'exam.json'))) { console.error('usage: node bench/dev.mjs <the ministry-constitution folder>'); process.exit(2); }
const json = (f) => JSON.parse(readFileSync(f, 'utf8')), sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const limit = Number(process.env.DEV_LIMIT) > 0 ? Number(process.env.DEV_LIMIT) : 0;
const stopAt = process.env.STOP_AT ? new Date(process.env.STOP_AT) : undefined;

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

// the second round of a room (the minds at these places in MINDS): every question its first round did not settle,
// and every mind of that room. Gives, for a question, its replies: null when the first round settled it, and nothing
// said by anyone when nobody had answered (there is nothing to list, so nothing is asked).
const roundTwo = async (label, at) => {
  const room = at.map((i) => minds[i]), roomRates = Object.fromEntries(room.map((m) => [m.name, rates[m.name]]));
  const one = (q) => S.first(room, at.map((i) => q.outputs[i]), S.leadOf(roomRates, q.portfolio));
  let open = questions.map((q) => ({ q, one: one(q) })).filter((x) => !x.one.settled && x.one.candidates.length > 0);
  if (limit) open = open.slice(0, limit);
  const jobs = open.flatMap((x) => room.map((m) => ({ mind: m.name, key: `${x.q.id}|${m.name}`, prompt: PROMPT_SECOND(x.q, x.one.candidates, LAW.LAW.refusal) })));
  console.log(`${label}: ${questions.length} questions, ${open.length} to a second round, ${jobs.length} prompts`);
  const replies = await askAll(label, jobs, { stopAt }), asked = new Map(open.map((x) => [x.q.id, room.map((m) => replies.get(`${x.q.id}|${m.name}`))]));
  return { open, room, of: (q) => asked.get(q.id) || (one(q).settled ? null : room.map(() => '')) };
};
const all = await roundTwo('dev round 2', MINDS.map((_, i) => i));
if (limit) {
  for (const { q, one } of all.open) console.log(JSON.stringify({ q: q.prompt, gold: q.gold, list: one.candidates.map((c) => c.text), replies: all.of(q) }));
  process.exit(0);
}
// the same sitting without the newest house: the same first answers, and a second round of its own
const fewer = await roundTwo('dev round 2, without the newest house', MINDS.map((m, i) => (m.house === NEWEST ? -1 : i)).filter((i) => i >= 0));
const asked = new Set(all.open.map((x) => x.q.id));
const out = { v: 'ministry-secretary-sitting/1', kind: 'dev', law: LAW.VERSION, source, minds, rates,
  questions: questions.map((q) => ({ id: q.id, portfolio: q.portfolio, gold: q.gold, outputs: q.outputs, replies: all.of(q), planted: null })),
  without: { house: NEWEST, replies: Object.fromEntries(questions.map((q) => [q.id, fewer.of(q)])) } };
writeFileSync(join(ROOT, 'data', 'survey.json'), JSON.stringify({ v: 'ministry-secretary-survey/1', note: 'each mind\'s right answers on the survey of the Constitution\'s first trial: the only thing the gate is trained on. A mind named in source.late was not in that trial: it sat the same survey here, with the same prompt and settings (data/late/)', source, rates }, null, 1) + '\n');
writeFileSync(join(ROOT, 'data', 'dev.json'), JSON.stringify(out, null, 1) + '\n');
// what the first trial used: its portfolios, and the id of every question it asked. The sealed sitting asks none of them.
writeFileSync(join(ROOT, 'data', 'used.json'), JSON.stringify({ v: 'ministry-secretary-used/1', note: 'the portfolios of the Constitution\'s first trial and every question it asked; the sealed sitting asks none of these', source,
  portfolios: exam.portfolios, survey: exam.survey.map((q) => q.id), exam: exam.exam.map((q) => q.id) }, null, 1) + '\n');
console.log(`written data/survey.json and data/dev.json (${asked.size} questions went to a second round; ${fewer.open.length} without the newest house)`);
