import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadCookingLibrary, usedByCookingItems } from '../src/lib/cooking.ts';
import { buildIndex, loadCatalog } from '../src/lib/catalog.ts';
import {
  KALEIDO_FOOD_NOTICE,
  KALEIDO_UPDATE_PATH,
  cookingRefName,
  cookingSearchPreview,
  cookingStatConflicts,
  extractNutrientClaims,
  isGenericKitchenCopy,
  isKaleidoDietary,
  isKaleidoItem,
  kaleidoNotice,
  presentCookingCard,
  presentCookingItem,
  presentCookingStats,
  stripKitchenArtifacts,
} from '../src/lib/cooking-display.ts';

const library = loadCookingLibrary('.');
const items = library.items;
const find = (id: string) => items.find((item) => item.id === id)!;
const views = items.map((item) => presentCookingItem(item));
const visibleText = (view: (typeof views)[number]) =>
  [
    view.summary,
    ...view.usage,
    ...(view.archive?.lines || []),
    ...view.notes,
    view.stats.note,
    view.acquisition.note,
    ...view.acquisition.lines,
    view.acquisition.summary,
    ...view.quick.uses,
    ...view.quick.steps,
    ...view.quick.materials,
    ...view.quick.tools,
  ].join('\n');
const allVisibleText = (view: (typeof views)[number]) => `${visibleText(view)}\n${view.archive?.label || ''}`;

test('presentation keeps the 639 items and 696 recipes intact and never mutates raw data', () => {
  const before = JSON.stringify(library);
  assert.equal(items.length, 639);
  assert.equal(library.packs.length, 7);
  assert.equal(items.reduce((sum, item) => sum + item.recipes.length, 0), 696);
  for (const item of items) presentCookingItem(item, { usedBy: usedByCookingItems(library, item).map((x) => x.name) });
  assert.equal(JSON.stringify(library), before);

  const applePie = find('farmersdelight:apple_pie');
  const pieRecipe = applePie.recipes[0];
  const ingredients = pieRecipe.ingredients.map((ref) => `${ref.name}×${ref.count}`);
  const outputCount = pieRecipe.outputCount;
  presentCookingItem(applePie);
  assert.deepEqual(applePie.recipes[0].ingredients.map((ref) => `${ref.name}×${ref.count}`), ingredients);
  assert.equal(applePie.recipes[0].outputCount, outputCount);
});

test('displayed text drops icon placeholders, recipe jargon and generic boilerplate', () => {
  for (const view of views) {
    const text = allVisibleText(view);
    assert.doesNotMatch(text, /[（(]\s*×\s*\d+\s*[）)]/, view.item.id);
    assert.doesNotMatch(text, /精确配方|模糊配方|精准配方|种子码/, view.item.id);
    assert.ok(view.summary.trim(), view.item.id);
  }
  assert.equal(items.filter((item) => isGenericKitchenCopy(item.summary)).length, 151);
  assert.equal(
    views.filter((view) => isGenericKitchenCopy(view.summary)).length,
    0,
  );
  assert.equal(stripKitchenArtifacts('恢复 14 点饥饿值和 21 点（ × 11）饱和度，给予 5 分钟效果。'), '恢复 14 点饥饿值和 21 点饱和度，给予 5 分钟效果。');
  assert.equal(stripKitchenArtifacts('放入 胡萝卜 ×3、土豆 ×2。'), '放入 胡萝卜 ×3、土豆 ×2。');
});

test('the 295 exact summary/description duplicates are not rendered twice', () => {
  const duplicates = items.filter((item) => item.summary === item.description);
  assert.equal(duplicates.length, 295);
  for (const view of views) {
    assert.ok(!view.usage.includes(view.summary), view.item.id);
    assert.equal(new Set(view.usage).size, view.usage.length, view.item.id);
  }
});

