/* Unit tests for the checks that decide whether a question may be scored. No packages needed:
     node dev/test/unit.mjs
   The app's classic scripts are loaded into one shared scope, as the page does, with no DOM. */
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const root = new URL('../../', import.meta.url);
const noop = () => {};
const el = {observe: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => []};
const ctx = vm.createContext({console, Intl, structuredClone, localStorage: {getItem: () => null, setItem: noop},
  MutationObserver: class { observe() {} }, ResizeObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} }, requestAnimationFrame: noop, addEventListener: noop, matchMedia: () => ({matches: false, addEventListener: noop}),
  document: {...el, documentElement: el, body: el, createElement: () => ({...el, style: {}})}});
for (const f of ['i18n', 'util', 'visuals', 'practice', 'dataq', 'cards'])
  vm.runInContext(readFileSync(new URL(`js/${f}.js`, root), 'utf8'), ctx, {filename: f + '.js'});
const g = code => vm.runInContext(code, ctx);
const {normData, dqEval, normQ, normCard, cardBad, dropBad, optNum, claimIssues, parseNum, gradeData, dqClamp, ansNums} = g('({normData,dqEval,normQ,normCard,cardBad,dropBad,optNum,claimIssues,parseNum,gradeData,dqClamp,ansNums})');

/* the reference case of the sample lesson */
const PO = {tables: [
  {name: 'po_lines', cols: ['po_id', 'line_no', 'line_amount'], key: ['po_id', 'line_no'], rows: [[100, 1, 500], [100, 2, 300], [101, 1, 200]]},
  {name: 'receipts', cols: ['receipt_id', 'po_id', 'line_no', 'qty_received'], key: ['receipt_id'], rows: [['R1', 100, 1, 60], ['R2', 100, 1, 40], ['R3', 100, 2, 50]]}]};
const J = kind => ({join: kind, left: 'po_lines', right: 'receipts', on: ['po_id', 'line_no']});
const ev = (data, calc) => dqEval(normData(data), calc).value;

test('reference checks on the PO data', () => {
  assert.equal(ev(PO, {agg: 'count', from: 'po_lines', where: [{col: 'po_id', eq: 100}]}), 2, 'PO 100 has two source lines');
  assert.equal(ev(PO, {agg: 'count', from: 'receipts', where: [{col: 'po_id', eq: 100}, {col: 'line_no', eq: 1}]}), 2, 'PO 100 line 1 has two receipts');
  assert.equal(ev(PO, {agg: 'sum', col: 'line_amount', from: 'po_lines'}), 1000, 'source lines sum to $1,000');
  assert.equal(ev(PO, {agg: 'count', from: J('inner')}), 3, 'inner join produces three rows');
  assert.equal(ev(PO, {agg: 'sum', col: 'line_amount', from: J('inner')}), 1300, 'sum over the inner join is $1,300');
  assert.equal(ev(PO, {agg: 'count', from: J('left')}), 4, 'left join produces four rows');
  assert.equal(ev(PO, {agg: 'sum', col: 'line_amount', from: J('left')}), 1500, 'sum over the left join is $1,500');
  assert.equal(ev(PO, {agg: 'sum', col: 'line_amount', from: J('inner'), where: [{col: 'po_id', eq: 100}, {col: 'line_no', eq: 1}]}), 1000, 'the opening question: $1,000');
});

test('COUNT(*) and COUNT(receipt_id) differ for an unmatched line after a left join', () => {
  const w = [{col: 'po_id', eq: 101}];
  assert.equal(ev(PO, {agg: 'count', from: J('left'), where: w}), 1);
  assert.equal(ev(PO, {agg: 'count_col', col: 'receipt_id', from: J('left'), where: w}), 0);
  assert.equal(ev(PO, {agg: 'count', from: J('inner'), where: w}), 0, 'zero matches is a valid count');
});

test('duplicate amounts on distinct PO lines are both summed', () => {
  const d = {tables: [{name: 'po_lines', cols: ['po_id', 'line_no', 'line_amount'], key: ['po_id', 'line_no'], rows: [[200, 1, 250], [200, 2, 250]]}]};
  assert.equal(ev(d, {agg: 'sum', col: 'line_amount', from: 'po_lines'}), 500);
  assert.equal(ev(d, {agg: 'count_distinct', col: 'line_amount', from: 'po_lines'}), 1, 'DISTINCT would hide a real line');
});

