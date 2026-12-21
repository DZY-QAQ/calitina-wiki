import { test, expect } from '@playwright/test';

test('kitchen library browses by category and pack, searches, loads more and restores URL state', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./topic/cooking/');
  await expect(page.locator('article h1')).toHaveText('厨房与料理');
  await expect(page.locator('[data-kitchen-count]')).toContainText('639 件物品');
  await expect(page.locator('[data-kitchen-count]')).toContainText('696 条做法');
  const visibleCards = page.locator('.dishCard:visible');
  await expect(visibleCards).toHaveCount(24);

  await page.locator('[data-kitchen-search]').fill('番茄');
  await expect(page.locator('[data-kitchen-count]')).toContainText('筛选到');
  await expect(visibleCards.first().locator('strong')).toHaveText('番茄');
  await expect(page).toHaveURL(/q=%E7%95%AA%E8%8C%84/);
  await page.locator('[data-kitchen-clear]').click();
  await expect(page.locator('[data-kitchen-count]')).toContainText('639 件物品');

  await page.getByRole('button', { name: /饮品与酒/ }).click();
  await page.locator('[data-kitchen-pack="brewinandchewin"]').click();
  await expect(page.locator('[data-kitchen-count]')).toContainText('筛选到');
  const filtered = await visibleCards.evaluateAll((els) =>
    els.map((el) => ({ category: (el as HTMLElement).dataset.category, pack: (el as HTMLElement).dataset.pack })),
  );
  expect(filtered.length).toBeGreaterThan(0);
  expect(filtered.every((x) => x.category === 'drink' && x.pack === 'brewinandchewin')).toBe(true);

  await page.locator('[data-kitchen-search]').fill('啤酒');
  await expect(visibleCards.first().locator('strong')).toHaveText('啤酒');
  await page.reload();
  await expect(page.locator('[data-kitchen-search]')).toHaveValue('啤酒');
  await expect(visibleCards.first().locator('strong')).toHaveText('啤酒');

  await page.locator('[data-kitchen-reset-bar]').click();
  await expect(page.locator('[data-kitchen-count]')).toContainText('639 件物品');
  await expect(visibleCards).toHaveCount(24);
  await expect(page.locator('[data-kitchen-search]')).toBeFocused();
  await page.locator('[data-kitchen-more]').click();
  await expect(visibleCards).toHaveCount(48);
});

test('global search reaches items through names, ingredients, methods and notes', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox', { name: '关键词' });
  await input.fill('红烧鱼');
  await expect(page.locator('#search-options a').first()).toHaveAttribute('href', /cooking\/item\/kaleidoscopecookery-braised-fish\/$/);
  await input.fill('Braised Fish');
  await expect(page.locator('#search-options a').first()).toHaveAttribute('href', /cooking\/item\/kaleidoscopecookery-braised-fish\/$/);
  await input.fill('生鳕鱼');
  await expect(page.locator('#search-options a[href*="kaleidoscopecookery-braised-fish"]')).toBeVisible();
  await page.locator('#search-options a[href*="kaleidoscopecookery-braised-fish"]').click();
  await expect(page.locator('h1')).toHaveText('红烧鱼');
  await expect(page.locator('#recipes .methodBadge').first()).toHaveText('炒锅翻炒');
  await expect(page.locator('#recipes .recipeMaterials').first()).toContainText('生鳕鱼');
  await expect(page.locator('#recipes .recipeSteps').first()).toContainText('翻炒');

  await page.goto('./');
  await page.locator('[data-find]:visible').first().click();
  await page.getByRole('combobox', { name: '关键词' }).fill('小麦 常温');
  await page.locator('#search-options a[href*="brewinandchewin-beer"]').click();
  await expect(page.locator('h1')).toHaveText('啤酒');
  await expect(page.locator('.recipeScene')).toHaveCount(0);
  await expect(page.locator('#recipes .recipeMaterials')).toContainText('小麦');
  await expect(page.locator('#recipes .recipeHead')).toContainText('酒桶发酵');
  await expect(page.locator('#recipes .recipeSteps')).toContainText('倒入 水');
  await expect(page.locator('#recipes .recipeNotes')).toContainText('常温');

  await page.goto('./');
  await page.locator('[data-find]:visible').first().click();
  await page.getByRole('combobox', { name: '关键词' }).fill('水下呼吸');
  await page.locator('#search-options a[href*="kaleidoscopecookery-braised-fish"]').click();
  await expect(page.locator('#usage')).toContainText('水下呼吸');
});

