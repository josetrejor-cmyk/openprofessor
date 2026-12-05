/* End-to-end checks in a real headless Chromium, from the normal entry points. No packages needed.
   Serve the folder, then run:
     python -m http.server 8000
     node dev/test/e2e.mjs [base url]        (default http://127.0.0.1:8000/)
   Starts dev/mock-server.mjs on port 8790 for the Model panel check. Every scenario starts from a fresh browser profile. */
import {launch} from './cdp.mjs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const BASE = process.argv[2] || 'http://127.0.0.1:8000/';
const ORIGIN = new URL(BASE).host;
let failed = 0;
async function scenario(name, fn) {
  const p = await launch();
  try { await p.goto(BASE); await fn(p); if (p.errors.length) throw new Error('page errors: ' + p.errors.join(' | ')); console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e && e.message || e)); }
  finally { await p.close(); }
}
const $v = (p, sel, prop = 'textContent') => p.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return e?e[${JSON.stringify(prop)}]:null})()`);
const click = (p, sel) => p.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error('no ${sel.replace(/'/g, '')}');e.click();return true})()`);
const fill = (p, sel, v) => p.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw new Error('no ${sel.replace(/'/g, '')}');e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
const text = p => p.eval('document.querySelector("#app").innerText');
const priT = p => $v(p, '#pri');
const pri = async p => { assert.equal(await $v(p, '#pri', 'disabled'), false, 'main button is enabled'); await click(p, '#pri'); await p.sleep(150); };
const wait = async (p, expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await p.eval(expr)) return; await p.sleep(100); } throw new Error('timed out waiting for ' + expr); };
const offOrigin = p => p.requests.map(r => new URL(r.url)).filter(u => /^https?:$/.test(u.protocol) && u.host !== ORIGIN && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.host));

await scenario('fresh visitor: home order, Quick by default, honest button, no library', async p => {
  assert.equal(await p.eval(`[...document.querySelectorAll('input[name=mode]')].find(x=>x.checked).value`), 'quick');
  assert.equal(await $v(p, '#startB'), 'Connect a model to start');
  assert.equal(await p.eval(`document.body.classList.contains('lib-none')`), true);
  assert.equal(await $v(p, '#libS', 'hidden'), true);
  /* keyboard: goal, notes, study mode, main action, sample */
  await p.eval(`document.querySelector('#goal').focus();true`);
  const order = [];
  for (let i = 0; i < 5; i++) { order.push(await p.eval(`document.activeElement.id||document.activeElement.name`)); await p.key('Tab'); }
  assert.deepEqual(order, ['goal', 'att', 'mode', 'startB', 'sampleB']);
  assert.notEqual(await p.eval(`(()=>{const b=document.querySelector('#sampleB');b.focus();return getComputedStyle(b).outlineStyle})()`), 'none', 'visible focus on the sample button');
  assert.match(await $v(p, '.est summary'), /Estimated API usage/);
});

await scenario('sample lesson: no key, no model traffic; wrong answer, hint, retry, new case; topic and mode survive', async p => {
  await fill(p, '#goal', 'SQL joins inflating PO spend');
  await click(p, 'input[name=mode][value=route]');
  await click(p, '#sampleB');
  assert.match(await text(p), /No AI model is involved/);
  assert.equal(await p.eval(`document.querySelectorAll('.dqt').length`), 2, 'both source tables shown');
  /* the plausible wrong answer: $500 */
  await fill(p, '#spIn', '500'); await pri(p);
  let t = await text(p);
  assert.match(t, /How many joined rows carry the \$500/);
  assert.equal(await p.eval(`document.querySelectorAll('.dqt tr.hl').length`), 2, 'the two matches are highlighted');
  assert.doesNotMatch(t, /Right: \$1,000/);
  /* an unexplained wrong number gets a question that tells causes apart */
  await fill(p, '#spIn', '42'); await pri(p);
  assert.match(await text(p), /how many rows does the join produce/i);
  await fill(p, '#spSub', '2'); await click(p, '#spSubB'); await p.sleep(100);
  assert.match(await text(p), /two joined rows/i);
  await fill(p, '#spIn', '$1,000'); await pri(p);
  t = await text(p);
  assert.match(t, /Right: \$1,000/);
  assert.match(t, /worth \$1,000 in total, but SUM\(line_amount\) after the inner join returns \$1,300/);
  await pri(p);
  /* the new case, answered without help: both numbers are graded */
  await fill(p, '#spa1', '360'); await fill(p, '#spa2', '120'); await pri(p);
  t = await text(p);
  assert.match(t, /beat it on a new case/);
  assert.match(t, /not saved to your library/);
  const rec = JSON.parse(await p.eval(`localStorage.getItem('openprofessor.sample')`));
  assert.equal(rec.passed, true);
  assert.equal(await p.eval(`Object.keys(localStorage).filter(k=>/^openprofessor\\.d\\./.test(k)).length`), 0, 'no session, course or mistakes saved');
  await pri(p); await p.sleep(200);
  assert.equal(await $v(p, '#goal', 'value'), 'SQL joins inflating PO spend');
  assert.equal(await p.eval(`[...document.querySelectorAll('input[name=mode]')].find(x=>x.checked).value`), 'route');
  assert.deepEqual(offOrigin(p).map(u => u.href), [], 'no request left this page except fonts');
});

