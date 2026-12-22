// Lists the innermost elements that make pages wider than a phone screen.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const repo = `${import.meta.dirname}/../..`;
const routes = process.argv.slice(2);
const server = spawn('node', [`${repo}/dist/TUC/server/server.mjs`], { env: { ...process.env, PORT: 4332, NG_ALLOWED_HOSTS: 'localhost' } });
await new Promise((ok, no) => { server.stdout.on('data', (d) => String(d).includes('listening') && ok()); server.on('exit', no); });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  for (const r of routes) {
    await page.goto('http://localhost:4332' + r, { waitUntil: 'networkidle' });
    console.log(r, await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const clipped = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false; };
      const wide = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > w + 1 && !clipped(el));
      return wide.filter((el) => !wide.some((o) => o !== el && el.contains(o))).map((el) => `${el.parentElement.className}>${el.tagName}.${el.className} ${Math.round(el.getBoundingClientRect().right)} ${el.textContent.trim().slice(0, 160)}`);
    }));
  }
} finally { await browser.close(); server.kill(); }
