/* Screenshots of the home page and the sample lesson at desktop, tablet and phone width.
   Serve the folder first (python -m http.server 8000), then:
     node dev/test/capture.mjs <output folder> [prefix] [base url]
   The sample-lesson shots are skipped when the page has no sample lesson. */
import {launch} from './cdp.mjs';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const out = process.argv[2] || 'captures';
const prefix = process.argv[3] || 'shot';
const base = process.argv[4] || 'http://127.0.0.1:8000/';
mkdirSync(out, {recursive: true});
const sizes = [['desktop', 1440, 900, false], ['tablet', 820, 1180, false], ['phone', 390, 844, true]];
const page = await launch();
try {
  for (const [name, w, h, mobile] of sizes) {
    await page.size(w, h, mobile);
    await page.goto(base);
    await page.eval(`localStorage.clear(); sessionStorage.clear(); true`);
    await page.goto(base);
    await page.sleep(600);
    await page.shot(join(out, `${prefix}-home-${name}.png`));
    const has = await page.eval(`!!document.querySelector('#sampleB')`);
    if (!has) continue;
    await page.eval(`document.querySelector('#sampleB').click(); true`);
    await page.sleep(400);
    await page.shot(join(out, `${prefix}-sample-${name}.png`));
    await page.eval(`(()=>{const i=document.querySelector('#spIn');i.value='500';i.dispatchEvent(new Event('input'));document.querySelector('#pri').click();return true})()`);
    await page.sleep(300);
    await page.shot(join(out, `${prefix}-sample-hint-${name}.png`), name === 'phone');
  }
  /* dark theme, desktop */
  await page.size(1440, 900, false); await page.goto(base);
  await page.eval(`localStorage.clear(); localStorage.setItem('openprofessor.theme','dark'); true`); await page.goto(base); await page.sleep(600);
  await page.shot(join(out, `${prefix}-home-dark.png`));
  if (await page.eval(`!!document.querySelector('#sampleB')`)) { await page.eval(`document.querySelector('#sampleB').click(); true`); await page.sleep(300);
    await page.eval(`(()=>{const i=document.querySelector('#spIn');i.value='500';i.dispatchEvent(new Event('input'));document.querySelector('#pri').click();return true})()`); await page.sleep(300);
    await page.shot(join(out, `${prefix}-sample-hint-dark.png`)); }
  console.log('Saved to', out, page.errors.length ? '\nPage errors: ' + page.errors.join(' | ') : '');
} finally { await page.close(); }