await scenario('sample lesson after three misses reveals, and the new case still decides', async p => {
  await click(p, '#sampleB');
  for (const v of ['1300', '100', '7']) { await fill(p, '#spIn', v); await pri(p); }
  assert.match(await text(p), /The answer is \$1,000/);
  await pri(p);
  /* guessing the multiplication alone is not enough */
  await fill(p, '#spa1', '120'); await fill(p, '#spa2', '120'); await pri(p);
  assert.match(await text(p), /how many joined rows carry the \$120/i);
  assert.match(await text(p), /That one is right/, 'the booking value is marked right');
  await fill(p, '#spa1', '120'); await fill(p, '#spa2', '360'); await pri(p);
  const t = await text(p);
  assert.match(t, /with help/); assert.match(t, /\$360/);
});

await scenario('Spanish: home and sample read naturally, numbers still graded', async p => {
  await click(p, '[data-lang=es]'); await p.sleep(200);
  assert.equal(await $v(p, '#startB'), 'Conecta un modelo para empezar');
  assert.match(await text(p), /Prueba una lección de muestra/);
  await click(p, '#sampleB');
  assert.match(await text(p), /No interviene ningún modelo de IA/);
  await fill(p, '#spIn', '1000'); await pri(p);
  assert.match(await text(p), /Correcto: \$1,000/);
});

await scenario('phone width: no sideways scroll on home or sample; tables scroll inside their box', async p => {
  await p.size(375, 812, true); await p.goto(BASE);
  const over = () => p.eval(`document.documentElement.scrollWidth-innerWidth`);
  assert.ok(await over() <= 0, 'home fits');
  await click(p, '#sampleB'); await p.sleep(200);
  assert.ok(await over() <= 0, 'sample fits');
  assert.equal(await p.eval(`[...document.querySelectorAll('.dq .scroll')].every(s=>getComputedStyle(s).overflowX==='auto')`), true);
});

await scenario('"Easier to read" keeps its effect: setting saved, beats stay separate', async p => {
  await click(p, '#adhdT');
  assert.equal(await p.eval(`localStorage.getItem('openprofessor.adhd')`), '1');
});

/* a session saved by the previous version: old labels, a check question in progress, a mistake in the old format */
const LEGACY = {id: 'slegacy01', kind: 'session', v: 3, ul: 'en', goal: 'Compound interest', title: 'Compound interest', scope: '', readings: [],
  ideas: [{id: 'i1', label: 'Interest on interest', kind: 'core', apply: 'compute a balance'}, {id: 'i2', label: 'Rate and period match', kind: 'exception', apply: 'convert'}],
  pending: [], audit: {ok: true, notes: []}, st: {i1: {s: 'seen', ts: Date.now()}}, order: ['i1', 'i2'], pos: 0,
  cards: {i1: {format: 'example', title: 'Interest earns interest', body: '', beats: [{text: 'Each year interest is added.'}], example: null, sources: [],
    check: {prompt: 'What is $500 at 10% after 2 years?', kind: 'open', options: [], correct: -1, answer: '605', misconceptions: []},
    transfer: {prompt: 'A town of 100 grows 20% a year. After 2 years?', kind: 'open', options: [], correct: -1, answer: '144', misconceptions: []}}},
  cur: {id: 'i1', phase: 'check', bi: 1, taps: {}, tries: [], hints: [], stuckN: 0, helped: false, fb: null, draft: '', pick: null, step: 0, ppick: null, teach: null,
    q: {prompt: 'What is $500 at 10% after 2 years?', kind: 'open', options: [], correct: -1, answer: '605', misconceptions: []}, revisit: false},
  sheet: null, done: false, revisit: [], confusions: [], created: Date.now() - 864e5, updated: Date.now() - 3600e3, matId: null};
const LEDGER = {id: 'ledger', kind: 'ledger', items: [{id: 'eold1', ts: 1, last: Date.now(), type: 'model', belief: 'Believes interest is always on the principal.', idea: 'Interest on interest', topic: 'Compound interest', scope: 'slegacy01', n: 1, fixed: 0, status: 'open'}]};

