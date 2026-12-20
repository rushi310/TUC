// Runs every HTML example that logs to the console and compares it with the claimed output,
// as written and with a doctype in front (standards mode). node scripts/authoring/probe-console.mjs <domain>
import { chromium } from 'playwright';
import { createServer } from 'node:http';

const { importTs } = await import('../content-bundle.mjs');
const { LESSONS } = await importTs(`export { LESSONS } from './src/app/content/lessons';`);
const pages = [];
for (const [key, load] of Object.entries(LESSONS)) {
  if (!key.startsWith(process.argv[2] + '/')) continue;
  for (const e of (await load()).examples) {
    if (e.language !== 'html' || !e.code.includes('console.log')) continue;
    const variants = /^\s*(<!--.*?-->\s*)*<!doctype/is.test(e.code) ? [e.code] : [e.code, '<!doctype html>' + e.code];
    variants.forEach((html, i) => pages.push({ key, e, html, mode: i || variants.length === 1 ? 'standards' : 'as written' }));
  }
}
const server = createServer((req, res) => {
  const page = pages[Number(req.url.slice(1))];
  res.writeHead(page ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' }).end(page?.html ?? '');
}).listen(0);
const browser = await chromium.launch();
let same = 0;
async function worker(queue) {
  for (let i = queue.next(); !i.done; i = queue.next()) {
    const index = i.value, { key, e, mode } = pages[index];
    const page = await browser.newPage();
    const logs = [];
    const claimed = e.output.trim();
    const matches = () => logs.join('\n').trim() === claimed;
    page.on('console', (m) => m.type() === 'error' && m.text().startsWith('Failed to load') || logs.push(m.text()));
    page.on('pageerror', (m) => logs.push('ERROR ' + m.message));
    await page.goto(`http://localhost:${server.address().port}/${index}`, { waitUntil: 'load' });
    for (const end = Date.now() + 1500; !matches() && Date.now() < end; ) await page.waitForTimeout(25);
    if (matches()) same++;
    else console.log(`DIFF ${key} — ${e.title} (${mode})\n--- actual\n${logs.join('\n')}\n--- claimed\n${claimed}\n`);
    await page.close();
  }
}
const queue = pages.keys();
await Promise.all([1, 2, 3].map(() => worker(queue)));
console.log(same, 'of', pages.length, 'runs match exactly');
await browser.close();
server.close();
