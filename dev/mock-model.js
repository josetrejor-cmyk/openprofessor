/* OpenProfessor dev helper: a fake model that answers every kind of request with fixed, valid output.
   Use it to click through the whole app without an API key:
     open the browser console on OpenProfessor and run   await import('./dev/mock-model.js')
   It never sends anything over the network. */
const CANNED = {
  map: [
    '{"t":"meta","title":"Interés compuesto","scope":"Calcular interés compuesto anual.","readings":[]}',
    '{"t":"idea","label":"Interés sobre interés","kind":"core","apply":"calcular saldo tras n años"}',
    '{"t":"idea","label":"Tasa y periodo deben coincidir","kind":"exception","apply":"convertir tasa anual a mensual"}',
    '{"t":"idea","label":"Regla del 72","kind":"core","apply":"estimar tiempo de duplicación"}',
    '{"t":"pending","items":["Interés continuo"]}'].join('\n'),
  lesson: JSON.stringify({format: 'example', title: 'El interés genera interés',
    beats: [{text: 'Con interés compuesto, cada año ganas interés **también** sobre el interés anterior.',
      visual: {type: 'chart', kind: 'line', title: 'Saldo', unit: '$', x: ['0', '1', '2', '3'], series: [{name: 'Compuesto', values: [1000, 1100, 1210, 1331]}, {name: 'Simple', values: [1000, 1100, 1200, 1300]}], data: 'illustrative'}},
      {text: 'La fórmula es \\(A=P(1+r)^n\\).', tap: {q: '¿Sobre qué se calcula el interés del año 2?', options: ['Solo el capital', 'Capital más interés del año 1'], correct: 1, why: 'El interés se suma al capital.'}}],
    example: {setup: 'Inviertes $1000 al 10%.', steps: ['Año 1: 1100', 'Año 2: 1210'], result: 'Tras 2 años: $1,210'},
    guided: {setup: 'Inviertes $200 al 50% anual.', steps: [
      {q: '¿Saldo tras 1 año?', kind: 'number', expr: '200*1.5', answer: 300, unit: '$', why: '200 × 1.5'},
      {q: 'Factor de crecimiento', kind: 'number', expr: '5/2', answer: 2.5, unit: '', why: 'Prueba de coma decimal'}]},
    check: {prompt: '¿Cuánto tienes tras 2 años con $500 al 10%?', kind: 'open', answer: '605', misconceptions: ['interés simple'], figures: [{label: 'saldo', expr: '500*1.1*1.1', value: 605}]},
    transfer: {prompt: 'Una población de 100 crece 20% al año. ¿Cuántos en 2 años?', kind: 'open', answer: '144', misconceptions: [], figures: [{label: 'p', expr: '100*1.2*1.2', value: 144}]}}),
  grading: p => JSON.stringify({verdict: /<<<ANSWER\n\s*(605|144)\b/.test(p) ? 'correct' : 'wrong', diagnosis: 'Sumaste el interés solo una vez.', hint: '¿Qué pasa con el interés del primer año?', affirm: 'Correcto: el interés se acumula.', etype: 'model', belief: 'Cree que el interés se calcula siempre sobre el capital inicial.'}),
  teach: JSON.stringify({visual: null, explanation: '- Cada año el saldo crece.\n- El interés nuevo incluye el anterior.', question: {prompt: '¿Saldo tras 2 años con $100 al 10%?', kind: 'open', answer: '121', misconceptions: []}}),
  why: '## Razonamiento\nEl interés se reinvierte.\n## Detalles y excepciones\nLa tasa debe coincidir con el periodo.\n## Fuentes\nUn libro de finanzas básico.',
  path: ['{"t":"meta","title":"Finanzas personales","target":"Podrás planear tus ahorros."}',
    '{"t":"level","n":1,"name":"Fundamentos","capstone":"Plan de ahorro de un año"}',
    '{"t":"module","id":"m1","level":1,"title":"Interés compuesto","outcome":"Podrás calcular saldos","topics":["tasa","periodo"],"prereqs":[]}',
    '{"t":"module","id":"m2","level":1,"title":"Presupuesto","outcome":"Podrás armar un presupuesto","topics":["ingresos"],"prereqs":["m1"]}',
    '{"t":"level","n":2,"name":"Intermedio","capstone":"Plan de inversión"}',
    '{"t":"module","id":"m3","level":2,"title":"Inversión","outcome":"Podrás comparar fondos","topics":["riesgo"],"prereqs":["m2"]}'].join('\n'),
  audit: JSON.stringify({missing: []}),
};
/* table lessons: a goal that mentions "join" gets a card whose questions carry their data (checked by dataq.js);
   a goal with BUGDEMO gets the contradiction seen in testing (a table shows PO 100 twice, the question says three) */
const PO = {tables: [
  {name: 'po_lines', title: 'PO lines', cols: ['po_id', 'line_no', 'line_amount'], key: ['po_id', 'line_no'], rows: [[100, 1, 500], [100, 2, 300], [101, 1, 200]]},
  {name: 'receipts', title: 'Receipts', cols: ['receipt_id', 'po_id', 'line_no', 'qty_received'], key: ['receipt_id'], rows: [['R1', 100, 1, 60], ['R2', 100, 1, 40], ['R3', 100, 2, 50]]}]};
