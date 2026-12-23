import { expect, type Page } from '@playwright/test';

/** A unique account per test, so tests never share server data. */
export function newUser(tag: string) {
  const id = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return { name: `E2E ${tag}`, email: `${id}@example.test`, password: 'correct horse battery staple 42' };
}

export async function register(page: Page, user: ReturnType<typeof newUser>): Promise<void> {
  await page.goto('/register');
  await hydrated(page);
  await page.getByLabel('Name').fill(user.name);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('link', { name: `Account: ${user.name}` })).toBeVisible();
}

export async function login(page: Page, user: ReturnType<typeof newUser>): Promise<void> {
  await page.goto('/login');
  await hydrated(page);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('link', { name: `Account: ${user.name}` })).toBeVisible();
}

/** Waits until the client app has taken over the server-rendered page, so clicks reach Angular. */
export async function hydrated(page: Page): Promise<void> {
  await page.waitForFunction(() => document.querySelector('[ng-version]') !== null && !document.querySelector('[ngh]:not([ng-version])'));
  await page.waitForLoadState('networkidle');
}
