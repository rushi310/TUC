// node scripts/authoring/audit-domain.mjs <domain> [port], after a fresh `npx ng build`.
// Starts the built server, waits until it answers, audits, and always stops it again.
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';

const repo = `${import.meta.dirname}/../..`;
const domain = process.argv[2];
const port = Number(process.argv[3] ?? 4330);
const base = `http://localhost:${port}`;
const server = spawn('node', [`${repo}/dist/TUC/server/server.mjs`], { env: { ...process.env, PORT: port, NG_ALLOWED_HOSTS: 'localhost' } });
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => String(d).includes('listening') && resolve());
  server.on('exit', (c) => reject(new Error('server exited ' + c)));
});

const lessons = readdirSync(`${repo}/src/app/content/lessons/${domain}`).map((f) => `/learn/${domain}/` + f.replace('.lesson.ts', ''));
const routes = [...lessons, `/learn/${domain}`, `/interview?domain=${domain}`, '/', '/library'];
const browser = await chromium.launch();
let total = 0;
let failed = false;

async function audit(label, theme, viewport) {
  const ctx = await browser.newContext({ viewport });
  await ctx.addInitScript((t) => localStorage.setItem('fsm.theme', t), theme);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => ((failed = true), console.log(label, 'page error', e.message)));
  page.on('console', (m) => m.type() === 'error' && ((failed = true), console.log(label, page.url(), m.text())));
  for (const r of routes) {
    await page.goto(base + r, { waitUntil: 'networkidle' });
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    total += violations.length;
    for (const v of violations) console.log(`[${label}] ${r} ${v.id} ${v.impact}`, v.nodes.slice(0, 2).map((n) => n.target.join(' ') + ' | ' + n.failureSummary.split('\n')[1].trim()));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 0) console.log(`[${label}] ${r} scrolls sideways by ${overflow}px`);
  }
  await ctx.close();
}

try {
  await Promise.all([
    audit('dark', 'dark', { width: 1440, height: 900 }),
    audit('light', 'light', { width: 1440, height: 900 }),
    audit('phone', 'dark', { width: 390, height: 844 }),
  ]);
  console.log(`${routes.length} pages x 3, violations: ${total}, errors: ${failed}`);

} finally {
  await browser.close();
  server.kill();
}
