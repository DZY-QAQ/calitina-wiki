import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const routes = JSON.parse(readFileSync('dist/search.json', 'utf8'))
  .filter((r: { url: string }) => !r.url.includes('#'))
  .map((r: { url: string }) => r.url);
for (const width of [360, 390, 768, 1024, 1440])
  test(`${width}px: themes, layout, media and navigation`, async ({ page }) => {
    test.setTimeout(180000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 844 });
    for (const mode of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: mode });
      await page.goto('./');
      await expect(page.locator('.cats a')).toHaveCount(8);
      await expect(page.locator('.cookQuick div a')).toHaveCount(7);
      expect(
        await page.locator('.hero').evaluate((el) => getComputedStyle(el).backgroundImage),
      ).toContain('farm-hero.png');
      expect(
        await page.evaluate(() =>
          performance.getEntriesByType('resource').some((e) => e.name.endsWith('/media/farm-hero.png')),
        ),
      ).toBeTruthy();
      const samples = [
        'topic/cooking/',
        'category/features/',
        'wiki/farm/#cooking-pot',
        'wiki/commands/',
        'wiki/bots/',
        'wiki/mechanics/',
        'wiki/guilds/',
      ];
      if (width === 360 && mode === 'light') samples.push(...routes);
      for (const url of ['./', ...samples]) {
        if (url !== './') await page.goto(url);
        expect(await page.evaluate(() => document.documentElement.classList.contains('night'))).toBe(
          mode === 'dark',
        );
        expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(
          width,
        );
        expect(
          await page.evaluate(() =>
            Array.from(document.images)
              .filter((i) => (i.loading !== 'lazy' || i.complete) && !i.naturalWidth)
              .map((i) => i.src),
          ),
          url,
        ).toEqual([]);
        expect(await page.locator('main').innerText()).not.toMatch(
          /::(command|example)\[|新增物品配方|工作台配方|切石机配方/,
        );
      }
    }
    await page.goto('wiki/farm/#cooking-pot');
    await expect(page.locator('article #cooking-pot')).toBeInViewport();
    await page.reload();
    await expect(page.locator('#cooking-pot')).toBeInViewport();
    if (width <= 1030) {
      await page.locator('.mobile summary').click();
      await page.locator('.mobile a[href="#crops"]').click();
      await expect(page.locator('#crops')).toBeInViewport();
    }
    if (width <= 830) {
      await page.locator('.menu').click();
      await page.locator('.sheet a').filter({ hasText: '指令大全' }).click();
      await expect(page.locator('article h1')).toHaveText('服务器指令');
    }
    expect(errors).toEqual([]);
  });
test('without scripts all content and chapter links are reachable', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
    viewport: { width: 390, height: 840 },
  });
  const p = await context.newPage();
  await p.goto('./');
  await p.locator('.cookQuick div a').nth(1).click();
  await p.locator('.mobile summary').click();
  await p.locator('.mobile a[href="#cooking-pot"]').click();
  await expect(p.locator('#cooking-pot')).toBeInViewport();
  await expect(p.locator('.recipe img')).toHaveCount(9);
  await context.close();
});
test('clipboard, template and share; denied clipboard fallback', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('wiki/commands/');
  const copy = page.locator('[data-copy^="/sethome"]');
  await copy.click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('/sethome [家的名称]');
  await page.locator('[data-anchor="home"]').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/wiki\/commands\/#home$/);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await copy.click();
  await expect(page.getByRole('status')).toContainText('手动复制');
});
test('theme persists and mobile menu closes on Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.locator('.theme').click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass('night');
  await page.locator('.menu').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.menu')).toBeFocused();
});

test('cooking guides link to the correct MC encyclopedia and CER section', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const mods = { kaleido: 20850, farm: 2820, brew: 6829, crab: 11415, end: 6298, corn: 5646, bbq: 14508 };
  for (const [slug, id] of Object.entries(mods)) {
    await page.goto(`./wiki/${slug}/`);
    await expect(page.locator('.scope a[target="_blank"]')).toHaveAttribute('href', `https://www.mcmod.cn/class/${id}.html`);
    await expect(page.locator('button[data-copy="/cer"]')).toBeVisible();
    await expect(page.locator('.scope a').first()).toHaveAttribute('href', /\/wiki\/commands\/#cooking$/);
  }
  await page.locator('.scope a').first().click();
  await expect(page.locator('#cooking')).toBeInViewport();
  await expect(page.locator('button[data-copy^="/cer"]')).toHaveCount(7);
});
