// app.js — the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// Every number it writes is worked out here from data/run.json by src/claims.mjs. With no sitting, it says "sealing now".
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const S = { run: null, verdicts: [], crystal: null };
const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs.join(''));

// the four lines that say what the sealed sitting showed, each count read from the run by the claims kernel
function lines() {
  const m = S.run ? CLAIMS.measure(S.run) : null;
  if (!m || m.open > 0) return ['That is the idea. It is not proved yet. The nine tests were written down before any fresh question was asked. You can try the room below.',
    'Nothing yet. The rule is built and tested. The nine tests on fresh questions have not been run. A test that fails will stay here, in red.',
    'When the sealed sitting is on file, this line says what its numbers mean.', 'Until then, there is nothing to read here.'];
  const pass = S.verdicts.filter((v) => v.pass === true).length, fail = S.verdicts.filter((v) => v.pass === false).map((v) => v.id);
  const failed = fail.length ? ` ${and(fail)} failed, and ${fail.length === 1 ? 'it stays' : 'they stay'} here, in red.` : '';
  const knows = m.forcedRight > m.bestRight ? 'So the Ministry knew more than the best mixture.' : m.forcedRight === m.bestRight ? 'So the Ministry knew as much as the best mixture, and no more.' : 'So the Ministry knew less than the best mixture.';
  return [`That is the idea. It has had its sealed sitting: ${m.minds} AI models answered ${m.n} fresh questions, and ${pass} of the nine tests passed. You can try the room below.`,
    `${pass} of the nine tests passed.${failed} The result below says what the numbers mean.`,
    `What the numbers mean. Made to answer all ${m.n} questions, the Ministry was right on ${m.forcedRight}, and the best mixture on ${m.bestRight}. ${knows}`,
    `Allowed to say it cannot tell, the Ministry handed over ${m.kept - m.keptRight} wrong answers, and the best mixture ${m.bestWrong}. It kept an answer on ${m.kept} questions and flagged ${m.flagged}. Of ${m.planted} planted wrong answers, it kept ${m.plantedKept}.`];
}
// The scorecard: every way of answering, on every count, from the scorecard kernel (src/scorecard.mjs).
const WAYS = { router: 'The router', hindsight: 'The router with hindsight', vote: 'The weighted vote', ministry: 'The Ministry', forced: 'The Ministry, made to answer' };
const AXES = [['accuracy', 'right answers'], ['precision', 'how often its answers are right'], ['coverage', 'answers given'], ['score', 'the score'], ['wrong', 'wrong answers'], ['calls', 'model calls'], ['seconds', 'model time']];
const per = (a, n) => (a / n).toFixed(1).replace(/\.0$/, '');
const cardRows = (rows) => rows.map((x, i) => { const said = x.right + x.wrong; return `<div class="srow"><div class="d">${String(i + 1).padStart(2, '0')}</div><div class="nm"><b>${WAYS[x.id]}</b><span>Right on ${x.right} of ${x.n}. Gave ${said} answers${said ? `, ${((100 * x.right) / said).toFixed(1)}% of them right` : ''}. ${x.wrong} wrong. Score ${x.right - x.wrong}. ${per(x.calls, x.n)} model ${x.calls === x.n ? "call" : "calls"} a question${x.seconds === null ? '' : `, ${per(x.seconds, x.n)} seconds`}.</span></div></div>`; }).join('');
const sides = (rows) => { const by = Object.fromEntries(rows.map((x) => [x.id, x])), v = SCORECARD.versus(by.ministry, by.router) || {}, on = (s) => AXES.filter(([k]) => v[k] === s).map(([, t]) => t);
  return [on('a'), on('b'), on('level')].map((xs, i) => (xs.length ? `${['The Ministry does better on', 'The router does better on', 'They are level on'][i]} ${and(xs)}.` : '')).filter(Boolean).join(' '); };
