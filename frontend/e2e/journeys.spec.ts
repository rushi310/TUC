import { expect, test } from '@playwright/test';
import { hydrated, login, newUser, register } from './fixtures';

const LESSON = '/learn/html/accessibility';

test.describe('Learning journeys (signed out)', () => {
  test('1. dashboard links reach a domain and its first lesson', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto('/learn/html');
    await hydrated(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/HTML/i);
    const firstLesson = page.locator('a[href^="/learn/html/"]').first();
    const href = await firstLesson.getAttribute('href');
    await firstLesson.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.getByRole('button', { name: /Mark as complete|Completed/ })).toBeVisible();
  });

  test('2. lesson pager goes to the next lesson and back', async ({ page }) => {
    await page.goto(LESSON);
    await hydrated(page);
    const title = await page.getByRole('heading', { level: 1 }).textContent();
    const pager = page.getByRole('navigation', { name: 'Lesson navigation' });
    await pager.locator('a.next').click();
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(title ?? '');
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title ?? '');
  });

  test('3. search palette finds and opens a topic with the keyboard', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await page.keyboard.press('Control+k');
    const input = page.getByRole('combobox', { name: 'Search topics, modules, domains and diagrams' }).or(page.getByLabel('Search topics, modules, domains and diagrams'));
    await expect(input).toBeFocused();
    await input.fill('closures');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/closures/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/closure/i);
  });

  test('4. theme toggle switches and survives a reload', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    const toggle = page.getByRole('button', { name: /Switch to (light|dark) theme/ });
    const before = await toggle.getAttribute('aria-label');
    await toggle.click();
    await expect(toggle).not.toHaveAttribute('aria-label', before ?? '');
    const after = await toggle.getAttribute('aria-label');
    await page.reload();
    await hydrated(page);
    await expect(page.getByRole('button', { name: /Switch to (light|dark) theme/ })).toHaveAttribute('aria-label', after ?? '');
  });

  test('5. learning paths page shows both paths', async ({ page }) => {
    await page.goto('/paths');
    await hydrated(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Learning paths' })).toBeVisible();
    // Two learning paths, each its own labelled section.
    await expect(page.locator('section.path')).toHaveCount(2);
    await expect(page.locator('a[href^="/learn/"]').first()).toBeVisible();
  });

  test('6. quiz: answer, check, see explanations, try again', async ({ page }) => {
    await page.goto(LESSON);
    await hydrated(page);
    const quiz = page.locator('#quiz');
    const groups = quiz.locator('fieldset');
    const count = await groups.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      await groups.nth(i).getByRole('radio').first().check();
    }
    await quiz.getByRole('button', { name: 'Check answers' }).click();
    await expect(quiz.getByRole('status')).toContainText(new RegExp(`You scored \\d+ / ${count}`));
    await expect(quiz.getByText(/^(Correct\.|Not quite\.)/).first()).toBeVisible();
    await quiz.getByRole('button', { name: 'Try again' }).click();
    await expect(quiz.getByRole('button', { name: 'Check answers' })).toBeVisible();
  });

  test('7. diagram player works with the keyboard and has a text version', async ({ page }) => {
    await page.goto('/diagrams/js-event-loop');
    await hydrated(page);
    const chip = page.getByText(/^Step \d+ \/ \d+$/);
    await expect(chip).toHaveText(/^Step 1 \//);
    await page.getByRole('button', { name: /Next/ }).first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(chip).toHaveText(/^Step 2 \//);
    await page.keyboard.press('ArrowLeft');
    await expect(chip).toHaveText(/^Step 1 \//);
    await expect(page.locator('details summary', { hasText: /All \d+ steps \(text version\)/ })).toBeVisible();
  });

  test('8. a bookmark shows in the library and can be removed', async ({ page }) => {
    await page.goto(LESSON);
    await hydrated(page);
    const title = (await page.getByRole('heading', { level: 1 }).textContent())?.trim() ?? '';
    await page.getByRole('button', { name: 'Bookmark', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Bookmarked' })).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/library');
    await hydrated(page);
    const remove = page.getByRole('button', { name: `Remove bookmark ${title}` });
    await expect(remove).toBeVisible();
    await remove.click();
    await expect(remove).toHaveCount(0);
  });

  test('9. completion and notes are kept on this device after a reload', async ({ page }) => {
    await page.goto(LESSON);
    await hydrated(page);
    await page.getByRole('button', { name: 'Mark as complete' }).click();
    await page.locator('#note-input').fill('Landmarks help screen reader users jump around.');
    await page.locator('#note-input').blur();
    await page.waitForTimeout(800);
    await page.reload();
    await hydrated(page);
    await expect(page.getByRole('button', { name: '✓ Completed' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#note-input')).toHaveValue('Landmarks help screen reader users jump around.');
  });
});

test.describe('Account journeys', () => {
  test('10. register a new account and see it on the account page', async ({ page }) => {
    const user = newUser('register');
    await register(page, user);
    await page.getByRole('link', { name: `Account: ${user.name}` }).click();
    await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();
    await expect(page.getByText(user.email)).toBeVisible();
    // Signed in, the guest-only pages send the user away.
    await page.goto('/login');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('11. guest progress moves to the account and syncs across a new browser session', async ({ page, browser }) => {
    await page.goto(LESSON);
    await hydrated(page);
    await page.getByRole('button', { name: 'Mark as complete' }).click();
    await page.getByRole('button', { name: 'Bookmark', exact: true }).click();
    await page.locator('#note-input').fill('Migrated note');
    await page.locator('#note-input').blur();
    await page.waitForTimeout(800);

    const user = newUser('sync');
    await register(page, user);
    await page.goto('/account');
    await expect(page.getByText(/1 lessons? completed, 1 bookmarks?/)).toBeVisible();

    // A fresh context has no local data: what shows up there came from the server.
    const other = await browser.newContext();
    const page2 = await other.newPage();
    await login(page2, user);
    await page2.goto(LESSON);
    await hydrated(page2);
    await expect(page2.getByRole('button', { name: '✓ Completed' })).toBeVisible();
    await expect(page2.getByRole('button', { name: 'Bookmarked' })).toBeVisible();
    await expect(page2.locator('#note-input')).toHaveValue('Migrated note');
    await other.close();
  });

  test('12. sign out, protected pages, and no access to another user’s data', async ({ page, browser, request }) => {
    const alice = newUser('alice');
    await register(page, alice);
    await page.goto(LESSON);
    await hydrated(page);
    await page.getByRole('button', { name: 'Bookmark', exact: true }).click();
    await page.waitForTimeout(800);

    await page.goto('/account');
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    await page.goto('/account');
    await expect(page).toHaveURL(/\/login/);

    // Bob signs in elsewhere and sees none of Alice's data.
    const bobContext = await browser.newContext();
    const bobPage = await bobContext.newPage();
    const bob = newUser('bob');
    await register(bobPage, bob);
    await bobPage.goto(LESSON);
    await hydrated(bobPage);
    await expect(bobPage.getByRole('button', { name: 'Bookmark', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await bobContext.close();

    // Without a session the API refuses personal data.
    const res = await request.get('/api/v1/me');
    expect(res.status()).toBe(401);

    await page.goto('/no-such-page-here');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found|404/i);
  });
});