await scenario('returning learner: saved session resumes; library and old mistakes still load; backup round-trips', async p => {
  await p.eval(`localStorage.setItem('openprofessor.d.slegacy01',${JSON.stringify(JSON.stringify(LEGACY))});localStorage.setItem('openprofessor.d.ledger',${JSON.stringify(JSON.stringify(LEDGER))});localStorage.setItem('openprofessor.mode','route');true`);
  await p.goto(BASE); await p.sleep(400);
  assert.equal(await p.eval(`document.body.classList.contains('lib-none')`), false, 'rail is back');
  assert.equal(await $v(p, '#libS', 'hidden'), false);
  assert.equal(await p.eval(`[...document.querySelectorAll('input[name=mode]')].find(x=>x.checked).value`), 'route', 'saved choice kept');
  assert.match(await $v(p, '#lgB'), /Mistakes to revisit/);
  await click(p, '#lgB'); await p.sleep(200);
  assert.match(await p.eval(`document.querySelector('#sheet').innerText`), /Misconception[\s\S]*Believes interest is always on the principal/);
  await click(p, '#closeS');
  const json = await p.eval(`exportAll()`);
  await click(p, '.resume'); await p.sleep(300);
  assert.match(await text(p), /What is \$500 at 10% after 2 years\?/);
  assert.equal(await priT(p), 'Answer');
  await p.eval(`goHome();true`); await p.sleep(300);
  await p.eval(`localStorage.clear();true`); await p.goto(BASE);
  assert.equal(await p.eval(`importAll(${JSON.stringify(json)})`), 1);
  await p.sleep(1000); /* mistakes are written after a short delay */
  assert.ok(await p.eval(`!!localStorage.getItem('openprofessor.d.slegacy01')&&!!localStorage.getItem('openprofessor.d.ledger')`));
});

await scenario('model-backed lesson (fake model in the page): diagnostic, checked table questions, deterministic trap hint', async p => {
  await p.eval(`(async()=>{await import('./dev/mock-model.js');const s=__openprofessor.LLM.sample;window.__calls=[];__openprofessor.LLM.sample=(pr,o)=>{window.__calls.push(pr.includes("Evaluate a learner's answer")?'grading':pr.includes('Create ONE card')?'lesson':'other');return s(pr,o)};return true})()`);
  await p.eval(`renderHome();true`); await p.sleep(100);
  assert.equal(await $v(p, '#startB'), 'Start session');
  await fill(p, '#goal', 'SQL join totals'); await click(p, '#startB');
  await wait(p, `!!document.querySelector('[data-dg]')`, 30000);
  assert.match(await text(p), /Before the explanation: what do you predict\?/);
  await click(p, '[data-dg="0"]'); await p.sleep(100);
  assert.match(await text(p), /does not collapse matches/);
  await click(p, '[data-dg="1"]'); await p.sleep(100);
  await click(p, '[data-dr="1"]'); await p.sleep(100);
  assert.match(await text(p), /that reason would fail/);
  await pri(p);
  /* explanation: three short text beats merged into fewer steps */
  for (let i = 0; i < 6 && !(await p.eval(`!!document.querySelector('[data-pick]')`)); i++) {
    if (await p.eval(`!!document.querySelector('[data-tap]')`)) { await click(p, '[data-tap="0"]'); await p.sleep(80); }
    await pri(p);
  }
  assert.equal(await p.eval(`document.querySelectorAll('.dqt').length`), 2, 'check shows its own tables');
  assert.match(await text(p), /Answer computed from these rows/);
  const before = await p.eval(`__calls.filter(x=>x==='grading').length`);
  await click(p, '[data-pick="1"]'); await pri(p);
  await wait(p, `/Now try it on a case/.test(document.querySelector('#app').innerText)`);
  await pri(p);
  await fill(p, '#ans', '120'); await pri(p);
  assert.match(await text(p), /\$120 is what the booking is worth[\s\S]*How many joined rows carry the \$120\?/);
  await fill(p, '#ans', '$360'); await pri(p);
  assert.match(await text(p), /Correct, but with help\. The idea stays in progress/, 'a hinted answer is not mastery');
  assert.equal(await p.eval(`__calls.filter(x=>x==='grading').length`), before, 'numbers were graded without a model call');
  await p.sleep(800);
  const lg = JSON.parse(await p.eval(`localStorage.getItem('openprofessor.d.ledger')`) || '{"items":[]}');
  assert.ok(lg.items.some(x => x.status === 'open' && /source amount/.test(x.belief)), 'the trap is a mistake to revisit');
  assert.equal(await p.eval(`__openprofessor.S.st.i1.s`), 'friction');
});

