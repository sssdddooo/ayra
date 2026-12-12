import { test, expect } from '@playwright/test';

test('privacy preserves an open transaction draft and hides the dialog', async ({ page }) => {
  await page.goto('/ayra/life-app/');
  await page.getByRole('button', { name: 'Скрыть финансы', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Показать финансы', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Показать финансы', exact: true }).click();
  await page.getByRole('button', { name: 'Расход', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Сумма', { exact: true }).fill('12345');
  await dialog.getByLabel('Заметка', { exact: true }).fill('privacy-draft');
  await dialog.getByRole('button', { name: 'Скрыть финансы', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[data-slot="sheet"]')).toHaveCount(0);
  await expect(page.locator('input[aria-label="Сумма"]')).toHaveCount(0);
  await expect(page.locator('input[aria-label="Заметка"]')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('privacy-draft');
  await page.getByRole('button', { name: 'Показать финансы', exact: true }).click();
  await expect(dialog.getByLabel('Сумма', { exact: true })).toHaveValue('12345');
  await expect(dialog.getByLabel('Заметка', { exact: true })).toHaveValue('privacy-draft');
});

test('privacy persists after reload and masks Money', async ({ page }) => {
  await page.goto('/ayra/life-app/');
  await page.getByRole('button', { name: 'Скрыть финансы', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Показать финансы', exact: true })).toBeVisible();
  await expect(page.locator('[data-slot="money"][data-hidden="true"]').first()).toBeVisible();
  await expect(page.locator('svg[aria-label="Расчётная динамика капитала"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Показать финансы', exact: true }).click();
  await expect(page.locator('svg[aria-label="Расчётная динамика капитала"]')).toBeVisible();
});

test('privacy removes financial page content from the connected document', async ({ page }) => {
  await page.goto('/ayra/life-app/');
  await page.getByRole('button', { name: 'Скрыть финансы', exact: true }).click();
  for (const route of ['operations/', 'analytics/', 'plans/', 'assistant/']) {
    await page.goto('/ayra/life-app/' + route);
    await expect(page.getByRole('button', { name: 'Показать финансы', exact: true })).toBeVisible();
    await expect(page.getByText('Финансовые данные скрыты', { exact: true })).toBeVisible();
    await expect(page.locator('input, textarea, svg[role="img"], [data-slot="money"], [role="dialog"]')).toHaveCount(0);
  }
});
