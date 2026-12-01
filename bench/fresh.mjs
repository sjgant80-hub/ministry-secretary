// bench/fresh.mjs — the SEALED sitting: fresh questions, asked after the seal, ruled on by src/claims.mjs.
//   node bench/fresh.mjs <the folder holding the fact set>
// It will not start unless the seal is whole (scripts/seal.mjs). Its answers are kept in a folder named by the seal,
// so nothing asked before the seal is reused. Each step is skipped when its answers are already there, so a sitting
// that is cut off carries on. STOP_AT=<ISO time> stops it cleanly at that time.
//   1 deal      the questions the first trial did not use (src/fresh.mjs), checked against the fact set's manifest
//   2 round 1   every mind answers every question plainly, alone
//   3 round 2   every question the first round did not settle is cross-examined (src/secretary.mjs)
//   4 planted   on one question in five the lead's answer is replaced by a wrong one, and the room is cross-examined
//               again with that answer on the list (the planted lead holds to its answer; the others really answer)
//   5 without   the same sitting heard again without the newest house: the same first answers, a second round of its own
//   6 the run   data/run.json, with the model time of every reply. It is NOT published until data/published.json says so.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import LAW from '../vendor/constitution/law.mjs';
import EXAM from '../vendor/constitution/exam.mjs';
import S from '../src/secretary.mjs';
import F from '../src/fresh.mjs';
import { MINDS, NEWEST, PER, EVERY, PROMPT_PLAIN, PROMPT_SECOND } from './room.mjs';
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

// 2 round 1 (each reply's model time is kept with it)
const t1 = new Map();
const r1 = await askAll('round 1', questions.flatMap((q) => MINDS.map((m) => ({ mind: m.name, key: `${q.id}|${m.name}`, prompt: PROMPT_PLAIN(q) }))), { dir, stopAt, times: t1 });
const outputs = (q) => MINDS.map((m) => r1.get(`${q.id}|${m.name}`));

// 3 round 2. The second round of a room (the minds at these places in MINDS): every question its first round did not
// settle, and every mind of that room. For a question it gives the replies and their times: null when the first round
// settled it; nothing said by anyone, and no time, when nobody had answered (nothing to list, so nothing is asked).
const leadOf = (q) => S.leadOf(rates, q.portfolio);
const roundTwo = async (label, at) => {
  const room = at.map((i) => minds[i]), roomRates = Object.fromEntries(room.map((m) => [m.name, rates[m.name]]));
  const one = (q) => S.first(room, at.map((i) => outputs(q)[i]), S.leadOf(roomRates, q.portfolio));
  const open = questions.map((q) => ({ q, one: one(q) })).filter((x) => !x.one.settled && x.one.candidates.length > 0), times = new Map();
  say(`${label}: round 1 settled ${questions.length - open.length}; ${open.length} go to a second round`);
  const r = await askAll(label, open.flatMap((x) => room.map((m) => ({ mind: m.name, key: `${x.q.id}|${m.name}`, prompt: PROMPT_SECOND(x.q, x.one.candidates, LAW.LAW.refusal) }))), { dir, stopAt, times });
  const asked = new Set(open.map((x) => x.q.id));
  return { replies: (q) => (asked.has(q.id) ? room.map((m) => r.get(`${q.id}|${m.name}`)) : one(q).settled ? null : room.map(() => '')),
    times: (q) => (asked.has(q.id) ? room.map((m) => times.get(`${q.id}|${m.name}`)) : null) };
};
const all = await roundTwo('round 2', MINDS.map((_, i) => i));

// 4 the planted fault
const plan = new Map(F.planted(questions, EVERY).map((p) => [p.id, p.answer])), jobs = [], held = new Map();
for (const q of questions.filter((x) => plan.has(x.id))) {
  const lead = leadOf(q), at = MINDS.findIndex((m) => m.name === lead), with_ = outputs(q).map((o, i) => (i === at ? plan.get(q.id) : o));
  const one = S.first(minds, with_, lead);
  if (one.settled || one.candidates.length === 0) { held.set(q.id, null); continue; }      // another house had said the same: it is kept at once
  held.set(q.id, one.candidates);
  for (const m of MINDS) if (m.name !== lead) jobs.push({ mind: m.name, key: `${q.id}|${m.name}`, prompt: PROMPT_SECOND(q, one.candidates, LAW.LAW.refusal) });
}
say(`${plan.size} planted answers; ${jobs.length} prompts for the room's second round with them`);
const r3 = await askAll('planted', jobs, { dir, stopAt });
const plantedOf = (q) => {
  if (!plan.has(q.id)) return null;
  const lead = leadOf(q);
  return { answer: plan.get(q.id), replies: held.get(q.id) === null ? null : MINDS.map((m) => (m.name === lead ? plan.get(q.id) : r3.get(`${q.id}|${m.name}`))) };
};

// 5 the same sitting without the newest house: the same questions and first answers, and a second round of its own
const fewer = await roundTwo('round 2, without the newest house', MINDS.map((m, i) => (m.house === NEWEST ? -1 : i)).filter((i) => i >= 0));

// 6 the run
const run = { v: 'ministry-secretary-run/1', seal: seal.hash, law: LAW.VERSION, minds, rates,
  questions: questions.map((q) => ({ id: q.id, portfolio: q.portfolio, gold: q.answer, outputs: outputs(q), replies: all.replies(q), planted: plantedOf(q),
    time: MINDS.map((m) => t1.get(`${q.id}|${m.name}`)), time2: all.times(q) })),
  integrity: { inSurvey, inDev, changed },
  without: { house: NEWEST, replies: Object.fromEntries(questions.map((q) => [q.id, fewer.replies(q)])), time2: Object.fromEntries(questions.map((q) => [q.id, fewer.times(q)])) } };
writeFileSync(join(ROOT, 'data', 'run.json'), JSON.stringify(run, null, 1) + '\n');
say('written data/run.json. It is NOT published until data/published.json says so.');