test('item details keep workbench grids, use text for other methods and omit source labels', async ({ page }) => {
  await page.goto('./cooking/item/kaleidoscopecookery-braised-fish/');
  await expect(page.locator('h1')).toHaveText('红烧鱼');
  await expect(page.locator('#recipes .recipeCard')).toHaveCount(2);
  await expect(page.locator('.recipeScene')).toHaveCount(0);
  await expect(page.locator('#recipes')).not.toContainText('MC 百科');
  await expect(page.locator('#recipes')).not.toContainText('CraftEngine');
  const related = page.locator('#related .relatedItem').first();
  await expect(related).toBeVisible();
  await related.click();
  await expect(page.locator('h1')).not.toHaveText('红烧鱼');

  await page.goto('./cooking/item/farmersdelight-beef-stew/');
  await expect(page.locator('#recipes .recipeCard')).toHaveCount(1);
  await expect(page.locator('#recipes')).not.toContainText('来源');
  await expect(page.locator('#recipes')).not.toContainText('MC 百科');
  await expect(page.locator('#recipes')).not.toContainText('CraftEngine');

  await page.goto('./cooking/item/farmersdelight-apple-pie/');
  await expect(page.locator('.recipeCard')).toHaveCount(1);
  await expect(page.locator('.recipeCard .methodBadge')).toHaveText('工作台合成');
  await expect(page.locator('.recipeCard .recipeMaterials')).toContainText('小麦');
  await expect(page.locator('.recipeCard .recipeMaterials')).toContainText('苹果');

  await page.goto('./cooking/item/farmersdelight-fried-rice/');
  await expect(page.locator('.recipeScene')).toHaveCount(0);
  await expect(page.locator('#recipes .recipeHead')).toContainText('厨锅烹煮');
  await expect(page.locator('#recipes')).toContainText('稻米类');
  await expect(page.locator('#recipes')).not.toContainText('#');
  await expect(page.locator('#recipes')).not.toContainText('标签');

  await page.goto('./cooking/item/barbequesdelight-raw-cod-skewer/');
  await expect(page.locator('#recipes .recipeHead')).toContainText('食材盆穿串');
  await page.goto('./cooking/item/barbequesdelight-grilled-cod-skewer/');
  await expect(page.locator('#recipes .recipeHead').filter({ hasText: '烤架烤制' })).toHaveCount(1);
  await page.goto('./cooking/item/crabbersdelight-stripped-palm-log/');
  await expect(page.locator('#recipes .recipeHead')).toContainText('砧板切配');

  await page.goto('./cooking/item/brewinandchewin-kimchi/');
  await expect(page.locator('.recipeScene')).toHaveCount(0);
  await expect(page.locator('#recipes .recipeMaterials')).toContainText('卷心菜类');
  await expect(page.locator('#recipes .recipeMaterials')).toContainText('蔬菜类');
  await expect(page.locator('#recipes')).not.toContainText('#');

  await page.goto('./cooking/item/farmersdelight-kelp-roll/');
  await expect(page.locator('.craftWrap .craftGrid')).toBeVisible();
  await expect(page.locator('.craftWrap .craftResult')).toContainText('海带寿司卷');

  await page.goto('./cooking/item/farmersdelight-tree-bark/');
  await expect(page.locator('#recipes .recipeCard')).toHaveCount(0);
  await expect(page.locator('.acquisitionCard')).toContainText('原木');
  await expect(page.locator('.acquisitionCard')).toContainText('斧');
  await expect(page.locator('.acquisitionCard')).not.toContainText('MC 百科');
  await expect(page.locator('.acquisitionCard')).not.toContainText('CraftEngine');

  await page.goto('./cooking/item/farmersdelight-straw/');
  await expect(page.locator('#recipes .recipeCard')).toHaveCount(0);
  await expect(page.locator('.acquisitionCard')).toContainText('小麦');
  await expect(page.locator('.acquisitionCard')).toContainText('玉米');

  await page.goto('./cooking/item/crabbersdelight-crab-claw/');
  await expect(page.locator('.acquisitionCard.acquisitionNone')).toContainText('当前服务器暂无获取途径');
  await expect(page.locator('#usage')).toContainText('当前服务器暂无获取方式');

  await page.goto('./cooking/item/crabbersdelight-signed-note/');
  await expect(page.locator('.acquisitionCard')).toContainText('空白便笺');
  await expect(page.locator('.acquisitionCard')).toContainText('副本');

  await page.goto('./cooking/item/crabbersdelight-palm-sapling/');
  await expect(page.locator('.acquisitionCard')).toContainText('海边');
  await expect(page.locator('.acquisitionCard')).not.toContainText('MC 百科');
  await expect(page.locator('.sideCard, .sourceCard').first()).not.toContainText('MC 百科资料');
});

test('kitchen library remains readable without JavaScript and fits mobile', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('./topic/cooking/');
  await expect(page.locator('h1')).toHaveText('厨房与料理');
  await expect(page.locator('.dishCard')).toHaveCount(639);
  await expect(page.locator('.dishCard').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator('.dishCard').first().click();
  await expect(page.locator('h1')).not.toHaveText('厨房与料理');
  await expect(page.locator('#recipes .recipeCard').first()).toBeVisible();
  await context.close();
});