function scorecard() {
  const m = S.run ? CLAIMS.measure(S.run) : null, all = S.run ? SCORECARD.card(S.run) : null;
  if (!m || !all) return ['When the sealed sitting is on file, the scorecard says who does better on each count: the Ministry or the router.', 'It will say it twice: with the whole room, and without the newest house.', SEALING, SEALING];
  const fewer = SCORECARD.card(CLAIMS.less(S.run));
  return [`The scorecard, ${m.houses} houses, ${m.n} questions, the Ministry against the router. ${sides(all)}`,
    fewer && m.less ? `Without the newest house, ${m.less.houses} houses. ${sides(fewer)}` : 'The sitting without the newest house is not on file.',
    cardRows(all), fewer ? cardRows(fewer) : 'Not on file.'];
}
function render() {
  S.verdicts = CLAIMS.verdicts(S.run);
  const sc = scorecard();
  $('scoreLine').textContent = sc[0]; $('scoreLess').textContent = sc[1]; $('scoreAll').innerHTML = sc[2]; $('scoreFewer').innerHTML = sc[3];
  [$('subLine').textContent, $('provedLine').textContent, $('readLine').textContent, $('readMore').textContent] = lines();
  const rc = CLAIMS.receipts(S.run);
  $('receipts').innerHTML = rc.length ? rc.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/run.json">receipt: the recorded sitting ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The sealed sitting. No fresh question has been asked yet. ${SEALING}</div></div>`;
  $('claimStack').innerHTML = S.verdicts.map((v) => `<div class="srow ${v.pass === false ? 'red' : v.pass === null ? 'gold' : ''}"><div class="d">${v.id}</div><div class="nm"><b>${esc(v.name)}</b><span>${esc(v.result)}</span>${v.pass === true ? '<span class="tag cy">pass</span>' : v.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`).join('');
  const n = (p) => S.verdicts.filter((v) => v.pass === p).length;
  // each test's pass mark, word for word as the kernel holds it
  $('bars').innerHTML = CLAIMS.CLAIMS.map((c) => `<p><b>${c.id} · ${esc(c.name)}.</b> ${esc(c.bar[0].toUpperCase() + c.bar.slice(1))}.</p>`).join('') + '<p>Written down in <a href="CLAIMS.md">CLAIMS.md</a> before any fresh question was asked.</p>';
  $('facet').innerHTML = S.run ? `${n(true)} tests passed · ${n(false)} failed and kept · ${n(null)} not ruled on · point at a face` : 'Sealing now · the gold faces are its nine tests';
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (S.verdicts[i] ? (S.verdicts[i].pass === true ? 1 : S.verdicts[i].pass === false ? 3 : 2) : 0)));
}
function rejudge() {
  const again = CLAIMS.verdicts(S.run);
  $('rejudgeOut').innerHTML = S.run ? `<span class="pass">Judged again here.</span> ${again.map((v) => `${v.id} ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL' : 'not ruled on'}`).join(', ')}` : 'There is no sealed sitting on file yet: every test is still to be run.';
}
// The room, tried here: the same rule (src/secretary.mjs) rules on four minds of three houses. Mind 3 leads.
const ROOM = [['m1', 'Mind 1', 'A'], ['m2', 'Mind 2', 'A'], ['m3', 'Mind 3', 'B'], ['m4', 'Mind 4', 'C']];
const LEAD = 'Mind 3';
const CASES = { once: [['Paris', 'Paris', 'Paris', 'Lyon'], ['', '', '', '']], turn: [['Lyon', 'Lyon', 'Rome', 'Paris'], ['Paris', 'Paris', 'Paris', 'Paris']], split: [['Lyon', 'Rome', 'Paris', 'Nice'], ["I can't tell", 'Rome', 'Paris', 'Nice']], plant: [['Paris', 'Paris', 'Rome', 'Lyon'], ['Paris', 'Paris', 'Rome', 'Lyon']] };
function hearThem() {
  const minds = ROOM.map(([, name, house]) => ({ name, house })), a = ROOM.map(([id]) => $(`${id}a`).value), b = ROOM.map(([id]) => $(`${id}b`).value);
  const one = SECRETARY.first(minds, a, LEAD), r = SECRETARY.rule(minds, LEAD, a, b), shown = one.candidates.map((c) => `“${c.text}”`).join(', ');
  const router = one.leadWord ? ` A router would have handed over the lead's first answer, “${one.leadWord}”.` : ' The lead gave no answer, so a router would have had nothing to hand over.';
  const line = r.kept && r.round === 1 ? `<span class="pass">Kept at once: “${esc(r.answer)}”.</span> The lead gave it, and one more house gave it too. No second round was needed.`
    : r.kept ? `<span class="pass">Kept after the second round: “${esc(r.answer)}”.</span> The room was shown ${esc(shown)}. The lead picked it, and one more house did too.${esc(router)}`
      : `<span class="fail">Flagged.</span> The room was shown ${esc(shown || 'nothing, for nobody answered')}. The lead and a second house did not agree, so the Ministry says it cannot tell.${esc(router)}`;
  $('hearOut').innerHTML = line;
}
const pick = (kind) => () => { ROOM.forEach(([id], i) => { $(`${id}a`).value = CASES[kind][0][i]; $(`${id}b`).value = CASES[kind][1][i]; }); hearThem(); };
const ready = (async () => {
  const published = await getJSON('data/published.json');
  S.run = published && published.run ? await getJSON('data/run.json') : null;   // asked for only when it is on file
  render();
  $('rejudge').addEventListener('click', rejudge);
  $('hear').addEventListener('click', hearThem);
  $('caseOnce').addEventListener('click', pick('once'));
  $('caseTurn').addEventListener('click', pick('turn'));
  $('caseSplit').addEventListener('click', pick('split'));
  $('casePlant').addEventListener('click', pick('plant'));
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = S.verdicts[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealing now'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge, hearThem, pick };