test('conflicting recovery numbers are omitted without choosing either source', () => {
  const friedRice = presentCookingItem(find('farmersdelight:fried_rice'));
  assert.deepEqual(friedRice.stats.conflictFields, ['nutrition', 'saturation']);
  assert.equal(friedRice.stats.nutrition, undefined);
  assert.equal(friedRice.stats.saturation, undefined);
  assert.match(friedRice.stats.note, /请以游戏内物品说明为准/);
  const riceText = visibleText(friedRice);
  assert.doesNotMatch(riceText, /21\s*点/);
  assert.doesNotMatch(riceText, /14\s*点/);

  const pumpkin = presentCookingItem(find('farmersdelight:stuffed_pumpkin'));
  assert.deepEqual(pumpkin.stats.conflictFields, ['saturation']);
  assert.equal(pumpkin.stats.saturation, undefined);
  assert.equal(pumpkin.stats.nutrition, 14);
  assert.match(pumpkin.stats.note, /请以游戏内物品说明为准/);
  const pumpkinText = visibleText(pumpkin);
  assert.doesNotMatch(pumpkinText, /21\s*点/);
  assert.doesNotMatch(pumpkinText, /20\s*点/);
  assert.doesNotMatch(pumpkinText, /[（(]\s*×\s*\d+\s*[）)]/);

  assert.ok(views.filter((view) => view.stats.conflictFields.length).length > 0);
  for (const view of views) {
    for (const field of view.stats.conflictFields) {
      assert.equal(view.stats[field], undefined, `${view.item.id} ${field}`);
      assert.equal(extractNutrientClaims(visibleText(view))[field].length, 0, `${view.item.id} ${field}`);
    }
  }
});

test('森罗 food and drink show the short server notice and hide original-mod effects and stats', () => {
  const kaleidoFood = items.filter(isKaleidoDietary);
  assert.equal(kaleidoFood.length, 115);
  assert.deepEqual(kaleidoNotice(), {
    title: '本服提示',
    text: KALEIDO_FOOD_NOTICE,
    linkLabel: '查看 2026-12-06 更新公告',
    href: KALEIDO_UPDATE_PATH,
  });
  assert.equal(KALEIDO_FOOD_NOTICE, '本服森罗物语的食物暂时没有效果。');
  assert.equal(items.filter(isKaleidoItem).length, 197);
  for (const item of kaleidoFood) {
    const view = presentCookingItem(item);
    const card = presentCookingCard(item);
    assert.equal(view.notice?.text, KALEIDO_FOOD_NOTICE, item.id);
    assert.equal(view.notice?.href, KALEIDO_UPDATE_PATH, item.id);
    assert.equal(view.isKaleidoDietary, true, item.id);
    assert.equal(view.stats.nutrition, undefined, item.id);
    assert.equal(view.stats.saturation, undefined, item.id);
    assert.equal(view.stats.hiddenForKaleido, true, item.id);
    assert.deepEqual(view.effects, [], item.id);
    assert.equal(card.kaleidoBadge, '暂时没有效果', item.id);
    assert.doesNotMatch(`${card.summary} ${view.summary} ${view.quick.uses.join(' ')}`, /水下呼吸|饱腹代偿|伤害吸收|生命恢复|滋养|抗火|迅捷|力量/, item.id);
    assert.doesNotMatch(view.notice?.text || '', /服主确认|不作本服承诺|饥饿值是否生效暂未确认/);
    if (view.archive) assert.equal(view.archive.label, '原模组资料（仅供参考）');
  }
  const nonFoodKaleido = items.filter((item) => isKaleidoItem(item) && !isKaleidoDietary(item));
  assert.ok(nonFoodKaleido.length > 0);
  for (const item of nonFoodKaleido) {
    const view = presentCookingItem(item);
    assert.equal(view.notice, null, item.id);
    assert.equal(presentCookingCard(item).kaleidoBadge, '', item.id);
  }
});

test('森罗 notice does not leak onto other packs and no card advertises steps', () => {
  const farmersFood = find('farmersdelight:cooked_bacon');
  const view = presentCookingItem(farmersFood);
  assert.equal(view.notice, null);
  assert.equal(view.stats.nutrition, 4);
  assert.equal(view.stats.saturation, 6.4);
  assert.equal(presentCookingCard(farmersFood).kaleidoBadge, '');
  for (const item of items) {
    const card = presentCookingCard(item);
    assert.doesNotMatch(card.summary, /按下方\s*\d+\s*步操作|步操作/, item.id);
  }
});

