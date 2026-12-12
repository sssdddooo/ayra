import { test, expect } from '@playwright/test';

test('dashboard loads without uncaught errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto('/ayra/life-app/');
  expect(response?.ok()).toBeTruthy();
  await expect(page).toHaveTitle(/ayra/i);
  await expect(page.getByText('01 / Общий капитал', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('dashboard fits viewport', async ({ page }, testInfo) => {
  await page.goto('/ayra/life-app/');
  await expect(page.getByText('01 / Общий капитал', { exact: true })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width + 1);
  await page.screenshot({ path: testInfo.outputPath('dashboard.png'), animations: 'disabled' });
});
