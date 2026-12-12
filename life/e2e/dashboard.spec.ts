import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/ayra/life-app/');
  await expect(page.getByText('01 / Общий капитал', { exact: true })).toBeVisible();
});

for (const action of ['Расход', 'Доход', 'Перевод']) {
  test(`opens and closes ${action} form`, async ({ page }) => {
    await page.getByRole('button', { name: action, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Новая операция' });
    await expect(dialog.getByLabel('Сумма', { exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Закрыть' }).click();
    await expect(dialog).toHaveCount(0);
  });
}

test('rejects zero expense', async ({ page }) => {
  await page.getByRole('button', { name: 'Расход', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Новая операция' });
  await dialog.getByLabel('Сумма', { exact: true }).fill('0');
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(dialog.getByText('Введите сумму больше нуля.')).toBeVisible();
});

test('currency setting persists after reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Настройки', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Настройки' });
  await dialog.getByLabel('Валюта', { exact: true }).selectOption('€');
  await dialog.getByRole('button', { name: 'Закрыть' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Настройки', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Настройки' }).getByLabel('Валюта', { exact: true })).toHaveValue('€');
});

for (const action of ['Расход', 'Доход']) {
  test(`persists a saved ${action} after reload`, async ({ page }) => {
    const note = `Quality Engine ${action}`;
    await page.getByRole('button', { name: action, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Новая операция' });
    await dialog.getByLabel('Сумма', { exact: true }).fill('123');
    await dialog.getByLabel('Заметка', { exact: true }).fill(note);
    await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText(note, { exact: true }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByText(note, { exact: true }).first()).toBeVisible();
  });
}

test('Escape closes the operation sheet and restores focus', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Расход', exact: true });
  await trigger.focus();
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Новая операция' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