test('items without recipes distinguish found, unrecorded and unavailable acquisition', () => {
  const nonRecipeStatus = items.filter((item) => item.acquisitionStatus !== 'recipe');
  assert.equal(nonRecipeStatus.length, 68);
  assert.equal(nonRecipeStatus.filter((item) => item.acquisitionStatus === 'found').length, 61);
  assert.equal(nonRecipeStatus.filter((item) => item.acquisitionStatus === 'unknown').length, 6);
  assert.equal(nonRecipeStatus.filter((item) => item.acquisitionStatus === 'none').length, 1);
  const withoutRecipes = items.filter((item) => item.recipes.length === 0);
  assert.equal(withoutRecipes.length, 66);
  assert.equal(withoutRecipes.filter((item) => item.acquisitionStatus === 'found').length, 59);
  assert.equal(withoutRecipes.filter((item) => item.acquisitionStatus === 'unknown').length, 6);
  assert.equal(withoutRecipes.filter((item) => item.acquisitionStatus === 'none').length, 1);

  for (const item of nonRecipeStatus) {
    const view = presentCookingItem(item);
    const card = presentCookingCard(item);
    if (!item.recipes.length) {
      assert.deepEqual(view.quick.tools, [], item.id);
      assert.deepEqual(view.quick.materials, [], item.id);
      assert.deepEqual(view.quick.steps, [], item.id);
    }
    assert.ok(view.quick.obtain.length > 0, item.id);
    if (item.acquisitionStatus === 'found') {
      assert.equal(view.acquisition.kind, 'found', item.id);
      assert.ok(view.acquisition.lines.length > 0, item.id);
      if (!item.recipes.length) assert.equal(card.metaLabel, '已收录获取方式', item.id);
    } else if (item.acquisitionStatus === 'unknown') {
      assert.equal(view.acquisition.kind, 'unrecorded', item.id);
      assert.equal(view.acquisition.label, '暂未收录获得方法', item.id);
      assert.equal(card.metaLabel, '暂未收录获得方法', item.id);
      assert.match(view.acquisition.summary, /\/cer/, item.id);
      assert.equal(view.acquisition.showCerHelp, true, item.id);
    } else {
      assert.equal(view.acquisition.kind, 'unavailable', item.id);
      assert.equal(view.acquisition.label, '目前无法获得', item.id);
      assert.equal(card.metaLabel, '目前无法获得', item.id);
      assert.doesNotMatch(card.metaLabel, /获得方式见下方/, item.id);
    }
    assert.doesNotMatch(card.metaLabel, /获得方式见下方/, item.id);
  }

  const bark = presentCookingItem(find('farmersdelight:tree_bark'));
  assert.equal(bark.quick.tools.length, 0);
  assert.match(bark.acquisition.lines.join(' '), /斧/);
  assert.match(bark.summary, /斧/);
  assert.ok(bark.quick.uses.some((use) => /堆肥/.test(use)));
  assert.doesNotMatch(bark.quick.obtain, /无需制作工具/);
  const broth = presentCookingItem(find('farmersdelight:bone_broth'));
  assert.deepEqual(broth.quick.uses, []);
});

test('recipe jargon is rewritten as tool, amounts and action for players', () => {
  const jargonItems = items.filter((item) => /精确配方|模糊配方|精准配方|种子码/.test(
    [item.summary, item.description, ...item.acquisition].join('\n'),
  ));
  assert.equal(jargonItems.length, 13);
  for (const item of jargonItems) {
    const view = presentCookingItem(item);
    const card = presentCookingCard(item);
    assert.doesNotMatch(view.summary, /精确配方|模糊配方|精准配方|种子码/, item.id);
    assert.match(view.summary, new RegExp(item.recipes[0].method), item.id);
    assert.match(view.summary, /准备/, item.id);
    assert.doesNotMatch(card.summary, /步操作|下方/, item.id);
  }
  const pepper = presentCookingItem(find('kaleidoscopecookery:stuffed_tiger_skin_pepper'));
  assert.match(pepper.summary, /青辣椒 ×4/);
  assert.match(pepper.summary, /生切制小肉 ×4/);
  assert.match(pepper.summary, /按下方 2 步操作/);
  assert.doesNotMatch(presentCookingCard(find('kaleidoscopecookery:stuffed_tiger_skin_pepper')).summary, /步操作|下方/);
});