const HOTEL = {tables: [
  {name: 'bookings', title: 'Bookings', cols: ['booking_id', 'amount'], key: ['booking_id'], rows: [['B7', 120], ['B8', 90]]},
  {name: 'guests', title: 'Guests', cols: ['booking_id', 'guest'], key: ['booking_id', 'guest'], rows: [['B7', 'Ana'], ['B7', 'Luis'], ['B7', 'Mei'], ['B8', 'Omar']]}]};
const JOIN = {join: 'inner', left: 'po_lines', right: 'receipts', on: ['po_id', 'line_no']};
const L1 = [{col: 'po_id', eq: 100}, {col: 'line_no', eq: 1}];
const TABLE_CARD = {format: 'example', title: 'A join repeats a row once per match',
  diagnostic: {q: 'PO 100, line 1, has two receipts. After joining PO lines to receipts, how many rows does that line become?', options: ['One', 'Two', 'Three'], correct: 1,
    why: ['A join does not collapse matches into one row.', 'Each receipt pairs with the line once.', 'Only the receipts of line 1 match it.'],
    reason: {q: 'Why?', options: ['Each matching receipt produces its own joined row', 'SQL always doubles joined rows'], correct: 0, why: ['', 'Rows repeat once per match, not a fixed number of times.']}},
  beats: [{text: 'A join pairs every row on the left with every matching row on the right.'}, {text: 'Two receipts for one line give two joined rows.'}, {text: 'SUM adds every joined row, so a repeated amount counts twice.', tap: {q: 'Which rows does SUM add?', options: ['The joined rows', 'The source rows'], correct: 0, why: 'It adds what is in the result.'}}],
  example: {setup: 'PO 100 line 1 joined to its receipts.', steps: ['Find the matches', 'Copy the line onto each match', 'Add up'], result: 'Two rows of $500.'},
  check: {prompt: 'After an INNER JOIN on po_id and line_no, what does SUM(line_amount) return for PO 100, line 1?', kind: 'choice', options: ['$500', '$1,000', '$1,300'], correct: 1,
    answer: 'Two joined rows carry $500 each, so SUM returns {answer}.', data: PO, calc: {agg: 'sum', col: 'line_amount', from: JOIN, where: L1}, unit: '$'},
  transfer: {prompt: 'After an INNER JOIN of bookings and guests on booking_id, what does SUM(amount) return for booking B7?', kind: 'open',
    answer: 'Three joined rows carry $120 each: {answer}.', data: HOTEL, calc: {agg: 'sum', col: 'amount', from: {join: 'inner', left: 'bookings', right: 'guests', on: ['booking_id']}, where: [{col: 'booking_id', eq: 'B7'}]}, unit: '$',
    traps: [{calc: {agg: 'sum', col: 'amount', from: 'bookings', where: [{col: 'booking_id', eq: 'B7'}]}, label: 'what the booking is worth, not what the query returns', hint: 'How many joined rows carry the $120?', belief: 'Believes SUM over a join returns the source amount.'}]}};
const BUG_CARD = {format: 'example', title: 'Grain of PO lines',
  beats: [{text: 'Each row of PO lines is one line of an order.', visual: {type: 'table', cols: ['po_id', 'line_no', 'line_amount'], rows: [['100', '1', '500'], ['100', '2', '300'], ['101', '1', '200']]}}],
  check: {prompt: 'PO 100 has three items. How many items does PO 100 have?', kind: 'choice', options: ['one', 'three'], correct: 1, answer: 'Three.'},
  transfer: {prompt: 'Students and loans: a student borrows two books. Which table is finer, and which key links them?', kind: 'open', answer: 'Loans is finer; student_id links them.'}};
const featOf = p => p.includes('Design the map of ONE session') || p.includes('Problems found:') ? 'map'
  : p.includes('Create ONE card') ? 'lesson' : p.includes("Evaluate a learner's answer") ? 'grading'
  : p.includes('needs the direct explanation') ? 'teach' : p.includes('Explain in depth') ? 'why'
  : p.includes('curriculum designer') ? 'path' : p.includes('expert examiner in') ? 'audit' : 'other';
export function respond(prompt) { const f = featOf(prompt);
  if (f === 'lesson' && /goal: «[^»]*BUGDEMO/.test(prompt)) return JSON.stringify(BUG_CARD);
  if (f === 'lesson' && /goal: «[^»]*join/i.test(prompt)) return JSON.stringify(TABLE_CARD);
  const c = CANNED[f]; return typeof c === 'function' ? c(prompt) : (c || '{}'); }
export async function sample(prompt, opt = {}) {
  const text = respond(prompt);
  for (let i = 0; i < text.length; i += 60) {
    await new Promise(r => setTimeout(r, 4));
    if (opt.signal && opt.signal.aborted) throw {code: 'cancelled'};
    opt.onText && opt.onText({text: text.slice(0, i + 60), delta: text.slice(i, i + 60)});
  }
  return {text, modelTierApplied: opt.modelTier, modelApplied: 'mock'};
}
if (typeof window !== 'undefined' && !globalThis.OPENPROFESSOR_MOCK_NO_CONNECT) {
  const app = window.__openprofessor || window.__may;
  app.LLM.sample = sample; app.LLM.provider = 'claude';
  console.info('OpenProfessor: mock model connected. Nothing is sent over the network.');
}
