#!/usr/bin/env node
// Loads site/smoke.html in headless Chrome: every element is created, opened, themed in every
// palette and mode, and checked for errors. Needs Chrome or Chromium on PATH (or CHROME=path).
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
import { serve } from './serve.mjs';

const candidates = [process.env.CHROME, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].filter(Boolean);
const port = 4199;
const server = await serve(port);
let dom = '';
let ran = false;
for (const bin of candidates) {
  try {
    ({ stdout: dom } = await run(
      bin,
      ['--headless=new', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=6000', '--dump-dom', `http://localhost:${port}/site/smoke.html`],
      { encoding: 'utf8', timeout: 90000, maxBuffer: 64 * 1024 * 1024 },
    ));
    ran = true;
    break;
  } catch (e) {
    if (e.code !== 'ENOENT') {
      dom = String(e.stdout || e);
      ran = true;
      break;
    }
  }
}
server.close();
if (!ran) {
  console.error('No Chrome found; set CHROME=/path/to/chrome');
  process.exit(1);
}
const result = (dom.match(/<pre id="result">([\s\S]*?)<\/pre>/) || [])[1] || 'SMOKE:NO RESULT';
console.log(result.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
process.exit(result.startsWith('SMOKE:PASS') ? 0 : 1);
