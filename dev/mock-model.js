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
const featOf = p => p.includes('Design the map of ONE session') || p.includes('Problems found:') ? 'map'
  : p.includes('Create ONE card') ? 'lesson' : p.includes("Evaluate a learner's answer") ? 'grading'
  : p.includes('needs the direct explanation') ? 'teach' : p.includes('Explain in depth') ? 'why'
  : p.includes('curriculum designer') ? 'path' : p.includes('expert examiner in') ? 'audit' : 'other';
export function respond(prompt) { const c = CANNED[featOf(prompt)]; return typeof c === 'function' ? c(prompt) : (c || '{}'); }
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
