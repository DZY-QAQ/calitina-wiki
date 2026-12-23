import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog, sitePath, buildIndex } from '../src/lib/catalog.ts';
import { search } from '../src/lib/search.ts';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const catalog = loadCatalog('.');
test('eight categories and stable links', () => {
  assert.equal(catalog.categories.length, 8);
  assert.equal(sitePath('/wiki/farm/', '/server/'), '/server/wiki/farm/');
  assert.equal(
    catalog.articles.some((a) => a.slug === 'farm' && a.sections.some((s) => s.id === 'cooking-pot')),
    true,
  );
});
test('real article index resolves each kitchen task', () => {
  const index = buildIndex(catalog);
  for (const [q, slug] of Object.entries({
    厨锅合成: 'farm',
    炖锅合成: 'farm',
    红烧鱼: 'kaleido',
    '啤酒 发酵': 'brew',
    捕蟹笼: 'crab',
    香煎龙蛋: 'end',
    玉米粒: 'corn',
    '烤架 翻面': 'bbq',
  }))
    assert.ok(
      search(index, q)
        .slice(0, 3)
        .some((r) => r.url.includes(`/wiki/${slug}/#`)),
      q,
    );
  for (const q of ['/cer', '/cer search', '/cer hand', '/cer target', '/cer craft', '/cer items', '/cer open [界面包名]', '/home']) assert.ok(search(index, q)[0].commands.includes(q), q);
});
test('original artwork and cooking data', () => {
  const files = JSON.parse(readFileSync('docs/migration/assets.json', 'utf8')).assets;
  for (const [file, entry] of Object.entries<any>(files)) {
    const buf = readFileSync('public/media/' + (file.startsWith('java-') ? 'vanilla/' : '') + file);
    assert.equal(createHash('sha1').update(buf).digest('hex'), entry.sha1);
    if (file === 'farm-hero.png')
      assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [1920, 823]);
  }
  assert.deepEqual(
    catalog.articles.filter((a) => a.topic === 'cooking').map((a) => a.sections.length),
    [4, 4, 4, 4, 5, 4, 4],
  );
});
test('the approval group number lands on the connection prerequisite', () => {
  const index = buildIndex(catalog);
  const [hit] = search(index, '1093799569');
  assert.equal(hit.url, '/wiki/join/#connect');
  assert.match(hit.text, /1093799569.*通过审核.*连接服务器/);
  assert.doesNotMatch(index.find((r) => r.url === '/wiki/join/')!.text, /1093799569/);
});
test('inline formatting preserves continuous phrases without joining blocks', () => {
  const index = buildIndex(catalog);
  assert.equal(search(index, '远古残骸作为货币')[0]?.url, '/wiki/rules/#trade');
  const article = {
    ...catalog.articles[0],
    intro:
      '<p>甲<a href="#">乙</a><em>丙</em></p><p>丁<br>戊</p><table><tr><td>己</td><td>庚</td></tr></table>',
  };
  const rows = buildIndex({ ...catalog, articles: [article] });
  assert.match(rows.find((r) => r.url === `/wiki/${article.slug}/`)!.text, /甲乙丙 丁 戊 己 庚/);
});
test('cooking topic and aliases resolve under the base path and scope section searches', () => {
  const index = buildIndex(catalog, '/server/');
  const url = '/server/topic/cooking/';
  assert.equal(index.filter((r) => r.url === url).length, 1);
  for (const query of ['厨房与料理', '厨房', '料理', '烹饪']) {
    const [topic] = search(index, query);
    assert.equal(topic?.url, url, query);
    assert.equal(topic.title, '厨房与料理');
  }
  for (const article of catalog.articles.filter((a) => a.topic === 'cooking')) {
    for (const s of article.sections) {
      const row = index.find((r) => r.url === `/server/wiki/${article.slug}/#${s.id}`);
      assert.equal(row?.path, `特色内容 · 厨房与料理 · ${article.title}`);
    }
  }
  assert.equal(search(index, '厨房与料理 炖锅合成')[0]?.url, '/server/wiki/farm/#cooking-pot');
  assert.ok(!index.find((r) => r.url === '/server/wiki/join/#connect')!.path.includes('厨房与料理'));
});