test('generic category copy becomes a useful acquisition or downstream-product sentence', () => {
  for (const item of items.filter((entry) => isGenericKitchenCopy(entry.summary))) {
    const usedBy = usedByCookingItems(library, item).map((entry) => entry.name);
    const view = presentCookingItem(item, { usedBy });
    assert.notEqual(view.summary, item.summary, item.id);
    assert.ok(!isGenericKitchenCopy(view.summary), item.id);
    if (item.category === 'building') assert.doesNotMatch(view.summary, /储物|收纳/, item.id);
    if ((item.category === 'ingredient' || item.category === 'crop') && usedBy.length) {
      assert.match(view.summary, /^可用于制作：/, item.id);
      assert.match(view.summary, new RegExp(usedBy[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), item.id);
    }
  }
});

test('optional ingredients stay alternatives and search metadata remains available', () => {
  const quiche = find('brewinandchewin:quiche');
  const view = presentCookingItem(quiche);
  assert.ok(view.quick.materials.some((line) => line.includes('淡黄奶酪块或绯红奶酪块（任选其一）')));
  const ref = quiche.recipes[0].ingredients.find((entry) => entry.options?.length)!;
  assert.equal(cookingRefName(ref), '淡黄奶酪块或绯红奶酪块');
  const sliced = quiche.recipes[0].ingredients.find((entry) => entry.options?.length)!.options!;
  assert.ok(sliced.every((option) => !view.quick.materials.some((line) => line.startsWith(`${option.name} ×`))));

  const braised = find('kaleidoscopecookery:braised_fish');
  const card = presentCookingCard(braised);
  assert.equal(card.english, 'Braised Fish');
  assert.match(card.summary, /生鳕鱼类/);
});

test('森罗 guide copy and kitchen detail source stay aligned with the owner announcement', () => {
  const guide = readFileSync('src/content/wiki/cooking/kaleido.md', 'utf8');
  assert.match(guide, /本服森罗物语的食物暂时没有效果/);
  assert.match(guide, /\/updates\/#v2026-12-06/);
  assert.doesNotMatch(guide, /服主确认|不作本服承诺|饥饿值是否生效暂未确认/);
  const farm = readFileSync('src/content/wiki/cooking/farm.md', 'utf8');
  assert.match(farm, /森罗厨房[^\n]*暂时没有效果/);
});

test('global search keeps raw text for matching but shows clean previews for kitchen items', () => {
  const index = buildIndex(loadCatalog('.'));
  const braised = index.find((row) => row.url === '/cooking/item/kaleidoscopecookery-braised-fish/') as
    | (ReturnType<typeof buildIndex>[number] & { preview?: string })
    | undefined;
  assert.ok(braised);
  assert.match(braised!.text, /水下呼吸/);
  assert.equal(braised!.preview, '本服森罗物语的食物暂时没有效果。炒锅翻炒：备齐生鳕鱼类、碗。');
  assert.doesNotMatch(braised!.preview!, /水下呼吸|服主确认|不作本服承诺/);
  assert.match(braised!.aliases.join(' '), /Braised Fish/);

  const friedRice = index.find((row) => row.url === '/cooking/item/farmersdelight-fried-rice/') as
    | (ReturnType<typeof buildIndex>[number] & { preview?: string })
    | undefined;
  assert.ok(friedRice?.preview);
  assert.match(friedRice!.preview!, /主料：稻米类、蛋类/);
  assert.doesNotMatch(friedRice!.preview!, /21|（ ×|饥饿值/);

  for (const item of items) {
    const preview = cookingSearchPreview(item, { usedBy: usedByCookingItems(library, item).map((entry) => entry.name) });
    assert.ok(preview.trim(), item.id);
    assert.ok(!preview.includes(item.id), item.id);
    assert.doesNotMatch(preview, /[（(]\s*×\s*\d+\s*[）)]|种子码|精确配方|模糊配方/, item.id);
    assert.doesNotMatch(preview, /(?:farmersdelight|kaleidoscopecookery|minecraft|brewinandchewin|crabbersdelight|endsdelight|barbequesdelight|corndelight):[a-z_]+/, item.id);
    if (isKaleidoDietary(item)) assert.ok(preview.startsWith(KALEIDO_FOOD_NOTICE), item.id);
    else assert.ok(!preview.includes('暂时没有效果'), item.id);
  }
  assert.ok(index.filter((row) => !row.url.startsWith('/cooking/item/')).every((row) => !(row as { preview?: string }).preview));
});