test('data problems: missing grain, repeated key, ragged rows, ambiguous column', () => {
  assert.ok(normData({tables: [{name: 't', cols: ['a'], rows: [[1]]}]}).problems.length, 'no key');
  assert.ok(normData({tables: [{name: 't', cols: ['a', 'b'], key: ['a'], rows: [[1, 2], [1, 3]]}]}).problems.length, 'repeated key');
  assert.ok(normData({tables: [{name: 't', cols: ['a', 'b'], key: ['a'], rows: [[1]]}]}).problems.length, 'ragged row');
  assert.throws(() => dqEval(normData(PO), {agg: 'sum', col: 'qty', from: 'receipts'}), 'missing column');
  const amb = {tables: [{name: 'a', cols: ['id', 'v'], key: ['id'], rows: [[1, 1]]}, {name: 'b', cols: ['id', 'v'], key: ['id'], rows: [[1, 2]]}]};
  assert.throws(() => dqEval(normData(amb), {agg: 'sum', col: 'v', from: {join: 'inner', left: 'a', right: 'b', on: ['id']}}), 'ambiguous column');
  assert.equal(ev(amb, {agg: 'sum', col: 'b.v', from: {join: 'inner', left: 'a', right: 'b', on: ['id']}}), 2, 'qualified column works');
  assert.throws(() => dqEval(normData(PO), {agg: 'sum', col: 'line_amount', from: 'po_lines', where: [{col: 'po_id', eq: 999}]}), 'SUM over no rows is refused');
});

test('numbers in options compare as numbers', () => {
  for (const s of ['$1,000', '1000', '1,000.00', '1 000', '$1000.0']) assert.equal(optNum(s), 1000, s);
  assert.equal(optNum('three'), 3); assert.equal(optNum('0'), 0); assert.equal(parseNum('0'), 0);
  assert.ok(Number.isNaN(optNum('between 2 and 3')));
});

const q1 = extra => ({prompt: 'PO 100, line 1, has two receipts. After an INNER JOIN on po_id and line_no, what does SUM(line_amount) return for po_id 100 and line_no 1?',
  kind: 'open', answer: 'The line appears twice, so the sum is {answer}.', data: PO,
  calc: {agg: 'sum', col: 'line_amount', from: J('inner'), where: [{col: 'po_id', eq: 100}, {col: 'line_no', eq: 1}]}, unit: '$', ...extra});

test('a checked open question gets its accepted value from the data', () => {
  const q = normQ(q1());
  assert.equal(q.bad, undefined, String(q.bad));
  assert.equal(q.num, 1000);
  assert.match(q.answer, /\$1,000/);
});

test('choice: the correct value must appear exactly once and be the one marked', () => {
  const ok = normQ(q1({kind: 'choice', options: ['$500', '$1,000', '$1,300'], correct: 1}));
  assert.equal(ok.bad, undefined, String(ok.bad));
  assert.ok(normQ(q1({kind: 'choice', options: ['$500', '$1,300'], correct: 1})).bad, 'missing');
  assert.ok(normQ(q1({kind: 'choice', options: ['$1,000', '1000', '$500'], correct: 0})).bad, 'twice, in another format');
  assert.ok(normQ(q1({kind: 'choice', options: ['$500', '$1,000'], correct: 0})).bad, 'marked option disagrees');
});

test('the question must state its join, filters and aggregation', () => {
  assert.ok(normQ(q1({prompt: 'What does the join return for PO 100 line 1?'})).bad);
  assert.ok(normQ(q1({prompt: 'After an INNER JOIN, what does SUM(line_amount) return?'})).bad, 'filters not stated');
});

test('facts in the prompt are filled from the data; unknown placeholders fail', () => {
  const q = normQ(q1({prompt: 'PO 100 has {n} lines. After an INNER JOIN, what does SUM(line_amount) return for po_id 100 and line_no 1?',
    facts: [{key: 'n', calc: {agg: 'count', from: 'po_lines', where: [{col: 'po_id', eq: 100}]}}]}));
  assert.equal(q.bad, undefined, String(q.bad));
  assert.match(q.prompt, /PO 100 has 2 lines/);
  assert.ok(normQ(q1({prompt: 'PO 100 has {lines} lines. INNER JOIN SUM(line_amount) for 100 and 1?'})).bad);
});

test('an explanation that states another number than the computed one fails', () => {
  assert.ok(normQ(q1({answer: 'The sum is 500.'})).bad);
});

test('traps: a known wrong value maps to a targeted hint; a trap equal to the answer is dropped', () => {
  const q = normQ(q1({traps: [
    {calc: {agg: 'sum', col: 'line_amount', from: 'po_lines', where: [{col: 'po_id', eq: 100}, {col: 'line_no', eq: 1}]}, label: 'the line amount', hint: 'How many joined rows carry it?'},
    {calc: {agg: 'sum', col: 'line_amount', from: J('inner'), where: [{col: 'po_id', eq: 100}, {col: 'line_no', eq: 1}]}, hint: 'x'}]}));
  assert.equal(q.traps.length, 1); assert.equal(q.traps[0].v, 500);
});

/* reported by a tester: with a fake model, "3 filas" was accepted when the rows gave 2 */
const q2 = extra => normQ({prompt: 'After an INNER JOIN of po_lines and receipts on po_id and line_no, how many rows does COUNT(*) return for po_id 100 and line_no 1?',
  kind: 'open', answer: 'Each receipt makes one row, so {answer}.', data: PO, calc: {agg: 'count', from: J('inner'), where: [{col: 'po_id', eq: 100}, {col: 'line_no', eq: 1}]}, ...extra});
const MODEL_SAYS_YES = {verdict: 'correct', affirm: 'Right!', diagnosis: '', hint: ''};