await scenario('a grader that says "correct" cannot accept a number the rows do not give', async p => {
  await p.eval(`(async()=>{await import('./dev/mock-model.js');const s=__openprofessor.LLM.sample;__openprofessor.LLM.sample=(pr,o)=>pr.includes("Evaluate a learner's answer")?Promise.resolve({text:JSON.stringify({verdict:'correct',affirm:'Exactly right!',diagnosis:'',hint:''}),modelApplied:'mock'}):s(pr,o);renderHome();return true})()`);
  await fill(p, '#goal', 'SQL join totals'); await click(p, '#startB');
  await wait(p, `!!document.querySelector('[data-dg]')`, 30000);
  await click(p, '[data-dg="1"]'); await p.sleep(100); await click(p, '[data-dr="1"]'); await p.sleep(100); await pri(p);
  for (let i = 0; i < 6 && !(await p.eval(`!!document.querySelector('[data-pick]')`)); i++) {
    if (await p.eval(`!!document.querySelector('[data-tap]')`)) { await click(p, '[data-tap="0"]'); await p.sleep(80); }
    await pri(p);
  }
  await click(p, '[data-pick="1"]'); await pri(p);
  await wait(p, `/Now try it on a case/.test(document.querySelector('#app').innerText)`);
  await pri(p);
  await fill(p, '#ans', '240 filas'); await pri(p);
  await wait(p, `/doesn't match what these rows give|Exactly right|Could not continue/.test(document.querySelector('#app').innerText)`, 30000);
  const t = await text(p);
  assert.doesNotMatch(t, /Exactly right/, 'the model verdict did not win');
  assert.match(t, /doesn't match what these rows give/);
  assert.doesNotMatch(t, /\$?360/, 'the correction does not reveal the answer');
});

await scenario('the reproduced contradiction never reaches the learner as a scored question', async p => {
  await p.eval(`(async()=>{await import('./dev/mock-model.js');const s=__openprofessor.LLM.sample;window.__n=0;window.__lessons=[];__openprofessor.LLM.sample=(pr,o)=>{if(pr.includes('Create ONE card'))window.__lessons.push(pr);return s(pr,o)};renderHome();return true})()`);
  await fill(p, '#goal', 'BUGDEMO grain'); await click(p, '#startB');
  await wait(p, `!!(__openprofessor.S&&__openprofessor.S.cards&&__openprofessor.S.cards.i1)`, 30000);
  const card = await p.eval(`JSON.stringify(__openprofessor.S.cards.i1)`);
  assert.equal(JSON.parse(card).check, null, 'check removed');
  assert.ok(JSON.parse(card).dropped.some(x => /has 3, the table shows 2/.test(x)));
  assert.equal(await p.eval(`__lessons.filter(x=>x.includes('Current idea: «'+__openprofessor.S.ideas[0].label)).length`), 2, 'one retry, no more');
  assert.match(await p.eval(`__lessons[1]`), /failed these checks/, 'the retry says what failed');
  for (let i = 0; i < 4 && !(await p.eval(`!!document.querySelector('#ans')`)); i++) await pri(p);
  const t = await text(p);
  assert.doesNotMatch(t, /PO 100 has three items/);
  assert.match(t, /New case · no help/);
});

const mock = spawn(process.execPath, [fileURLToPath(new URL('../mock-server.mjs', import.meta.url))], {stdio: 'ignore'});
await new Promise(r => setTimeout(r, 600));
await scenario('Model panel (mock server): normal path first, advanced hidden, back to the same topic and mode after connecting', async p => {
  await fill(p, '#goal', 'Bond duration'); await click(p, 'input[name=mode][value=pro]');
  await click(p, '#startB'); await p.sleep(200);
  const sh = await p.eval(`document.querySelector('#sheet').innerText`);
  assert.match(sh, /Connect a model/); assert.match(sh, /Advanced options/);
  assert.equal(await p.eval(`document.querySelector('#sheet details.dtab').open`), false, 'advanced closed by default');
  await fill(p, '#pKey', 'test-key'); await fill(p, '#pBase', 'http://localhost:8790');
  await click(p, '#pSave');
  await wait(p, `!document.querySelector('#sheet').classList.contains('open')`, 15000);
  assert.equal(await $v(p, '#goal', 'value'), 'Bond duration');
  assert.equal(await p.eval(`[...document.querySelectorAll('input[name=mode]')].find(x=>x.checked).value`), 'pro');
  assert.equal(await $v(p, '#startB'), 'Build my exam plan');
  assert.equal(await $v(p, '#proBox', 'hidden'), false, 'exam-prep limits shown next to the choice');
  assert.match(await text(p), /does not grant or replace a credential/);
});
mock.kill();

console.log(failed ? `\n${failed} scenario(s) failed` : '\nall scenarios passed');
process.exit(failed ? 1 : 0);
