import { test, expect, type Page } from '@playwright/test';

const unique = () => Math.random().toString(36).slice(2, 10);

async function register(page: Page, name: string): Promise<string> {
  const email = `e2e-${name}-${unique()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Display name').fill(`E2E ${name}`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Passw0rd123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL(/\/(?!register)/, { timeout: 20000 });
  // Verify the user is now logged in (header shows display name, not "Sign in")
  await expect(page.getByText(`E2E ${name}`).first()).toBeVisible({ timeout: 10000 });
  return email;
}

async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('Passw0rd123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/(?!login)/, { timeout: 20000 });
}

test.describe('lost & found flows', () => {
  test('landing page renders hero, search and posts report links', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Lost something/i })).toBeVisible();
    await expect(page.getByPlaceholder(/black wallet/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /report lost item/i }).first()).toBeVisible();
  });

  test('public pages (search, nearby, map, safety, privacy) load', async ({ page }) => {
    await page.goto('/search');
    await expect(page.getByRole('heading', { name: /Search lost/i })).toBeVisible();
    await page.goto('/nearby');
    await expect(page.getByRole('heading', { name: /Nearby reports/i })).toBeVisible();
    await page.goto('/map');
    await expect(page.getByRole('heading', { name: /Map view/i })).toBeVisible();
    await page.goto('/safety');
    await expect(page.getByRole('heading', { name: /Safety Center/i })).toBeVisible();
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { name: /Privacy Policy/i })).toBeVisible();
  });

  test('register, create lost report, mark recovered, verify hidden from search', async ({ page }) => {
    await register(page, 'owner');

    await page.goto('/report-lost');
    await page.getByLabel('Category *').selectOption('wallet');
    await page.getByLabel('Title *').fill('Brown leather wallet E2E journey');
    await page
      .getByLabel('Description *')
      .fill('Brown leather wallet lost near The Ridge during the evening walk test journey.');
    await page.getByLabel('Colour').fill('brown');
    await page.getByLabel('Date lost *').fill(new Date(Date.now() - 86400000).toISOString().slice(0, 16));
    await page.getByLabel('Nearest place *').fill('The Ridge');
    await page.getByLabel('Area').fill('Ridge');
    await page.getByLabel('City *').fill('Shimla');
    await page.getByLabel('Latitude *').fill('31.1048');
    await page.getByLabel('Longitude *').fill('77.1734');
    await page.getByRole('button', { name: 'Publish lost report' }).click();

    await page.waitForURL(/\/reports\//, { timeout: 25000 });
    await expect(page.getByRole('heading', { name: /Brown leather wallet E2E journey/i })).toBeVisible();

    await page.getByRole('button', { name: /Mark as FOUND \/ RECOVERED/i }).click();
    await expect(page.getByText(/Marked as recovered/i)).toBeVisible({ timeout: 15000 });

    await page.goto('/search?q=leather wallet E2E journey');
    await expect(page.getByText(/No matching reports/i)).toBeVisible({ timeout: 15000 });
  });

  test('matching: lost + similar found report creates a match visible to owner', async ({ page, context }) => {
    const lostEmail = await register(page, 'lost-owner');
    await page.goto('/report-lost');
    await page.getByLabel('Category *').selectOption('electronics');
    await page.getByLabel('Title *').fill('Red Nokia phone match test');
    await page
      .getByLabel('Description *')
      .fill('Lost my red Nokia feature phone near Mall Road market area yesterday evening.');
    await page.getByLabel('Colour').fill('red');
    await page.getByLabel('Brand').fill('Nokia');
    await page.getByLabel('Date lost *').fill(new Date(Date.now() - 86400000).toISOString().slice(0, 16));
    await page.getByLabel('Nearest place *').fill('Mall Road');
    await page.getByLabel('City *').fill('Shimla');
    await page.getByLabel('Latitude *').fill('31.1054');
    await page.getByLabel('Longitude *').fill('77.172');
    await page.getByRole('button', { name: 'Publish lost report' }).click();
    await page.waitForURL(/\/reports\//, { timeout: 25000 });

    await page.context().clearCookies();
    await register(page, 'found-owner');
    await page.goto('/report-found');
    await page.getByLabel('Category *').selectOption('electronics');
    await page.getByLabel('Title *').fill('Red Nokia mobile found near Mall Road');
    await page
      .getByLabel('Description *')
      .fill('Found a red Nokia feature phone on a bench near Mall Road market area.');
    await page.getByLabel('Colour').fill('red');
    await page.getByLabel('Brand').fill('Nokia');
    await page.getByLabel('Date found *').fill(new Date(Date.now() - 3600000).toISOString().slice(0, 16));
    await page.getByLabel('Nearest place *').fill('Mall Road');
    await page.getByLabel('City *').fill('Shimla');
    await page.getByLabel('Latitude *').fill('31.1054');
    await page.getByLabel('Longitude *').fill('77.172');
    await page.getByRole('button', { name: 'Publish found report' }).click();
    await page.waitForURL(/\/reports\//, { timeout: 25000 });

    await context.clearCookies();
    await login(page, lostEmail);
    await page.goto('/matches');
    await expect(page.getByText(/Potential match/i).first()).toBeVisible({ timeout: 15000 });
  });

  test('admin panel redirects regular users away', async ({ page }) => {
    await register(page, 'regular');
    await page.goto('/admin');
    await page.waitForURL(/\/$/, { timeout: 15000 });
    await expect(page).not.toHaveURL(/\/admin/);
  });
});