test('kitchen library is structured, illustrated and connected to global search', () => {
  const library = catalog.cooking;
  assert.ok(library.items.length >= 600);
  assert.equal(library.packs.length, 7);
  assert.ok(library.categories.length >= 6);
  for (const item of library.items) {
    assert.ok(item.id && item.slug && item.name && item.category && item.pack);
    assert.ok(item.icon && existsSync('public' + item.icon), item.id + ' icon');
    for (const recipe of item.recipes) {
      assert.ok(recipe.method && recipe.ingredients.length > 0, `${item.id} / ${recipe.id}`);
      assert.ok(recipe.steps.length > 0, `${item.id} / ${recipe.id} steps`);
    }
  }
  const index = buildIndex(catalog);
  for (const [query, slug] of [
    ['红烧鱼', 'kaleidoscopecookery-braised-fish'],
    ['Braised Fish', 'kaleidoscopecookery-braised-fish'],
    ['番茄牛腩汤', 'kaleidoscopecookery-tomato-beef-brisket-soup'],
    ['水下呼吸', 'kaleidoscopecookery-braised-fish'],
  ] as const) {
    assert.ok(search(index, query).some((row) => row.url === `/cooking/item/${slug}/`), query);
  }
  assert.ok(
    search(index, '生鳕鱼').some((row) => row.url === '/cooking/item/kaleidoscopecookery-braised-fish/'),
    'ingredient name should find recipe products',
  );
  assert.ok(
    search(index, '酒桶 发酵').some((row) => row.url.startsWith('/cooking/item/brewinandchewin-')),
    'method should find recipe products',
  );
  assert.ok(
    search(index, '原木 去皮').some((row) => row.url === '/cooking/item/farmersdelight-tree-bark/'),
    'acquisition method should remain searchable for tree bark',
  );
  assert.ok(
    search(index, '玉米 草秆').some((row) => row.url === '/cooking/item/farmersdelight-straw/'),
    'acquisition method should remain searchable for straw',
  );
});

test('MC Encyclopedia recipes lead, and items without complete tables expose acquisition methods', () => {
  const items = catalog.cooking.items;
  const applePie = items.find((item) => item.id === 'farmersdelight:apple_pie')!;
  assert.equal(applePie.recipes.length, 1);
  assert.equal(applePie.recipes[0].source, 'mcmod');
  assert.equal(applePie.recipes[0].method, '工作台合成');
  assert.ok(applePie.recipes[0].ingredients.some((x) => x.name === '苹果' && x.count === 3));

  const braisedFish = items.find((item) => item.id === 'kaleidoscopecookery:braised_fish')!;
  assert.equal(braisedFish.recipes.length, 2);
  assert.ok(braisedFish.recipes.every((r) => r.source === 'mcmod' && !r.notes.some((n) => /移除/.test(n))));

  const beer = items.find((item) => item.id === 'brewinandchewin:beer')!;
  assert.equal(beer.recipes.length, 1);
  assert.equal(beer.recipes[0].method, '酒桶发酵');
  assert.equal(beer.recipes[0].temperature, '常温');
  assert.equal(beer.acquisitionStatus, 'recipe');
  assert.ok(beer.acquisition.some((line) => /小麦/.test(line) && /常温/.test(line)));
  assert.deepEqual(beer.recipes[0].ingredients.map((entry) => `${entry.name}×${entry.count}`), ['水×1', '小麦×1', '小麦种子×1', '棕色蘑菇×1']);
  assert.match(beer.recipes[0].steps.join(' '), /倒入 水/);
  assert.match(beer.recipes[0].steps.join(' '), /常温.*480 秒/);

  const cocoaFudge = items.find((item) => item.id === 'brewinandchewin:cocoa_fudge')!;
  assert.deepEqual(cocoaFudge.recipes[0].ingredients.map((entry) => `${entry.name}×${entry.count}`), ['牛奶×1', '糖×1', '可可豆×2']);
  assert.match(cocoaFudge.recipes[0].steps.join(' '), /寒冷.*480 秒/);

  const cakeSlice = items.find((item) => item.id === 'farmersdelight:cake_slice')!;
  assert.deepEqual(cakeSlice.recipes[0].ingredients.map((entry) => entry.name), ['蛋糕']);
  assert.equal(cakeSlice.recipes[0].tool?.name, '刀具');
  assert.doesNotMatch(cakeSlice.recipes[0].steps[0], /刀具/);

  const crayfishClaw = items.find((item) => item.id === 'crabbersdelight:crab_claw')!;
  assert.equal(crayfishClaw.acquisitionStatus, 'none');
  assert.equal(crayfishClaw.acquisitionNote, '当前服务器暂无获取方式。');
  assert.match(crayfishClaw.description, /当前服务器暂无获取方式/);

  for (const item of items.filter((x) => !x.recipes.length && x.acquisitionStatus === 'found')) {
    assert.ok(item.acquisition.length > 0, item.id);
  }

  for (const id of [
    'crabbersdelight:signed_note', 'crabbersdelight:worm', 'crabbersdelight:message_bottle',
    'crabbersdelight:bottled_note', 'crabbersdelight:conch', 'crabbersdelight:palm_log',
    'crabbersdelight:palm_leaves', 'crabbersdelight:palm_sapling',
  ]) {
    const item = items.find((x) => x.id === id)!;
    assert.equal(item.acquisitionStatus, 'found', id);
    assert.ok(item.acquisition.length > 0, id);
  }
  assert.match(items.find((x) => x.id === 'crabbersdelight:palm_sapling')!.acquisition.join(' '), /海边/);

  for (const id of ['farmersdelight:tree_bark', 'farmersdelight:straw']) {
    const item = items.find((x) => x.id === id)!;
    assert.equal(item.recipes.length, 0, `${id} should use acquisition instead of partial recipe cards`);
    assert.equal(item.acquisitionStatus, 'found', id);
    assert.ok(item.acquisition.length > 0, id);
  }
  assert.match(items.find((x) => x.id === 'farmersdelight:tree_bark')!.acquisition.join(' '), /原木.*斧.*去皮/);
});

