// bench/ask.mjs — ask the minds, one mind at a time, on this machine (Ollama on 127.0.0.1; nothing leaves it).
// Every reply is kept under bench/cache by the mind's tag, the settings and the exact prompt, so a run that is cut off
// carries on where it stopped, and the same prompt is never asked twice.
//   askAll(label, jobs, { stopAt, times }) → Map(key → reply)      jobs: [{ mind: <name>, key, prompt }]
//       times   a Map to fill: key → the seconds of model time that reply took (null when it was not recorded)
//   fingerprints()                  → { '<mind>': Ollama's own digest of the model }
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { request } from 'node:http';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MINDS, OPTIONS } from './room.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const http = (method, path, body) => new Promise((ok, no) => {
  const text = body ? JSON.stringify(body) : '';
  const r = request({ host: '127.0.0.1', port: 11434, path, method, headers: body ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(text) } : {} }, (res) => {
    let b = ''; res.setEncoding('utf8'); res.on('data', (c) => (b += c)); res.on('end', () => { try { ok(JSON.parse(b)); } catch (e) { no(e); } });
  });
  r.on('error', no); r.setTimeout(0); r.end(text);
});

export async function fingerprints() {
  const tags = await http('GET', '/api/tags'), out = {};
  for (const m of MINDS) {
    const model = (tags.models || []).find((x) => x.name === m.tag || x.model === m.tag);
    if (!model || !/^[0-9a-f]{12,64}$/.test(String(model.digest))) throw new Error(`${m.tag} is not on this machine`);
    out[m.name] = model.digest;
  }
  return out;
}

export async function askAll(label, jobs, opts = {}) {
  // the sealed sitting keeps its answers in a folder of its own (opts.dir, named by the seal): nothing asked before the seal is reused
  const dir = join(HERE, 'cache', typeof opts.dir === 'string' && /^[0-9a-z-]+$/.test(opts.dir) ? opts.dir : 'dev');
  mkdirSync(dir, { recursive: true });
  const out = new Map(), t0 = Date.now(), stopAt = opts.stopAt instanceof Date ? opts.stopAt.getTime() : Infinity;
  // MIND_ORDER=<names, comma separated> asks those minds first. The order changes no answer: each prompt goes to one
  // mind alone, with fixed settings, and its reply is kept under that exact prompt.
  const firstUp = (process.env.MIND_ORDER || '').split(',').map((s) => s.trim()).filter(Boolean);
  const order = [...firstUp.map((name) => MINDS.find((m) => m.name === name)).filter(Boolean), ...MINDS.filter((m) => !firstUp.includes(m.name))];
  for (const m of order) {
    const mine = jobs.filter((j) => j.mind === m.name);
    if (mine.length === 0) continue;
    const file = join(dir, `${m.name}.json`), cache = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    // the model time of each reply, as Ollama itself reports it (reading the prompt and writing the answer; loading
    // the model is not counted). Kept beside the replies, under the same key, so a reply never loses its time.
    const tfile = join(dir, `${m.name}.times.json`), times = existsSync(tfile) ? JSON.parse(readFileSync(tfile, 'utf8')) : {};
    let dirty = 0, fresh = 0;
    const save = () => { if (dirty) { writeFileSync(file, JSON.stringify(cache)); writeFileSync(tfile, JSON.stringify(times)); dirty = 0; } };
    for (const [i, j] of mine.entries()) {
      const k = createHash('sha1').update(m.tag + '\u0000' + JSON.stringify(OPTIONS) + '\u0000' + j.prompt).digest('hex');
      if (cache[k] === undefined) {
        if (Date.now() >= stopAt) { save(); throw new Error(`stopped at the booking's end: ${label}, ${m.name}, ${i} of ${mine.length} done; run it again to carry on`); }
        let r, last;
        for (let n = 0; n < 3 && !r; n++) { try { r = await http('POST', '/api/generate', { model: m.tag, prompt: j.prompt, stream: false, options: OPTIONS }); } catch (e) { last = e; await new Promise((ok) => setTimeout(ok, 3000)); } }
        if (!r || typeof r.response !== 'string') { save(); throw last || new Error(`${m.name} gave no text`); }
        const ns = Number(r.prompt_eval_duration || 0) + Number(r.eval_duration || 0);
        cache[k] = r.response; if (Number.isFinite(ns) && ns > 0) times[k] = Math.round(ns / 1e6) / 1000;
        fresh++; if (++dirty >= 20) save();
      }
      out.set(j.key, cache[k]);
      if (opts.times instanceof Map) opts.times.set(j.key, typeof times[k] === 'number' ? times[k] : null);
      if (i % 50 === 49) console.log(`${label} · ${m.name}: ${i + 1} of ${mine.length} (${fresh} new) · ${Math.round((Date.now() - t0) / 1000)} s`);
    }
    save();
    console.log(`${label} · ${m.name}: ${mine.length} done (${fresh} new) · ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  return out;
}
