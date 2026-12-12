import { test, expect } from '@playwright/test';

test('financial screens share responsive page gutters and panel rhythm', async ({ page }) => {
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ['', 'operations/', 'analytics/', 'plans/', 'assistant/']) {
      await page.goto('/ayra/life-app/' + route);
      // The fresh browser context has privacy off. SSR deliberately masks finances
      // until hydration reads the stored preference. Wait for the settled state.
      await expect(page.getByRole('button', { name: 'Скрыть финансы', exact: true })).toBeVisible();
      const section = page.locator('section').filter({ has: page.locator('[data-slot="card"]') }).locator('xpath=self::*');
      const panel = page.locator('section[class*="space-y-[var(--panel-gap)]"]').first();
      await expect(panel).toBeVisible();
      const gutter = width <= 360 ? '16px' : '20px';
      await expect(panel).toHaveCSS('padding-left', gutter);
      await expect(panel).toHaveCSS('padding-right', gutter);
      await expect(page.locator('header').first()).toHaveCSS('padding-left', gutter);
      const rhythm = await panel.evaluate(el => getComputedStyle(el).getPropertyValue('--panel-gap').trim());
      expect(rhythm).toBe(width <= 360 ? '16px' : '24px');
      expect(await section.count()).toBeGreaterThan(0);
    }
  }
});
