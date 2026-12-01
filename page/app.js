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
  if (!m) return ['That is the idea. It is not proved yet. The nine tests were written down before any fresh question was asked. You can try the room below.',
    'Nothing yet. The rule is built and tested. The nine tests on fresh questions have not been run. A test that fails will stay here, in red.',
    'When the sealed sitting is on file, this line says what its numbers mean.', 'Until then, there is nothing to read here.'];
  const pass = S.verdicts.filter((v) => v.pass === true).length, fail = S.verdicts.filter((v) => v.pass === false).map((v) => v.id);
  const failed = fail.length ? ` ${and(fail)} failed, and ${fail.length === 1 ? 'it stays' : 'they stay'} here, in red.` : '';
  const s1 = (S.verdicts.find((v) => v.id === 'S1') || {}).pass === true;
  const knows = s1 ? 'So the Ministry knew more than the best mixture.' : m.forcedRight > m.bestRight ? 'That is more, but by less than the one point the test asks for.' : m.forcedRight === m.bestRight ? 'So the Ministry knew as much as the best mixture, and no more.' : 'So the Ministry knew less than the best mixture.';
  return [`That is the idea. It has had its sealed sitting: ${m.minds} AI models answered ${m.n} fresh questions, and ${pass} of the nine tests passed. You can try the room below.`,
    `${pass} of the nine tests passed. The Ministry handed over ${m.kept - m.keptRight} wrong answers where the best mixture handed over ${m.bestWrong}. ${s1 ? 'It also knew more.' : 'It did not know more.'}${failed}`,
    `What the numbers mean. Made to answer all ${m.n} questions, the Ministry was right on ${m.forcedRight}, and the best mixture on ${m.bestRight}. ${knows}`,
    `Allowed to say it cannot tell, the Ministry handed over ${m.kept - m.keptRight} wrong answers, and the best mixture ${m.bestWrong}. It kept an answer on ${m.kept} questions and flagged ${m.flagged}. Of ${m.planted} planted wrong answers, it kept ${m.plantedKept}.`];
}
// What the sitting means for each person who has to decide. Every number is read from the run by the kernels.
const HOUSES = ['', '', 'two', 'three', 'four', 'five', 'six'];
function forWhom() {
  const m = S.run ? CLAIMS.measure(S.run) : null, all = S.run ? SCORECARD.card(S.run) : null;
  const P = (b, t) => `<p><b>${b}</b> ${esc(t)}</p>`;
  if (!m || !all) return [P('If it passes.', 'You can run several small AI models you own, and trust what they agree on. What they flag goes to a person.'),
    P('If it fails.', 'Nothing is built on it. The failed test stays here, in red.'),
    P('For whoever carries the risk.', 'The cost of AI is a wrong answer handed over as fact. This counts those, and shows how many a second house stops.'),
    P('For the technology lead.', 'Open code and six local models. Every answer is published, and your browser can rule on it again.')].join('');
  const by = Object.fromEntries(all.map((x) => [x.id, x])), wrong = m.kept - m.keptRight, n = m.n;
  const time = (x) => (x.seconds === null ? '' : ` That took about ${per(x.seconds, n)} seconds of model time a question.`);
  const groups = m.keptBy.map((k, i) => (i >= 2 && k > 0 ? `${HOUSES[i] || i} houses ${Math.round((100 * m.rightBy[i]) / k)}` : null)).filter(Boolean);
  // "worse" and "better" only when the gap is the two points test S6 asks for; a smaller gap is "about as well"
  const gap = (m.keptRight - m.quietRight) * 100, mark = CLAIMS.BARS.quietPoints * m.kept;
  const quiet = gap >= mark ? 'did worse' : gap <= -mark ? 'did better' : 'did about as well';
  const s1 = (S.verdicts.find((v) => v.id === 'S1') || {}).pass === true;
  const board = s1 ? 'a router knows a little less, and costs far less' : m.forcedRight >= m.bestRight ? 'a router knows about as much, and costs far less' : 'a router knows a little more, and costs far less';
  return [
    P('For whoever carries the risk.', `On ${n} fresh questions, a router handed over ${m.routeWrong} wrong answers as if they were facts. The Ministry handed over ${wrong}. On ${m.flagged} questions (${Math.round((100 * m.flagged) / n)} in every 100) it said “I can't tell”, and those go to a person.`),
    P('For whoever runs the work.', `${m.kept} of the ${n} questions got an answer to act on, and ${m.keptRight} of those were right. Each kept answer says how many houses gave it. Right answers in every 100 kept: ${and(groups)}.`),
    P('For the money person.', `There is no fee per seat: the code is MIT and the models are open. The cost is computer time. The Ministry asked all ${m.minds} models each question.${time(by.ministry)} A router asks one model.${time(by.router)} All of it ran on one laptop with 16 GB of memory.`),
    P('For the technology lead.', `${m.minds} open models of ${m.houses} houses, on one laptop. Every answer of the sitting is published, and your browser rules on each test again with the same code.`),
    P('For security and data.', 'No question and no answer leaves the machine. There is no account, no cloud and no tracking in this code. Each model keeps its own licence: the Llama 3.2 Community License, Apache-2.0 for the two Qwen models, and the Gemma Terms of Use.'),
    P('What it costs you.', `It answers less: ${m.flagged} of ${n} questions were flagged. It asks ${m.minds} models, not one. And two houses can share a mistake: ${wrong} kept answers were wrong.`),
    P('What a simpler way does.', `A weighted vote of the same models, allowed to stay quiet, ${quiet}: ${m.quietRight} of its ${m.kept} surest answers were right, against the Ministry's ${m.keptRight}. Made to answer every question, the Ministry was right on ${m.forcedRight} and the best mixture on ${m.bestRight}.`),
    P('The case for the board.', `If a wrong answer costs you more than no answer, ask the room and keep only what two houses say. If you must have an answer every time, ${board}.`),
    P('How to roll it out.', 'Start with one kind of question where a wrong answer is costly. Run the models you already have, side by side. Send what is flagged to a person. Count the wrong answers for a month, as this page does.'),
  ].join('');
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
  $('forWhom').innerHTML = forWhom();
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
const CASES = { once: ['Paris', 'Paris', 'Paris', 'Lyon'], alone: ['Lyon', 'Nice', 'Rome', 'Paris'], against: ['Paris', 'Paris', 'Rome', 'Paris'], plant: ['Paris', 'Paris', 'Rome', 'Lyon'] };
function hearThem() {
  const minds = ROOM.map(([, name, house]) => ({ name, house })), a = ROOM.map(([id]) => $(`${id}a`).value);
  const one = SECRETARY.first(minds, a, LEAD), r = SECRETARY.rule(minds, LEAD, a);
  const router = one.leadWord ? ` A router would have handed over the lead's answer, “${one.leadWord}”.` : ' A router would have had nothing to hand over.';
  const why = one.leadWord === '' ? 'The lead gave no answer.'
    : one.hearing.verdict === 'bonded' ? `The lead said “${one.leadWord}”, and no second house gave it. Two other houses agreed on “${one.hearing.answer}”, but the room cannot make a fact against the lead.`
      : `The lead said “${one.leadWord}”, and no second house gave it.`;
  $('hearOut').innerHTML = r.kept ? `<span class="pass">Kept: “${esc(r.answer)}”.</span> The lead gave it, and ${r.houses} houses gave it in all.`
    : `<span class="fail">Flagged.</span> ${esc(why)} So the Ministry says it cannot tell.${esc(router)}`;
}
const pick = (kind) => () => { ROOM.forEach(([id], i) => { $(`${id}a`).value = CASES[kind][i]; }); hearThem(); };
// the second round that was tried on the practice questions and taken out: its counts, as recorded (data/tried.json)
const triedLine = (t) => (t && Number.isInteger(t.kept) && t.kept > 0 && Number.isInteger(t.keptRight) && Number.isInteger(t.toRight) && Number.isInteger(t.toWrong) && Number.isInteger(t.held)
  ? `It was tried on the practice questions before the seal, on ${t.held} of them. It kept ${t.kept} answers, and only ${t.keptRight} were right. The lead changed a right answer to a wrong one ${t.toWrong} times, and a wrong one to the right one ${t.toRight} times.`
  : 'It was tried on the practice questions before the seal. Its record is not on file here.');
const ready = (async () => {
  const published = await getJSON('data/published.json');
  S.run = published && published.run ? await getJSON('data/run.json') : null;   // asked for only when it is on file
  render();
  $('triedLine').textContent = triedLine(await getJSON('data/tried.json'));
  $('rejudge').addEventListener('click', rejudge);
  $('hear').addEventListener('click', hearThem);
  $('caseOnce').addEventListener('click', pick('once'));
  $('caseAlone').addEventListener('click', pick('alone'));
  $('caseAgainst').addEventListener('click', pick('against'));
  $('casePlant').addEventListener('click', pick('plant'));
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = S.verdicts[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealing now'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge, hearThem, pick };
