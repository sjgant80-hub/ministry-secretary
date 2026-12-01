// bench/late.mjs — a late sitter: a mind of the room that was not in the Constitution's first trial.
// It sits that trial's survey and its exam questions here, alone, with the same plain prompt and the same settings,
// and every answer is read by the same law. Before a single question is asked, this file checks that the prompt and
// the settings here are the first trial's own, by reading them from the trial's code. It writes data/late/<name>.json
// in the shape of the trial's own sittings (survey, plain, surveyRates). No card is filed and no seat is sought here.
//   node bench/late.mjs <the ministry-constitution folder>
//   LATE_LIMIT=n   a smoke test: only the first n survey questions, nothing written
//   STOP_AT=<ISO time>   stop cleanly at that time (the answers so far are kept; run it again to carry on)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import LAW from '../vendor/constitution/law.mjs';
import EXAM from '../vendor/constitution/exam.mjs';
import { MINDS, OPTIONS, PROMPT_PLAIN } from './room.mjs';
import { askAll, fingerprints } from './ask.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), from = process.argv[2];
if (!from || !existsSync(join(from, 'data', 'exam.json'))) { console.error('usage: node bench/late.mjs <the ministry-constitution folder>'); process.exit(2); }
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const limit = Number(process.env.LATE_LIMIT) > 0 ? Number(process.env.LATE_LIMIT) : 0;
const stopAt = process.env.STOP_AT ? new Date(process.env.STOP_AT) : undefined;

const exam = JSON.parse(readFileSync(join(from, 'data', 'exam.json'), 'utf8'));
const late = MINDS.filter((m) => !existsSync(join(from, 'data', 'minds', `${m.name}.json`)));
if (late.length === 0) { console.log('every mind of the room sat the first trial: nothing to do'); process.exit(0); }

// the same prompt and the same settings as the first trial, checked against the trial's own code
const trial = await import(pathToFileURL(join(from, 'bench', 'portfolios.mjs')).href);
if (JSON.stringify(trial.OPTIONS) !== JSON.stringify(OPTIONS)) throw new Error('the settings here are not the first trial\'s');
for (const q of [...exam.survey, ...exam.exam]) if (trial.PROMPT_PLAIN(q) !== PROMPT_PLAIN(q)) throw new Error(`${q.id}: the plain prompt here is not the first trial's`);

const now = await fingerprints();
const commit = execFileSync('git', ['-C', from, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const source = { repo: 'https://github.com/sjgant80-hub/ministry-constitution', commit, exam: sha(join(from, 'data', 'exam.json')) };
for (const m of late) {
  const survey = limit ? exam.survey.slice(0, limit) : exam.survey, plain = limit ? [] : exam.exam;
  const jobs = [...survey.map((q) => ({ mind: m.name, key: `survey|${q.id}`, prompt: PROMPT_PLAIN(q) })), ...plain.map((q) => ({ mind: m.name, key: `plain|${q.id}`, prompt: PROMPT_PLAIN(q) }))];
  console.log(`${m.name}: a late sitting of ${survey.length} survey questions and ${plain.length} exam questions`);
  const replies = await askAll('late sitting', jobs, { stopAt });
  const part = (name, questions) => Object.fromEntries(questions.map((q) => { const output = replies.get(`${name}|${q.id}`); return [q.id, { output, outcome: LAW.read(output, q.answer) }]; }));
  const out = { v: 'ministry-secretary-late/1', note: 'a mind that was not in the Constitution\'s first trial: it sat that trial\'s survey and exam questions here, with the same plain prompt and settings, read by the same law',
    law: LAW.VERSION, name: m.name, tag: m.tag, house: m.house, maker: m.maker, licence: m.licence, fingerprint: now[m.name], options: OPTIONS, limited: limit || null, source, survey: part('survey', survey), plain: part('plain', plain) };
  out.surveyRates = EXAM.rates(survey, Object.fromEntries(Object.entries(out.survey).map(([id, a]) => [id, a.outcome])));
  if (limit) { for (const q of survey) console.log(JSON.stringify({ q: q.prompt, gold: q.answer, ...out.survey[q.id] })); continue; }
  mkdirSync(join(ROOT, 'data', 'late'), { recursive: true });
  writeFileSync(join(ROOT, 'data', 'late', `${m.name}.json`), JSON.stringify(out, null, 1) + '\n');
  const right = Object.values(out.plain).filter((a) => a.outcome === 'right').length;
  console.log(`${m.name} (${now[m.name].slice(0, 12)}): survey ${JSON.stringify(Object.fromEntries(Object.entries(out.surveyRates).map(([p, r]) => [p, `${r.right}/${r.asked}`])))} · exam ${right} of ${plain.length} right · written data/late/${m.name}.json`);
}
