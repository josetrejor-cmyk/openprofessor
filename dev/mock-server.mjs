// OpenProfessor dev helper: a local server that speaks both model APIs OpenProfessor supports, with fixed answers.
// Lets you test the Model panel and streaming without a key or a GPU:
//   node dev/mock-server.mjs            -> http://localhost:8790
//   Anthropic API:      key "test-key", Advanced address http://localhost:8790
//   OpenAI-compatible:  address http://localhost:8790/v1, any model name
import http from 'node:http';
import { respond } from './mock-model.js';

const PORT = +process.env.PORT || 8790;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type,authorization,x-api-key,anthropic-version,anthropic-beta,anthropic-dangerous-direct-browser-access',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const chunks = (s, n = 40) => { const o = []; for (let i = 0; i < s.length; i += n) o.push(s.slice(i, i + n)); return o; };
const log = [];

http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  let body = ''; for await (const c of req) body += c;
  const json = body ? JSON.parse(body) : {};
  if (req.method === 'GET' && req.url === '/log') { res.writeHead(200, { ...cors, 'content-type': 'application/json' }); return res.end(JSON.stringify(log)); }
  if (req.method === 'GET' && req.url === '/v1/models') {
    res.writeHead(200, { ...cors, 'content-type': 'application/json' });
    return res.end(JSON.stringify({ data: [{ id: 'mock-large' }, { id: 'mock-small' }] }));
  }
  if (req.method === 'POST' && req.url === '/v1/messages') {
    log.push({ api: 'anthropic', headers: { key: req.headers['x-api-key'], version: req.headers['anthropic-version'], beta: req.headers['anthropic-beta'] || '', direct: req.headers['anthropic-dangerous-direct-browser-access'] }, model: json.model, max_tokens: json.max_tokens, effort: json.output_config && json.output_config.effort, fallbacks: json.fallbacks, stream: json.stream });
    if (req.headers['x-api-key'] !== 'test-key') {
      res.writeHead(401, { ...cors, 'content-type': 'application/json' });
      return res.end(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }));
    }
    const prompt = json.messages[0].content; const text = /single word OK/.test(prompt) ? 'OK' : respond(prompt);
    res.writeHead(200, { ...cors, 'content-type': 'text/event-stream' });
    const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    ev('message_start', { message: { id: 'msg_mock', model: json.model, usage: { input_tokens: Math.ceil(prompt.length / 4), output_tokens: 1 } } });
    ev('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '' } });
    ev('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: 'This must not reach the page {"t":"idea"}' } });
    ev('content_block_stop', { index: 0 });
    ev('content_block_start', { index: 1, content_block: { type: 'text', text: '' } });
    for (const c of chunks(text)) { await wait(3); ev('content_block_delta', { index: 1, delta: { type: 'text_delta', text: c } }); }
    ev('content_block_stop', { index: 1 });
    ev('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: Math.ceil(text.length / 4) } });
    ev('message_stop', {});
    return res.end();
  }
  if (req.method === 'POST' && req.url === '/v1/chat/completions') {
    log.push({ api: 'openai', auth: req.headers.authorization || '', model: json.model, stream: json.stream, max_tokens: json.max_tokens, max_completion_tokens: json.max_completion_tokens, temperature: json.temperature });
    // "strict-*" models behave like newer OpenAI reasoning models; "small-cap-*" models accept at most 8192 output tokens
    const bad = msg => { res.writeHead(400, { ...cors, 'content-type': 'application/json' }); res.end(JSON.stringify({ error: { message: msg, type: 'invalid_request_error' } })); };
    if (/^strict/.test(json.model) && json.max_tokens != null) return bad("Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead.");
    if (/^strict/.test(json.model) && json.temperature != null) return bad("Unsupported value: 'temperature' does not support 0.4 with this model. Only the default (1) value is supported.");
    if (/^small-cap/.test(json.model) && (json.max_tokens || 0) > 8192) return bad('Invalid max_tokens value, the valid range of max_tokens is [1, 8192]');
    const prompt = json.messages[0].content; const text = /single word OK/.test(prompt) ? 'OK' : respond(prompt);
    res.writeHead(200, { ...cors, 'content-type': 'text/event-stream' });
    const send = d => res.write(`data: ${JSON.stringify(d)}\n\n`);
    // a local reasoning model writes its thinking inline; OpenProfessor must hide it
    for (const c of chunks('<think>Let me plan {"t":"idea","label":"leak"} carefully.</think>\n', 9)) { await wait(2); send({ model: json.model, choices: [{ index: 0, delta: { content: c } }] }); }
    for (const c of chunks(text, 33)) { await wait(3); send({ model: json.model, choices: [{ index: 0, delta: { content: c } }] }); }
    send({ model: json.model, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: Math.ceil(prompt.length / 4), completion_tokens: Math.ceil(text.length / 4) } });
    res.write('data: [DONE]\n\n');
    return res.end();
  }
  res.writeHead(404, cors); res.end();
}).listen(PORT, () => console.log(`OpenProfessor mock model server on http://localhost:${PORT}`));
