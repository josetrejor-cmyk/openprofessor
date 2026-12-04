/* OpenProfessor dev helper: drives a headless Chromium through the DevTools protocol, with no npm packages.
   Used by dev/test/e2e.mjs and dev/test/capture.mjs. Set CHROME to the browser's path if it is not found. */
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir, homedir} from 'node:os';
import {join} from 'node:path';

function findChrome() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME;
  const c = [
    join(homedir(), 'AppData/Local/ms-playwright/chromium-1217/chrome-win64/chrome.exe'),
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
  const f = c.find(existsSync);
  if (!f) throw new Error('No Chromium found. Set CHROME to the path of a Chrome or Chromium executable.');
  return f;
}

export async function launch() {
  const dir = mkdtempSync(join(tmpdir(), 'op-cdp-'));
  const proc = spawn(findChrome(), ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
    '--disable-gpu', '--hide-scrollbars', '--user-data-dir=' + dir, 'about:blank'], {stdio: 'ignore'});
  let port = null;
  for (let i = 0; i < 100 && !port; i++) {
    await new Promise(r => setTimeout(r, 100));
    try { port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch (e) {}
  }
  if (!port) { proc.kill(); throw new Error('Chromium did not start'); }
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const pg = list.find(x => x.type === 'page');
  const ws = new WebSocket(pg.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const wait = new Map(); const handlers = [];
  ws.onmessage = ev => { const m = JSON.parse(ev.data);
    if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
    else if (m.method) handlers.forEach(h => h(m)); };
  const send = (method, params = {}) => new Promise((res, rej) => { const k = ++id; wait.set(k, {res, rej}); ws.send(JSON.stringify({id: k, method, params})); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  const requests = []; const errors = [];
  handlers.push(m => {
    if (m.method === 'Network.requestWillBeSent') requests.push({url: m.params.request.url, method: m.params.request.method});
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
  });
  const page = {
    send, requests, errors,
    async goto(url) { const done = new Promise(r => { const h = m => { if (m.method === 'Page.loadEventFired') { handlers.splice(handlers.indexOf(h), 1); r(); } }; handlers.push(h); });
      await send('Page.navigate', {url}); await done; await page.sleep(300); },
    async eval(expr) { const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true});
      if (r.exceptionDetails) throw new Error('In page: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; },
    async size(w, h, mobile = false) { await send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: 1, mobile}); },
    async shot(file, full = false) { const {writeFileSync} = await import('node:fs');
      const r = await send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: full});
      writeFileSync(file, Buffer.from(r.data, 'base64')); },
    /* real key presses, so focus order and keyboard handlers are exercised */
    async key(k) { const codes = {Tab: 9, Enter: 13, Escape: 27, ' ': 32};
      const p = {key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: codes[k] || 0};
      await send('Input.dispatchKeyEvent', {type: 'keyDown', ...p, ...(k === 'Enter' ? {text: '\r'} : k === ' ' ? {text: ' '} : {})});
      await send('Input.dispatchKeyEvent', {type: 'keyUp', ...p}); },
    async type(text) { await send('Input.insertText', {text}); },
    sleep: ms => new Promise(r => setTimeout(r, ms)),
    async close() { try { ws.close(); } catch (e) {} proc.kill(); await page.sleep(300); try { rmSync(dir, {recursive: true, force: true}); } catch (e) {} }
  };
  return page;
}