test('the computed count has the last word over the model verdict', () => {
  const q = q2();
  assert.equal(q.bad, undefined, String(q.bad)); assert.equal(q.num, 2);
  for (const a of ['3 filas', '3 rows', 'tres filas', 'three', 'I think 3 because each receipt repeats the line']) {
    assert.equal(gradeData(q, a)?.verdict === 'correct', false, a);
    assert.equal(dqClamp(q, a, MODEL_SAYS_YES).verdict, 'wrong', a);
  }
  for (const a of ['2', '2 filas', 'dos filas', 'two rows', 'PO 100 line 1 gives 2 rows']) assert.notEqual(dqClamp(q, a, MODEL_SAYS_YES).verdict, 'wrong', a);
  assert.equal(gradeData(q, '2 filas').verdict, 'correct', 'a single right number is graded without the model');
  assert.equal(dqClamp(q, 'one row per receipt', MODEL_SAYS_YES).verdict, 'partial', 'reasoning with no number is not full credit');
  assert.doesNotMatch(dqClamp(q, '3', MODEL_SAYS_YES).hint, /\b2\b/, 'the correction does not give the answer away');
});

test('a wrong option in a checked choice question is never marked correct by the model', () => {
  const q = q2({kind: 'choice', options: ['1', '2', '3'], correct: 1});
  assert.equal(q.bad, undefined, String(q.bad));
  assert.equal(dqClamp(q, 2, MODEL_SAYS_YES).verdict, 'wrong');
  assert.equal(gradeData(q, 1).verdict, 'correct');
});

test('numbers are read from free answers', () => {
  assert.deepEqual([...ansNums('3 filas')], [3]); assert.deepEqual([...ansNums('tres filas')], [3]);
  assert.deepEqual([...ansNums('una fila por cada recibo')], []); assert.deepEqual([...ansNums('una fila')], [1]);
  assert.deepEqual([...ansNums('$1,000 in total')], [1000]); assert.deepEqual([...ansNums('no sé')], []);
});

/* the defect seen in testing: a table shows PO 100 on two rows; the question claims three, and offers one or three */
const BUG = {format: 'example', title: 'Grain', beats: [{text: 'PO lines', visual: {type: 'table', cols: ['po_id', 'line_no', 'line_amount'], rows: [['100', '1', '500'], ['100', '2', '300'], ['101', '1', '200']]}}],
  check: {prompt: 'PO 100 has three items. How many items does PO 100 have?', kind: 'choice', options: ['one', 'three'], correct: 1, answer: 'Three items.'},
  transfer: {prompt: 'A student borrows two books. Which table is finer, students or loans?', kind: 'open', answer: 'Loans.'}};

test('the reproduced contradiction is caught and never scored', () => {
  const card = normCard(structuredClone(BUG), null);
  assert.ok(card.check.bad, 'check flagged');
  assert.ok(card.check.bad.some(x => /has 3, the table shows 2/.test(x)), String(card.check.bad));
  assert.ok(cardBad(card));
  dropBad(card);
  assert.equal(card.check, null, 'removed after the retry');
  assert.ok(card.transfer && !card.transfer.bad, 'the sound question survives');
  assert.ok(card.dropped.length);
});

test('a "how many" choice with no option matching the rows is caught even without a false claim', () => {
  assert.ok(claimIssues('How many lines does PO 100 have?', [{cols: ['po_id'], rows: [['100'], ['100'], ['101']]}], ['1', '3']).length);
  assert.equal(claimIssues('How many lines does PO 100 have?', [{cols: ['po_id'], rows: [['100'], ['100'], ['101']]}], ['1', '2']).length, 0);
  assert.equal(claimIssues('PO 100 has two lines.', [{cols: ['po_id'], rows: [['100'], ['100']]}]).length, 0);
});

test('a choice question whose correct text is duplicated is not scorable', () => {
  assert.ok(normQ({prompt: 'x?', kind: 'choice', options: ['A', 'a', 'B'], correct: 0, answer: 'A'}).bad);
});

test('beats that only reveal text are merged unless "Easier to read" is on', () => {
  const c = {format: 'example', title: 't', beats: [{text: 'One.'}, {text: 'Two.'}, {text: 'Three.', tap: {q: 'q', options: ['a', 'b'], correct: 0, why: ''}}],
    check: {prompt: 'p', kind: 'open', answer: 'a'}};
  assert.equal(normCard(structuredClone(c), null).beats.length, 2);
  assert.equal(normCard(structuredClone(c), null, {adhd: true}).beats.length, 3);
});

test('a diagnostic is kept with its per-option reasons; a broken one is dropped', () => {
  const c = {format: 'example', title: 't', beats: [{text: 'b'}], check: {prompt: 'p', kind: 'open', answer: 'a'},
    diagnostic: {q: 'Predict', options: ['A', 'B'], correct: 1, why: ['wa', 'wb'], reason: {q: 'Why?', options: ['r1', 'r2'], correct: 0, why: ['', 'no']}}};
  const card = normCard(structuredClone(c), null);
  assert.equal(card.diag.correct, 1); assert.equal(card.diag.reason.correct, 0);
  c.diagnostic.correct = 5;
  assert.equal(normCard(structuredClone(c), null).diag, undefined);
});
