import { test, expect } from '@playwright/test';

test('updates are readable from the home page, mobile menu and search', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('./');
  await page.locator('main .latest').click();
  await expect(page.locator('h1')).toHaveText('服务器更新日志');
  const release = page.locator('#v2026-12-06');
  await expect(release.locator('li')).toHaveCount(7);
  await expect(release.locator('aside')).toContainText('服务器资源包');
  await expect(release).toContainText('26.63');
  await expect(release).toContainText('暂时没有效果');
  await release.getByText(/查熊指令/).click();
  await expect(page.locator('[data-copy="/coi"]')).toBeVisible();
  await page.locator('.menu').click();
  await page.locator('.sheet').getByText('更新日志').click();
  await expect(page).toHaveURL(/\/updates\/$/);
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: '关键词' }).fill('26.12.6');
  await expect(page.locator('#search-options a').first()).toHaveAttribute('href', /updates\/#v2026-12-06$/);
  await page.keyboard.press('Escape');
  for (const width of [360, 831, 1031, 1101, 1171, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
