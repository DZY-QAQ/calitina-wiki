import { test, expect } from '@playwright/test';
test('search with Chinese IME, hotkey, keyboard and no hits', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Control+k');
  const input = page.locator('.query input');
  await input.fill('厨锅合成');
  await expect(page.locator('.results a').first()).toHaveAttribute('href', /wiki\/farm\/#cooking-pot$/);
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await expect(input).toBeVisible();
  await input.press('Enter');
  await expect(page.locator('#cooking-pot')).toBeInViewport();
  await page.locator('.find').click();
  await input.fill('<notag>');
  await expect(page.locator('.results')).toContainText('没有找到');
  await input.fill('烤架 翻面');
  await expect(page.locator('.results a').first()).toHaveAttribute('href', /bbq\/#turn$/);
  await input.press('ArrowDown');
  await expect(page.locator('.results a').nth(1)).toHaveClass('chosen');
  await input.press('Escape');
  await expect(page.locator('.find')).toBeFocused();
});
test('failed index fetch is recoverable', async ({ page }) => {
  await page.route('**/search.json', (route) => route.abort());
  await page.goto('./');
  await page.locator('.box').click();
  await expect(page.locator('.results')).toContainText('无法加载');
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('无法加载');
  await expect(page.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Escape');
  await page.locator('.cats a').first().click();
  await expect(page.locator('article h1')).toHaveText('新手指南');
});
test('combobox keeps focus and announces selection, empty results and recovery', async ({ page }) => {
  await page.goto('./');
  await page.locator('[data-find]:visible').first().click();
  const dialog = page.getByRole('dialog', { name: '搜索维基' });
  const input = dialog.getByRole('combobox', { name: '关键词' });
  const list = dialog.getByRole('listbox');
  const status = dialog.getByRole('status');
  const options = list.getByRole('option');
  await expect(list).toBeVisible();
  await expect(input).toHaveAttribute('aria-controls', (await list.getAttribute('id'))!);
  await expect(input).toHaveAttribute('aria-autocomplete', 'list');
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toContainText('常用入口');
  await input.fill('烤架 翻面');
  await expect(options.nth(1)).toBeVisible();
  await expect(status).toContainText(`${await options.count()} 条`);
  async function selected(i: number) {
    await expect(input).toBeFocused();
    await expect(list.getByRole('option', { selected: true })).toHaveCount(1);
    await expect(options.nth(i)).toHaveAttribute('aria-selected', 'true');
    await expect(input).toHaveAttribute(
      'aria-activedescendant',
      (await options.nth(i).getAttribute('id'))!,
    );
  }
  await selected(0);
  await input.press('ArrowDown');
  await selected(1);
  await input.press('ArrowUp');
  await selected(0);
  await input.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
  await expect(dialog).toBeVisible();
  await input.fill('<notag>');
  await expect(status).toContainText('没有找到');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).not.toHaveAttribute('aria-activedescendant', /.*/);
  await expect(list).toBeHidden();
  await input.fill('厨房与料理');
  await selected(0);
  await expect(options.first()).toHaveAttribute('href', /\/topic\/cooking\/$/);
  await options.first().click();
  await expect(page.locator('article h1')).toHaveText('厨房与料理');
});

test('search links land on the connection and trade sections', async ({ page }) => {
  await page.goto('./');
  for (const [query, target] of [
    ['1093799569', '#connect'],
    ['远古残骸作为货币', '#trade'],
  ]) {
    await page.locator('[data-find]:visible').first().click();
    await page.getByRole('combobox', { name: '关键词' }).fill(query);
    await page.getByRole('option').first().click();
    await expect(page.locator(`article ${target}`)).toBeInViewport();
  }
});
