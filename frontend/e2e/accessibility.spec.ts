import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { hydrated, newUser, register } from './fixtures';

/** One page of every type. The account page needs a session and is checked separately below. */
const PAGES = [
  ['dashboard', '/'],
  ['learning paths', '/paths'],
  ['domain', '/learn/angular'],
  ['lesson', '/learn/html/accessibility'],
  ['lesson with diagram', '/learn/javascript/event-loop'],
  ['diagram list', '/diagrams'],
  ['diagram', '/diagrams/js-event-loop'],
  ['library', '/library'],
  ['interview bank', '/interview'],
  ['sign in', '/login'],
  ['register', '/register'],
  ['not found', '/no-such-page-here'],
] as const;

const SIZES = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

const THEMES = ['dark', 'light'] as const;

async function audit(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n    ')}`);
  expect(summary, summary.join('\n')).toEqual([]);
}

for (const theme of THEMES) {
  for (const size of SIZES) {
    test.describe(`axe · ${theme} · ${size.name}`, () => {
      test.use({ viewport: { width: size.width, height: size.height } });
      test.beforeEach(async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem('fsm.theme', t), theme);
      });
      for (const [label, url] of PAGES) {
        test(label, async ({ page }) => {
          await page.goto(url);
          await hydrated(page);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          await audit(page);
        });
      }
      test('account', async ({ page }) => {
        await register(page, newUser(`axe-${theme}-${size.name}`));
        await page.goto('/account');
        await hydrated(page);
        await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();
        await audit(page);
      });
    });
  }
}

test('axe · open search palette and open mobile navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await hydrated(page);
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await audit(page);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await audit(page);
});