test('all displayed recipe fields are localized Chinese without raw tag strings', () => {
  for (const item of catalog.cooking.items) {
    for (const recipe of item.recipes) {
      const refs = [...recipe.ingredients, recipe.tool, recipe.container, ...Object.values(recipe.patternIngredients || {})].filter(Boolean);
      const checkRef = (ref: any) => {
        if (ref.options?.length) return ref.options.forEach(checkRef);
        assert.doesNotMatch(ref.name || '', /[A-Za-z#:]|（标签）|同类材料|专用材料|工作时间/, `${item.id} / ${recipe.id}`);
      };
      refs.forEach(checkRef);
      for (const text of [recipe.method, ...recipe.notes, ...recipe.steps]) {
        assert.doesNotMatch(text, /#?(?:forge|c|minecraft):|（标签）|\bmilk\b|MC\s*百科|CraftEngine|此配方来自|资料配方|本服配置|同类材料|专用材料/i, item.id);
      }
    }
    for (const line of [...item.acquisition, ...item.notes]) {
      assert.doesNotMatch(line, /#?(?:forge|c|minecraft):|（标签）|\bmilk\b|MC\s*百科|CraftEngine|本服配置/i, item.id);
    }
  }
});

test('login mode and item protection commands are searchable and copy without optional arguments', () => {
  const index = buildIndex(catalog);
  for (const syntax of ['/premium', '/freemium', '/premium help', '/freemium help', '/anticlonetool lock', '/anticlonetool unlock']) {
    const matches = catalog.commands.filter(c => c.syntax === syntax);
    assert.equal(matches.length, 1);
    const command = matches[0];
    const anchor = syntax.startsWith('/anticlonetool') ? 'copy-lock' : 'premium';
    assert.ok(search(index, syntax).some(r => r.url === '/wiki/commands/#' + anchor && r.commands.includes(syntax)));
    if (syntax.endsWith(' help')) assert.equal(command.optionalArgument, 'query');
    else if (anchor === 'premium') assert.equal(command.permission, 'authme.player.' + syntax.slice(1));
  }
});

test('feature enchantments cover the server, knives and all 17 DNT loot entries', () => {
  const rows = buildIndex(catalog, '/calitina-wiki/');
  const root = '/calitina-wiki/wiki/enchantments/#';
  for (const [query, anchor] of Object.entries({
    超耐久: 'super-durability', 不详宝库: 'super-durability', 被刺: 'backstabbing', 背刺: 'backstabbing',
    DNT附魔: 'dnt', 空中杀手: 'weapons', 引力: 'ranged', 光合作用: 'gear', 迅猛翱翔: 'flight',
  })) assert.equal(search(rows, query)[0].url, root + anchor, query);
  const page = catalog.articles.find(a => a.slug === 'enchantments')!;
  assert.equal(page.category, 'features');
  assert.equal(page.sections.reduce((n,s) => n + (s.html.match(/<td><strong>/g) ?? []).length, 0), 17);
  assert.match(page.sections[0].text, /不祥宝库.*5%.*铁砧.*保留/);
});
