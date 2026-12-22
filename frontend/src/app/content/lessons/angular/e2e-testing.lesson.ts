import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'e2e-testing',
  title: 'E2E Testing',
  level: 'advanced',
  minutes: 25,
  summary: 'Testing the whole application in a real browser: Playwright and Cypress, finding elements, page objects, sign-in, the pipeline and stable tests.',

  definition: [
    'An end-to-end test operates the finished application in a browser like a user and checks complete processes, including routes, server and database.',
    'Protractor, the former tool of Angular, has been discontinued. Today, Playwright and Cypress are common.',
  ],
  why: [
    'Unit tests can all pass although the application does not start, for example because of a wrong setting. Only an end-to-end test notices it.',
  ],
  internals: [
    'Playwright controls Chromium, Firefox and WebKit from outside, runs tests in parallel and waits automatically until elements are ready.',
    'Cypress runs in the browser itself, has a convenient interface and is strong when developing.',
    'Find elements with `getByRole`, `getByLabel` and `getByText`. If that is not possible, use `data-testid`.',
    'Expectations such as `await expect(locator).toHaveText(...)` repeat until they apply or time runs out. Fixed waiting times are wrong.',
    'Each test starts with its own browser context, without cookies of the others.',
    'Signing in is done once, and its state is reused (`storageState`).',
    'Few tests for the most important processes. Special cases belong in faster tests.',
    'The examples need `@playwright/test`. On this platform, it belongs to phase 4 of the development.',
  ],
  syntax: [
    {
      title: 'A first test',
      level: 'beginner',
      language: 'typescript',
      code: `import { expect, test } from '@playwright/test';

test('a visitor finds a product', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search').fill('lamp');
  await page.getByRole('link', { name: 'Desk lamp' }).click();
  await expect(page).toHaveURL(/\\/products\\/\\d+/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Desk lamp');
});`,
    },
  ],
  examples: [
    {
      title: 'Buying something',
      level: 'beginner',
      language: 'typescript',
      filename: 'e2e/cart.spec.ts',
      code: `import { expect, test } from '@playwright/test';

test.describe('cart', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/products/7'); });

  test('a product is put into the cart', async ({ page }) => {
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('status')).toHaveText('Desk lamp has been added');
    await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  });

  test('the cart survives reloading', async ({ page }) => {
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  });
});`,
      output: `Running 6 tests using 3 workers
  ✓ [chromium] cart.spec.ts > cart > a product is put into the cart (1.1s)
  ✓ [chromium] cart.spec.ts > cart > the cart survives reloading (1.4s)
  ✓ [firefox] ...
  6 passed (5.2s)`,
      steps: [
        'Each test runs in three browsers, as set in the configuration.',
        '`getByRole` finds elements like a screen reader. If the test does not find the button, this often points to an accessibility problem.',
        '`toBeVisible()` waits by itself until the element appears.',
      ],
    },
    {
      title: 'Page objects and settings',
      level: 'intermediate',
      language: 'typescript',
      filename: 'e2e/checkout.spec.ts',
      code: `// --- playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['html', { open: 'never' }], ['list']],
  use: { baseURL: process.env['BASE_URL'] ?? 'http://localhost:4200', trace: 'on-first-retry', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }, { name: 'phone', use: devices['Pixel 7'] }],
  webServer: { command: 'npm start', url: 'http://localhost:4200', reuseExistingServer: !process.env['CI'] },
});

// --- e2e/checkout.page.ts
import { Locator, Page, expect } from '@playwright/test';

/** Knows the structure of the page. The tests know only the methods. */
export class CheckoutPage {
  private readonly error: Locator;
  constructor(private readonly page: Page) { this.error = page.getByRole('alert'); }
  async open(): Promise<void> { await this.page.goto('/checkout'); await expect(this.page.getByRole('heading', { name: 'Checkout' })).toBeVisible(); }
  async fillAddress(address: { name: string; city: string }): Promise<void> {
    await this.page.getByLabel('Name').fill(address.name);
    await this.page.getByLabel('City').fill(address.city);
  }
  async order(): Promise<void> { await this.page.getByRole('button', { name: 'Order now' }).click(); }
  async expectError(text: string): Promise<void> { await expect(this.error).toContainText(text); }
}

// --- e2e/checkout.spec.ts
import { expect, test } from '@playwright/test';
import { CheckoutPage } from './checkout.page';

test('orders with a valid address', async ({ page }) => {
  const checkout = new CheckoutPage(page);
  await checkout.open();
  await checkout.fillAddress({ name: 'Asha', city: 'Pune' });
  await checkout.order();
  await expect(page).toHaveURL('/orders/confirmed');
});

test('reports a failure of the server and keeps the entries', async ({ page }) => {
  await page.route('**/api/orders', (route) => route.fulfill({ status: 503 }));       // only for this case
  const checkout = new CheckoutPage(page);
  await checkout.open();
  await checkout.fillAddress({ name: 'Asha', city: 'Pune' });
  await checkout.order();
  await checkout.expectError('Please try again');
  await expect(page.getByLabel('Name')).toHaveValue('Asha');
});`,
      output: `  ✓ [chromium] checkout.spec.ts > orders with a valid address (2.0s)
  ✓ [chromium] checkout.spec.ts > reports a failure of the server and keeps the entries (1.2s)
  ✓ [phone] checkout.spec.ts > ...
  4 passed (4.1s)`,
      steps: [
        'If a label changes, only the page object is adapted.',
        '`webServer` starts the application automatically and waits until it is reachable.',
        'With `page.route`, an error is simulated that would be difficult to create with the real server. The good case runs against the real one.',
        '`trace: \'on-first-retry\'` records every step, so that a failure in the pipeline can be examined afterwards.',
      ],
    },
    {
      title: 'Signing in once, own data, and accessibility',
      level: 'advanced',
      language: 'typescript',
      filename: 'e2e/fixtures.ts',
      code: `// --- e2e/auth.setup.ts
import { expect, test as setup } from '@playwright/test';

setup('sign in', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(process.env['E2E_USER'] ?? 'e2e@example.com');
  await page.getByLabel('Password').fill(process.env['E2E_PASSWORD'] ?? '');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await page.context().storageState({ path: 'playwright/.auth/user.json' });        // is in .gitignore
});

// --- e2e/fixtures.ts
import { test as base, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

interface Fixtures { project: { id: string; name: string }; expectAccessible: () => Promise<void>; }

export const test = base.extend<Fixtures>({
  /** Each test receives its own record, created quickly through the API, and cleans up afterwards. */
  project: async ({ request }, use) => {
    const name = \`Project \${crypto.randomUUID().slice(0, 8)}\`;
    const response = await request.post('/api/projects', { data: { name } });
    expect(response.ok()).toBe(true);
    const project = (await response.json()) as { id: string; name: string };
    await use(project);
    await request.delete(\`/api/projects/\${project.id}\`);
  },
  expectAccessible: async ({ page }, use) => {
    await use(async () => {
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => \`\${v.id}: \${v.nodes.length}\`)).toEqual([]);
    });
  },
});

// --- e2e/projects.spec.ts
import { expect } from '@playwright/test';
import { test } from './fixtures';

test('renames a project', async ({ page, project, expectAccessible }) => {
  await page.goto(\`/projects/\${project.id}\`);
  await expectAccessible();
  await page.getByRole('button', { name: 'Rename' }).click();
  const dialog = page.getByRole('dialog', { name: 'Rename project' });
  await expectAccessible();                                                        // also with the dialog open
  await dialog.getByLabel('Name').fill('New name');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('New name');
  await expect(page.getByRole('button', { name: 'Rename' })).toBeFocused();       // the focus has returned
});`,
      output: `  ✓ [setup] auth.setup.ts > sign in (1.3s)
  ✓ [chromium] projects.spec.ts > renames a project (2.6s)
  2 passed (4.4s)`,
      steps: [
        'Signing in takes place once per run, not per test. The state is loaded in the settings with `storageState`.',
        'Own data make tests independent of each other, so they can run in parallel.',
        'Preparation through the API is faster than through the interface, and errors in other places do not influence the test.',
        'The test also checks accessibility and the operation by keyboard.',
      ],
    },
  ],
  lineByLine: [
    { code: 'page.getByRole(\'button\', { name })', note: 'Finds like a screen reader.' },
    { code: 'await expect(locator).toHaveText(...)', note: 'Repeats until it applies.' },
    { code: 'page.route(...)', note: 'Replaces an answer of the network.' },
    { code: 'storageState', note: 'Reuses the signed-in state.' },
  ],
  realWorld: [
    'Sign-in, search, purchase and payment in shops.',
    'Check after deployment with a few tests against the real environment.',
    'Comparison of images for design systems.',
  ],
  mistakes: [
    { mistake: '`waitForTimeout(3000)`.', fix: 'Slow and nevertheless unstable. Wait for a condition.' },
    { mistake: 'Selectors such as `.mat-mdc-button > span:nth-child(2)`.', fix: 'Break with every change. Use roles.' },
    { mistake: 'Tests that build on one another.', fix: 'If one fails, all fail. Create your own data for each.' },
    { mistake: 'Testing every special case end to end.', fix: 'Takes hours. Use unit and component tests.' },
  ],
  bestPractices: [
    'Test 5 to 20 of the most important processes.',
    'Let failed runs record a trace.',
    'Do not accept unstable tests.',
    'Run against the production build.',
    'Keep test access data in the secret store of the pipeline.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an end-to-end test?', answer: 'A test that operates the entire application in a real browser, as a user would: open pages, click, enter text and check the result. It includes the interaction of frontend, server and database.' },
    { level: 'beginner', question: 'Which tools are common for this with Angular today?', answer: 'Playwright and Cypress. Playwright supports several browser engines and runs in parallel. Cypress offers a convenient interface for developing. Protractor, formerly part of Angular, has been discontinued. `ng e2e` helps with setting one up.' },
    { level: 'intermediate', question: 'What is a page object?', answer: 'A class that knows the structure of a page and offers methods such as `fillAddress()` or `order()`. Tests use these methods instead of selectors. If the page changes, only the class has to be adapted, and the tests remain readable.' },
    { level: 'intermediate', question: 'How do you prevent unstable end-to-end tests?', answer: 'Wait for conditions instead of fixed times, find elements by role and name, create own data for each test, replace external services, switch off animations, and let each test run independently. With a trace of a failed run, the real cause can be found. Simply repeating hides errors that users may also experience.' },
    { level: 'advanced', question: 'When do you simulate the server in end-to-end tests, and when not?', answer: 'At least the most important processes should run against the real backend with a test database, since only this proves the interaction. I simulate for cases that are difficult to create, such as failures, slow answers or rare states, and for external services such as payment, which have their own test environment. If everything is simulated, it is a component test in the browser, which can be useful and fast but does not recognise changed interfaces. Contract tests close this gap. I state clearly for each test which type it is, so that nobody trusts it more than is justified.' },
    { level: 'scenario', question: 'An end-to-end test for sign-in passes locally, but fails in the pipeline in every third run. How do you proceed?', answer: 'Activate the trace, screenshots and network log for failed runs, and look at a real case instead of guessing. Typical causes: the click occurs before hydration, so the form is sent without JavaScript; the server is still starting; tests use the same user and end each other\'s sessions; the machine is slower, and a fixed waiting time is not sufficient. Reproduce it locally with a throttled CPU and `--repeat-each=50`. If the click before hydration is the cause, it also affects real users, so correct the application, for example with event replay. Do not simply increase the number of repetitions.' },
    { level: 'production', question: 'The e2e suite with 400 tests takes 90 minutes and blocks releases. How do you restructure it?', answer: 'First determine which tests ever found errors, and what each one checks. Many will be variants of the same process: the rules go into unit tests, the display into component tests, and one test per process remains. Target: perhaps 30 to 50 tests. The important ones (about ten) run with every pull request, the rest after merging or at night. Run them in parallel on several machines, with own data per test, sign-in once and preparation through the API. Set a limit, such as ten minutes, and let new tests justify why no lower level is sufficient. Observe in the following months whether more errors reach production.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Most important process', task: 'Write a test for the central process of your application in two browsers.', expected: 'It passes 50 times in a row.' },
    { level: 'intermediate', title: 'Page object', task: 'Move selectors from three tests to page objects.', expected: 'The tests contain only actions and expectations.' },
    { level: 'advanced', title: 'Pipeline', task: 'Set up Playwright in the pipeline with traces, own data and an axe check.', expected: 'A failure can be explained only with the stored report.' },
  ],
  quiz: [
    { question: 'What do you wait with in Playwright?', options: ['waitForTimeout', 'setInterval', 'Expectations such as toBeVisible()', 'Not at all'], answer: 2, explanation: 'They repeat until the condition applies.' },
    { question: 'How do you best find a button?', options: ['By its CSS class', 'By role and name', 'By its position', 'By its colour'], answer: 1, explanation: 'This is how users and screen readers recognise it.' },
    { question: 'How many end-to-end tests should there be?', options: ['More than unit tests', 'One for each component', 'Few, for the most important processes', 'None'], answer: 2, explanation: 'They are slow and expensive to maintain.' },
  ],
  diagrams: [],
};
