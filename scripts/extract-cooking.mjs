/**
 * Builds the structured kitchen catalogue from the server's CraftEngine pack.
 * MC Encyclopedia item lists and descriptions are cached under docs/migration.
 *
 * Usage: node scripts/extract-cooking.mjs
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseDocument } from 'yaml';

const root = resolve('.');
const resourcesArg = process.argv.find((x) => x.startsWith('--resources='))?.split('=')[1];
const resources = resolve(
  resourcesArg || process.env.COOKING_RESOURCES || 'D:/server_test/lophine263/plugins/CraftEngine/resources',
);
const mcmodDir = join(root, 'docs/migration');
const mcmodDetails = JSON.parse(readFileSync(join(mcmodDir, 'mcmod-cooking.json'), 'utf8'));
const mcmodLists = JSON.parse(readFileSync(join(mcmodDir, 'mcmod-cooking-lists.json'), 'utf8'));
const mcmodRecipes = existsSync(join(mcmodDir, 'mcmod-cooking-recipes.json'))
  ? JSON.parse(readFileSync(join(mcmodDir, 'mcmod-cooking-recipes.json'), 'utf8'))
  : {};
const vanillaTranslations = JSON.parse(readFileSync(join(mcmodDir, 'vanilla-zh_cn.json'), 'utf8'));

const packMeta = {
  farmersdelight: { name: '农夫乐事', guide: 'farm', classId: '2820', summary: '耕种、切配、煎炒与炖煮的基础厨房体系。' },
  kaleidoscopecookery: { name: '森罗厨房', guide: 'kaleido', classId: '20850', summary: '炒锅、汤锅、蒸笼、茶壶与各地菜肴。' },
  corndelight: { name: '玉米乐事', guide: 'corn', classId: '5646', summary: '从玉米粒到爆米花、玉米饼与玉米浓汤。' },
  crabbersdelight: { name: '蟹农乐事', guide: 'crab', classId: '11415', summary: '捕蟹笼、蚯蚓箱、海产切配与沿海料理。' },
  endsdelight: { name: '末地乐事', guide: 'end', classId: '6298', summary: '末地食材、龙蛋料理、紫颂果饮与龙齿刀。' },
  barbequesdelight: { name: '烧烤乐事', guide: 'bbq', classId: '14508', summary: '穿串、翻面烤制与六种风味调味料。' },
  brewinandchewin: { name: '饮酒作乐', guide: 'brew', classId: '6829', summary: '酒桶发酵、温控饮品与奶酪熟成。' },
};

const categoryOrder = [
  { id: 'food', label: '食物料理', summary: '正餐、小吃、甜点与可放置的大餐' },
  { id: 'drink', label: '饮品与酒', summary: '茶、果汁、发酵酒与奶饮' },
  { id: 'ingredient', label: '食材与材料', summary: '基础食材、调味料与加工原料' },
  { id: 'crop', label: '作物与种子', summary: '可种植的作物、种子与树苗' },
  { id: 'equipment', label: '厨具与设备', summary: '炉灶、锅具、切配台与加工设备' },
  { id: 'building', label: '建筑与装饰', summary: '橱柜、箱桶、餐具与厨房摆件' },
  { id: 'tool', label: '工具与装备', summary: '刀具、农具、服饰与垂钓用具' },
  { id: 'other', label: '其它物品', summary: '饲料、便笺与其他功能性物品' },
];

const rawCategoryMap = {
  食物: 'food', 大餐: 'food', 甜食: 'food', 面食: 'food', 炖汤: 'food', 方块食物: 'food', 拼盘: 'food', 失败品: 'food', 饲料: 'other',
  饮品: 'drink',
  材料: 'ingredient', 食材: 'ingredient', 资源: 'ingredient', 调料: 'ingredient',
  种子: 'crop', 作物: 'crop', 耕地: 'crop',
  厨具: 'equipment', 设备: 'equipment', 功能方块: 'equipment',
  建筑方块: 'building', 装饰方块: 'building', 装饰品: 'building', 容器: 'building',
  工具: 'tool', 装备: 'tool', 载具: 'tool', 药水: 'tool', 仅创造: 'other', 其它物品: 'other',
};

const collapse = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const norm = (s) =>
  collapse(s)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·・'’"“”《》【】\[\]()（）.,，。:：/\\_-]/g, '');

const mcmodTagNames = {
  'barbequesdelight:skewers': '烤串类',
  'brewinandchewin:foods/cheese_wedge': '奶酪块类',
  'c:berries': '浆果类', 'c:bread': '面包类', 'c:cobblestone': '圆石类',
  'c:cooked_beef': '熟牛肉类', 'c:cooked_chicken': '熟鸡肉类', 'c:cooked_eggs': '熟蛋类',
  'c:cooked_fishes/salmon': '熟鲑鱼类', 'c:cooked_mutton': '熟羊肉类', 'c:cooked_pork': '熟猪肉类',
  'c:crops/beetroot': '甜菜根类', 'c:crops/cabbage': '卷心菜类', 'c:crops/carrot': '胡萝卜类',
  'c:crops/chilipepper': '辣椒类', 'c:crops/corn': '玉米类', 'c:crops/lettuce': '生菜类',
  'c:crops/onion': '洋葱类', 'c:crops/potato': '马铃薯类', 'c:crops/rice': '稻米类', 'c:crops/tomato': '番茄类',
  'c:dough': '面团类', 'c:dough/wheat': '小麦面团类', 'c:drinks/milk': '奶类饮品', 'c:eggs': '蛋类',
  'c:foods/bread': '面包类', 'c:foods/cabbage': '卷心菜类', 'c:foods/cooked_bacon': '熟培根类',
  'c:foods/cooked_beef': '熟牛肉类', 'c:foods/cooked_chicken': '熟鸡肉类', 'c:foods/cooked_cod': '熟鳕鱼类',
  'c:foods/cooked_fish': '熟鱼类', 'c:foods/cooked_mutton': '熟羊肉类', 'c:foods/cooked_pork': '熟猪肉类',
  'c:cooked_fishes': '熟鱼类', 'c:foods/cooked_fishes': '熟鱼类',
  'c:foods/cooked_rice': '米饭类', 'c:foods/dough': '面团类', 'c:foods/leafy_green': '绿叶菜类',
  'c:foods/onion': '洋葱类', 'c:foods/pasta': '面食类', 'c:foods/popcorn': '爆米花类',
  'c:foods/raw_bacon': '生培根类', 'c:foods/raw_beef': '生牛肉类', 'c:foods/raw_chicken': '生鸡肉类',
  'c:foods/raw_cod': '生鳕鱼类', 'c:foods/raw_dragon_meat': '生龙肉类', 'c:foods/raw_fish': '生鱼类',
  'c:foods/raw_meat': '生肉类', 'c:foods/raw_meats': '生肉类', 'c:foods/raw_mutton': '生羊肉类',
  'c:foods/raw_pork': '生猪肉类', 'c:foods/raw_rabbit': '生兔肉类', 'c:foods/raw_salmon': '生鲑鱼类',
  'c:foods/safe_raw_fish': '安全生鱼类', 'c:foods/shulker_meat': '潜影贝肉类', 'c:foods/tomato': '番茄类',
  'c:foods/tortilla': '玉米饼类', 'c:foods/vegetable': '蔬菜类', 'c:grain/rice': '稻米类',
  'c:ingots/iron': '铁锭类', 'c:liquid_dragon_egg': '龙蛋液类', 'c:milk': '奶类',
  'c:mushrooms': '蘑菇类', 'c:pasta': '面食类', 'c:raw_beef': '生牛肉类', 'c:raw_chicken': '生鸡肉类',
  'c:rods/wooden': '木棍类', 'c:sugar': '糖类', 'c:foods/sugar': '糖类',
  'c:raw_dragon_meat': '生龙肉类', 'c:raw_fishes': '生鱼类', 'c:raw_fishes/cod': '生鳕鱼类',
  'c:raw_fishes/salmon': '生鲑鱼类', 'c:raw_meats': '生肉类', 'c:raw_mutton': '生羊肉类',
  'c:raw_pork': '生猪肉类', 'c:roasted_dragon_meat': '烤龙肉类', 'c:roasted_shulker_meat': '烤潜影贝肉类',
  'c:salad_ingredients': '沙拉食材类', 'c:salad_ingredients/cabbage': '卷心菜类', 'c:seeds': '种子类',
  'c:seeds/corn': '玉米种子类', 'c:seeds/rice': '稻米种子类', 'c:shulker_meat': '潜影贝肉类',
  'c:tortilla': '玉米饼类', 'c:tools/knives': '刀具', 'c:vegetables': '蔬菜类',
  'c:vegetables/onion': '洋葱类', 'c:vegetables/potato': '马铃薯类', 'c:vegetables/tomato': '番茄类',
  'farmersdelight:cabbage_roll_ingredients': '卷心菜卷食材', 'farmersdelight:leafs': '叶菜类',
  'farmersdelight:straw_harvesters': '割草工具', 'farmersdelight:tools/knives': '农夫乐事刀具',
  'farmersdelight:wolf_prey': '狼的猎物',
  'kaleidoscopecookery:straw_hat': '草帽类',
  'minecraft:axes': '斧类', 'minecraft:eggs': '蛋类', 'minecraft:flowers': '花类', 'minecraft:small_flowers': '小花类',
  'minecraft:logs': '原木类',
  'minecraft:planks': '木板类', 'minecraft:wooden_fences': '木栅栏类',
  'minecraft:wooden_pressure_plates': '木压力板类', 'minecraft:wooden_slabs': '木台阶类', 'minecraft:wool': '羊毛类',
};
const oreDictNames = {
  '矿词: toolAxe': '斧类工具', '矿词: craftingToolAxe': '斧类工具',
  '矿词: listAllmuttonraw': '生羊肉类', '矿词: listAllmuttoncooked': '熟羊肉类',
};
const extraVanillaNames = {
  'minecraft:pale_oak_slab': '苍白橡木台阶',
  'minecraft:pale_oak_trapdoor': '苍白橡木活板门',
  'minecraft:enchanted_golden_apple': '附魔金苹果',
};
const toolAliases = {
  'farmersdelight:axe_strip': '斧（去皮）',
  'farmersdelight:axe_dig': '斧',
};
function mcmodTagLabel(name) {
  const raw = name.replace(/（标签）$/, '').replace(/^#/, '');
  if (oreDictNames[raw]) return oreDictNames[raw];
  const normalized = raw.replace(/^forge:/, 'c:').replace(/^kaleidoscope_cookery:/, 'kaleidoscopecookery:');
  if (mcmodTagNames[raw] || mcmodTagNames[normalized]) return mcmodTagNames[raw] || mcmodTagNames[normalized];
  return '同类物品';
}
function mcmodIngredientName(name) {
  const raw = collapse(name);
  if (/（标签）$/.test(raw) || raw.startsWith('矿词:') || raw.startsWith('#')) return mcmodTagLabel(raw);
  if (/^[a-z0-9_-]+:[a-z0-9_/.-]+$/.test(raw)) {
    const custom = canon.find((item) => item.id === raw);
    if (custom) return custom.name;
    return extraVanillaNames[raw] || vanillaName(raw) || '游戏材料';
  }
  return raw;
}
function localizeMixedText(text) {
  return String(text)
    .replace(/#?(?:forge|c):[a-z0-9_./-]+/gi, (match) => mcmodTagLabel(match.replace(/^#/, '') + '（标签）'))
    .replace(/#?minecraft:[a-z0-9_./-]+/gi, (match) => mcmodIngredientName(match.replace(/^#/, '')));
}
const cleanMcmod = (s) =>
  localizeMixedText(
    collapse(s)
      .replace(/(\d+(?:\.\d+)?)\s*mB\b/gi, '$1 毫桶')
      .replace(/(\d+(?:\.\d+)?)\s*s\b/gi, '$1 秒')
      .replace(/\bv(?=\d+(?:\.\d+)+)/gi, '')
      .replace(/\s*\bGUI\b\s*/g, '界面')
      .replace(/\s*\bMod\b\s*/gi, '模组')
      .replace(/（）/g, '')
      .replace(/\(\s*\)/g, '')
      .replace(/\s+([，。；：、])/g, '$1'),
  );

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(base, over) {
  if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = k in out ? merge(out[k], v) : v;
  return out;
}
function sub(value, vars) {
  if (typeof value === 'string') {
    const exact = value.match(/^\$\{([^}:]+)(?::-([^}]*))?\}$/);
    if (exact) {
      const [, key, fallback] = exact;
      if (vars[key] !== undefined && vars[key] !== null) return vars[key];
      if (fallback !== undefined) return fallback.replace(/^'|'$/g, '');
      return value;
    }
    return value.replace(/\$\{([^}:]+)(?::-([^}]*))?\}/g, (m, key, fallback) => {
      if (vars[key] !== undefined && vars[key] !== null) return String(vars[key]);
      return fallback !== undefined ? fallback.replace(/^'|'$/g, '') : m;
    });
  }
  if (Array.isArray(value)) return value.map((v) => sub(v, vars));
  if (isObj(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[sub(k, vars)] = sub(v, vars);
    return out;
  }
  return value;
}
function builtins(id) {
  const [ns, ...path] = id.split(':');
  return { __NAMESPACE__: ns, __ID__: path.join(':'), __PATH__: path.join('/') };
}

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
const files = walk(resources);
const zh = {};
const en = {};
for (const f of files) {
  if (f.endsWith('zh_cn.json')) {
    try { Object.assign(zh, JSON.parse(readFileSync(f, 'utf8'))); } catch {}
  }
  if (f.endsWith('en_us.json')) {
    try { Object.assign(en, JSON.parse(readFileSync(f, 'utf8'))); } catch {}
  }
  if (f.endsWith('zh_cn.yml')) {
    try {
      const o = parseDocument(readFileSync(f, 'utf8')).toJS();
      Object.assign(zh, o?.['lang#items']?.zh_cn || {});
    } catch {}
  }
  if (f.endsWith('en_us.yml')) {
    try {
      const o = parseDocument(readFileSync(f, 'utf8')).toJS();
      Object.assign(en, o?.['lang#items']?.en_us || {});
    } catch {}
  }
}

const docs = [];
const templates = new Map();
for (const file of files.filter((f) => f.endsWith('.yml'))) {
  let data;
  try { data = parseDocument(readFileSync(file, 'utf8')).toJS(); } catch { continue; }
  if (!isObj(data)) continue;
  const pack = relative(resources, file).split(/[\\/]/)[0];
  docs.push({ file, pack, rel: relative(resources, file), data });
  if (isObj(data.templates)) {
    for (const [key, value] of Object.entries(data.templates)) templates.set(key, value);
  }
}
function expandDef(id, def, extra = {}, depth = 0) {
  if (!isObj(def) || depth > 12) return def || {};
  const args = sub(def.arguments || {}, extra);
  const vars = { ...builtins(id), ...extra, ...(isObj(args) ? args : {}) };
  let base = {};
  if (typeof def.template === 'string' && templates.has(def.template)) {
    base = expandDef(id, sub(templates.get(def.template), vars), vars, depth + 1);
  }
  const own = sub({ ...def }, vars);
  delete own.template;
  delete own.arguments;
  return merge(base, own);
}
function allStrings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => allStrings(v, out));
  else if (isObj(value)) Object.values(value).forEach((v) => allStrings(v, out));
  return out;
}
function lookupLang(map, def, kind = /^(?:item|block)\./) {
  for (const text of allStrings(def)) {
    for (const match of text.matchAll(/<lang:([^>]+)>/g)) {
      if (kind.test(match[1]) && map[match[1]]) return { key: match[1], value: map[match[1]] };
    }
  }
  return undefined;
}

// Expand ordinary items and config_factory item blueprints.
const resourceItems = new Map();
function addItem(id, def, source, extra = {}) {
  if (!/^[a-z0-9_-]+:[a-z0-9_/-]+$/.test(id) || id.startsWith('show:')) return;
  const expanded = expandDef(id, def, extra);
  if (!resourceItems.has(id)) resourceItems.set(id, { id, source, def: expanded, sources: [source] });
  else {
    const entry = resourceItems.get(id);
    entry.sources.push(source);
    entry.def = merge(expanded, entry.def);
  }
}
for (const doc of docs) {
  if (isObj(doc.data.items)) {
    for (const [id, def] of Object.entries(doc.data.items)) {
      if (!id.includes('${')) addItem(id, def || {}, doc.rel);
    }
  }
  for (const [key, factory] of Object.entries(doc.data)) {
    if (!key.startsWith('config_factory#') || !isObj(factory?.blueprint?.items)) continue;
    for (const inst of factory.instances || []) {
      for (const [rawId, def] of Object.entries(factory.blueprint.items)) {
        const id = sub(rawId, inst);
        if (typeof id !== 'string' || id.includes('${')) continue;
        const extra = merge(sub(def.arguments || {}, inst), { ...inst });
        addItem(id, def, doc.rel, extra);
      }
    }
  }
}

// Normalise all recipe dialects into one data shape.
const ingredientPattern = /^[a-z0-9_-]+:[a-z0-9_/.-]+$/;
function ref(value) {
  if (isObj(value)) {
    return ref(value.item ?? value.id ?? value.tag ?? value.require ?? '');
  }
  const raw = collapse(value);
  if (!raw) return undefined;
  if (raw.startsWith('#')) return { tag: raw.slice(1).replace(/^#/, ''), raw };
  const withoutCount = raw.replace(/\s+\d+$/, '');
  if (ingredientPattern.test(withoutCount)) return { id: withoutCount };
  return { raw };
}
function parseResult(value) {
  if (typeof value === 'string') {
    const raw = value.trim();
    const parts = raw.split(/\s+/);
    if (ingredientPattern.test(parts[0])) return { id: parts[0], count: Number(parts[1]) || 1 };
    const r = ref(raw);
    return r?.id ? { id: r.id, count: 1 } : undefined;
  }
  if (isObj(value)) {
    const id = value.id ?? value.item ?? value.result;
    if (typeof id !== 'string') return undefined;
    return { id, count: Number(value.count ?? 1) || 1 };
  }
  return undefined;
}
function parseIngredient(value, count = 1) {
  if (typeof value === 'string' && value.includes('|')) {
    return parseIngredient(value.split('|').map((x) => x.trim()).filter(Boolean), count);
  }
  if (Array.isArray(value)) {
    const options = value.map((v) => parseIngredient(v, count)).filter(Boolean);
    return options.length ? { options, count: options[0].count || count } : undefined;
  }
  if (isObj(value) && (value.item || value.id || value.tag)) {
    return { ...ref(value), count: Number(value.count ?? count) || count };
  }
  if (typeof value === 'string') {
    const trailing = value.trim().match(/^(.+?)\s+(\d+)$/);
    if (trailing) {
      const r = ref(trailing[1]);
      return r ? { ...r, count: Number(trailing[2]) || count } : undefined;
    }
  }
  const r = ref(value);
  return r ? { ...r, count } : undefined;
}
function parseIngredientList(value) {
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map((v) => parseIngredient(v)).filter(Boolean);
}
function resultList(value, defaultCount = 1) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.flatMap((v) => resultList(v, defaultCount));
  }
  const r = parseResult(value);
  if (!r) return [];
  if (defaultCount !== 1 && r.count === 1) r.count = defaultCount;
  return [r];
}

const recipeMap = new Map();
// These by-products come from broad dynamic interactions. Listing only the
// variants present in an external table makes the recipe look incomplete,
// so the item page explains how to obtain them instead of showing recipe cards.
const recipeOmissions = new Set([
  'farmersdelight:tree_bark',
  'farmersdelight:straw',
]);
const cookLabels = {
  millstone: ['millstone', '石磨研磨'],
  shawarma: ['shawarma', '旋风烤肉塔'],
  steamer: ['steamer', '蒸笼蒸制'],
};
const tempLabels = { chilly: '寒冷', cold: '冷', normal: '常温', warm: '温暖', hot: '热', frigid: '严寒' };
const standardMethods = {
  shaped: ['crafting_shaped', '工作台合成'],
  shapeless: ['crafting_shapeless', '无序合成'],
  smelting: ['smelting', '熔炉烧制'],
  blasting: ['blasting', '高炉烧炼'],
  smoking: ['smoking', '烟熏炉熏制'],
  campfire_cooking: ['campfire', '营火烹饪'],
  stonecutting: ['stonecutting', '切石机制作'],
  smithing_transform: ['smithing', '锻造台升级'],
};

function addRecipe(recipe) {
  if (!recipe?.id || !recipe.outputs?.length || !recipe.ingredients?.length) return;
  const key = `${recipe.id}|${recipe.outputId || recipe.outputs[0].id}`;
  if (!recipeMap.has(key)) recipeMap.set(key, recipe);
}

function addStandard(id, def, fallbackBucket = '') {
  const type = def.type || ({ smelting: 'smelting' }[fallbackBucket] ?? '');
  if (type === 'shaped') {
    const pattern = Array.isArray(def.pattern) ? def.pattern.map(String) : [];
    const map = def.ingredients || {};
    const counts = {};
    for (const row of pattern) for (const key of row) if (key !== ' ') counts[key] = (counts[key] || 0) + 1;
    const patternIngredients = {};
    const ingredients = [];
    for (const [key, value] of Object.entries(map)) {
      const ing = parseIngredient(value, counts[key] || 1);
      if (!ing) continue;
      patternIngredients[key] = ing;
      ingredients.push({ ...ing, patternKey: key });
    }
    for (const r of resultList(def.result)) addRecipe({
      id, methodId: standardMethods[type][0], method: standardMethods[type][1], outputId: r.id, outputs: [r],
      ingredients, pattern, patternIngredients, category: def.category || 'misc',
    });
    return;
  }
  if (type === 'shapeless') {
    const ingredients = parseIngredientList(def.ingredients);
    for (const r of resultList(def.result)) addRecipe({
      id, methodId: standardMethods[type][0], method: standardMethods[type][1], outputId: r.id, outputs: [r],
      ingredients, category: def.category || 'misc',
    });
    return;
  }
  if (['smelting', 'blasting', 'smoking', 'campfire_cooking'].includes(type)) {
    const ingredients = parseIngredientList(def.ingredient);
    for (const r of resultList(def.result)) addRecipe({
      id, methodId: standardMethods[type][0], method: standardMethods[type][1], outputId: r.id, outputs: [r], ingredients,
      time: Number(def.time) || undefined, experience: Number(def.experience) || undefined,
    });
    return;
  }
  if (type === 'stonecutting') {
    const ingredients = parseIngredientList(def.ingredient);
    for (const r of resultList(def.result)) addRecipe({
      id, methodId: standardMethods[type][0], method: standardMethods[type][1], outputId: r.id, outputs: [r], ingredients,
    });
    return;
  }
  if (type === 'smithing_transform' || type === 'smithing_trim') {
    const ingredients = [
      parseIngredient(def.template ?? def['template-type']),
      parseIngredient(def.base),
      parseIngredient(def.addition),
    ].filter(Boolean);
    for (const r of resultList(def.result)) addRecipe({
      id, methodId: standardMethods.smithing_transform[0], method: standardMethods.smithing_transform[1],
      outputId: r.id, outputs: [r], ingredients,
    });
  }
}

function addCookingPot(id, def) {
  const ingredients = parseIngredientList(def.ingredients);
  const container = parseIngredient(def.container);
  for (const r of resultList(def.result, Number(def['result-count']) || 1)) addRecipe({
    id, methodId: 'cooking_pot', method: '厨锅烹煮', outputId: r.id, outputs: [r], ingredients,
    container: container || undefined, time: Number(def['cook-time']) || undefined,
    experience: Number(def.experience) || undefined,
  });
}
function addCutting(id, def) {
  const ingredients = parseIngredientList(def.input);
  const tool = parseIngredient(def.tool);
  for (const r of resultList(def.results ?? def.result)) addRecipe({
    id, methodId: 'cutting_board', method: '砧板切配', outputId: r.id, outputs: [r], ingredients,
    tool: tool || undefined,
  });
}
function addKeg(id, def) {
  const fluid = parseIngredient(def.fluid);
  if (fluid) fluid.role = 'fluid';
  const ingredients = [fluid, ...parseIngredientList(def.ingredients)].filter(Boolean);
  for (const r of resultList(def.result, Number(def['result-count']) || 1)) addRecipe({
    id, methodId: 'keg', method: '酒桶发酵', outputId: r.id, outputs: [r], ingredients,
    time: Number(def['ferment-time']) || undefined, experience: Number(def.experience) || undefined,
    temperature: def.temperature || 'normal',
  });
}
function addGrilling(id, def) {
  const ingredients = parseIngredientList(def.input);
  for (const r of resultList(def.result)) addRecipe({
    id, methodId: 'grill', method: '烤架烤制', outputId: r.id, outputs: [r], ingredients,
    time: Number(def['grill-time']) || undefined,
  });
}
function addSkewering(id, def) {
  const ingredients = parseIngredientList(def.ingredients);
  for (const r of resultList(def.output ?? def.result)) addRecipe({
    id, methodId: 'skewering', method: '食材盆穿串', outputId: r.id, outputs: [r], ingredients,
  });
}
function addAccurate(id, def) {
  const cook = def.cook || 'millstone';
  const [methodId, method] = cookLabels[cook] || ['accurate', '精准烹饪'];
  const ingredients = parseIngredientList(def.require);
  for (const r of resultList(def.result, Number(def.result_count) || 1)) addRecipe({
    id, methodId, method, outputId: r.id, outputs: [r], ingredients,
  });
}
function addPotFlex(id, def) {
  const ingredients = Object.entries(def.perfect || {}).map(([item, count]) => parseIngredient(item, Number(count) || 1)).filter(Boolean);
  const carrier = parseIngredient(def.carrier);
  if (carrier && carrier.id !== 'minecraft:air' && carrier.raw !== 'minecraft:air') ingredients.push({ ...carrier, role: 'carrier' });
  for (const r of resultList(def.result)) addRecipe({
    id, methodId: 'wok', method: '炒锅翻炒', outputId: r.id, outputs: [r], ingredients,
  });
}
function addStockFlex(id, def) {
  const ingredients = parseIngredientList(def.liquid).map((entry) => ({ ...entry, role: 'liquid' }));
  for (const [item, count] of Object.entries(def.perfect || {})) {
    const ing = parseIngredient(item, Number(count) || 1);
    if (ing) ingredients.push(ing);
  }
  const carrier = parseIngredient(def.carrier);
  if (carrier && carrier.id !== 'minecraft:air' && carrier.raw !== 'minecraft:air') ingredients.push({ ...carrier, role: 'carrier' });
  for (const r of resultList(def.result)) addRecipe({
    id, methodId: 'stockpot', method: '汤锅炖煮', outputId: r.id, outputs: [r], ingredients,
  });
}
function addTeapot(id, def) {
  const liquid = parseIngredient(def.fluid || 'minecraft:water');
  if (liquid) liquid.role = 'liquid';
  const ingredients = [parseIngredient(def.require), liquid].filter(Boolean);
  for (const r of resultList(def.result)) addRecipe({
    id, methodId: 'teapot', method: '茶壶冲泡', outputId: r.id, outputs: [r], ingredients,
    time: Number(def.time) || undefined,
  });
}

function parseBucket(bucket, entries) {
  for (const [id, def] of Object.entries(entries || {})) {
    if (!isObj(def)) continue;
    if (bucket === 'recipes') addStandard(id, def, def.type);
    else if (bucket === 'accurate_foods') addAccurate(id, def);
    else if (bucket === 'pot_flex_foods') addPotFlex(id, def);
    else if (bucket === 'stock_flex_foods') addStockFlex(id, def);
    else if (bucket === 'teapot_result') addTeapot(id, def);
    else if (bucket === 'chopping_board_raws') addChoppingBoardKaleido(id, def);
  }
}
function addChoppingBoardKaleido(id, def) {
  const ingredients = parseIngredientList(def.require);
  const results = Array.isArray(def.result)
    ? def.result.map((v) => parseResult(v)).filter(Boolean)
    : resultList(def.result);
  for (const r of results) addRecipe({
    id, methodId: 'kaleido_board', method: '菜板切配', outputId: r.id, outputs: [r], ingredients,
  });
}

// Ordinary roots and special Farmer's Delight roots.
for (const doc of docs) {
  for (const [bucket, entries] of Object.entries(doc.data)) {
    if (!isObj(entries) || bucket === 'templates' || bucket.startsWith('config_factory#')) continue;
    if (bucket === 'cooking_recipes') for (const [id, def] of Object.entries(entries)) addCookingPot(id, def);
    else if (bucket === 'cutting_recipes') for (const [id, def] of Object.entries(entries)) addCutting(id, def);
    else if (bucket === 'keg_recipes') for (const [id, def] of Object.entries(entries)) addKeg(id, def);
    else if (bucket === 'grilling_recipes') for (const [id, def] of Object.entries(entries)) addGrilling(id, def);
    else if (bucket === 'skewering_recipes') for (const [id, def] of Object.entries(entries)) addSkewering(id, def);
    else if (['recipes', 'accurate_foods', 'pot_flex_foods', 'stock_flex_foods', 'teapot_result', 'chopping_board_raws'].includes(bucket)) {
      for (const [id, rawDef] of Object.entries(entries)) {
        if (!isObj(rawDef)) continue;
        const def = rawDef.template ? expandDef(id, rawDef) : rawDef;
        parseBucket(bucket, { [id]: def });
      }
    }
  }

  // config_factory# recipe blueprints.
  for (const [factoryKey, factory] of Object.entries(doc.data)) {
    if (!factoryKey.startsWith('config_factory#') || !isObj(factory?.blueprint) || !factory.instances) continue;
    for (const bucket of Object.keys(factory.blueprint)) {
      if (!['recipes', 'accurate_foods', 'pot_flex_foods', 'stock_flex_foods', 'teapot_result', 'chopping_board_raws'].includes(bucket)) continue;
      const entries = factory.blueprint[bucket];
      if (!isObj(entries)) continue;
      for (const inst of factory.instances) {
        for (const [rawId, rawDef] of Object.entries(entries)) {
          if (!isObj(rawDef)) continue;
          const id = sub(rawId, inst);
          if (typeof id !== 'string' || id.includes('${')) continue;
          const def = rawDef.template ? expandDef(id, rawDef, inst) : sub(rawDef, inst);
          if (bucket === 'recipes') addStandard(id, def);
          else if (bucket === 'accurate_foods') addAccurate(id, def);
          else if (bucket === 'pot_flex_foods') addPotFlex(id, def);
          else if (bucket === 'stock_flex_foods') addStockFlex(id, def);
          else if (bucket === 'teapot_result') addTeapot(id, def);
          else if (bucket === 'chopping_board_raws') addChoppingBoardKaleido(id, def);
        }
      }
    }
  }

  // Non-crafting recipe screens that still consume/produce real items.
  if (isObj(doc.data.special_recipes)) {
    for (const [id, def] of Object.entries(doc.data.special_recipes)) {
      if (!isObj(def) || !Array.isArray(def.outputs) || !def.outputs.length) continue;
      const ingredients = (def.inputs || []).map((x) => parseIngredient(x?.item ?? x)).filter(Boolean);
      const methodId = id.includes('crab_trap') ? 'crab_trap' : id.includes('aging') ? 'aging' : 'special';
      const method = methodId === 'crab_trap' ? '捕蟹笼收获' : methodId === 'aging' ? '奶酪二次熟成' : '特殊加工';
      for (const output of def.outputs) {
        const r = parseResult(output?.item ?? output);
        if (!r) continue;
        addRecipe({ id: `special:${id}:${r.id}`, methodId, method, outputId: r.id, outputs: [r], ingredients, conditions: def.conditions || {} });
      }
    }
  }
}

// Index MC Encyclopedia records by Chinese and English names.
const mcmodByNs = {};
for (const [ns, mod] of Object.entries(mcmodLists)) {
  const rows = mod.items.filter((x) => x.category !== '已移除').map((x) => ({ ...x, details: mcmodDetails[x.id] || {} }));
  const zhMap = new Map(), enMap = new Map();
  for (const row of rows) {
    if (row.name) {
      const k = norm(row.name);
      if (!zhMap.has(k)) zhMap.set(k, []);
      zhMap.get(k).push(row);
    }
    if (row.en) {
      const k = norm(row.en);
      if (!enMap.has(k)) enMap.set(k, []);
      enMap.get(k).push(row);
    }
  }
  mcmodByNs[ns] = { rows, zhMap, enMap };
}
const manualMcmod = {
  'barbequesdelight:grilled_cod_skewer': 'Cod',
  'barbequesdelight:grilled_salmon_skewer': 'Salmon',
  'barbequesdelight:grilled_chicken_skewer': 'Chicken',
  'barbequesdelight:grilled_lamb_skewer': 'Lamb',
  'barbequesdelight:grilled_rabbit_skewer': 'Rabbit',
};
const bbqCookedEn = {
  'barbequesdelight:grilled_cod_skewer': 'Cooked Cod Skewer',
  'barbequesdelight:grilled_salmon_skewer': 'Cooked Salmon Skewer',
  'barbequesdelight:grilled_chicken_skewer': 'Cooked Chicken Skewer',
  'barbequesdelight:grilled_lamb_skewer': 'Cooked Lamb Skewer',
  'barbequesdelight:grilled_rabbit_skewer': 'Cooked Rabbit Skewer',
  'barbequesdelight:burnt_skewer': 'Burnt Food',
};
function findMcmod(id, name, english) {
  const ns = id.split(':')[0];
  const index = mcmodByNs[ns];
  if (!index) return undefined;
  const targetEn = bbqCookedEn[id] || english;
  const zhHits = index.zhMap.get(norm(name)) || [];
  if (zhHits.length) return zhHits[0];
  if (targetEn) {
    const enHits = index.enMap.get(norm(targetEn)) || [];
    if (enHits.length) return enHits[0];
  }
  return undefined;
}

const records = [];
for (const entry of resourceItems.values()) {
  const zName = lookupLang(zh, entry.def);
  const eName = lookupLang(en, entry.def);
  if (!zName) continue;
  const ns = entry.id.split(':')[0];
  if (!packMeta[ns]) continue;
  records.push({
    ...entry, pack: ns, name: zName.value, english: eName?.value || '',
    mcmod: findMcmod(entry.id, zName.value, eName?.value || ''),
  });
}

const excludedSources = [/[\\/]food_block\.yml$/, /[\\/]wild_display_items\.yml$/, /[\\/]handheld_skewers\.yml$/, /[\\/]generated_chopping_board\.yml$/];
const blockDishes = new Set([
  'endsdelight:dragon_meat_stew_block', 'endsdelight:steamed_dragon_egg_block', 'endsdelight:grilled_shulker_block',
  'endsdelight:dragon_leg_with_sauce_block', 'endsdelight:chorus_fruit_pie',
]);
const excludedIds = new Set([
  'farmersdelight:cooking_pot_handle', 'barbequesdelight:tray_support', 'brewinandchewin:coaster_tray',
  'crabbersdelight:crab_trap_chain', 'crabbersdelight:crab_trap_rope', 'crabbersdelight:palm_fence_post',
  'crabbersdelight:palm_fence_side', 'crabbersdelight:palm_button_pressed', 'crabbersdelight:palm_button_not_pressed',
  'kaleidoscopecookery:recipe_item_no_recipe', 'kaleidoscopecookery:recipe_item_has_recipe',
  'kaleidoscopecookery:kitchen_shovel_has_oil', 'brewinandchewin:flat',
]);
const internalId = /(?:_display|_disp(?:_\d+)?|_stage\d+|_leftover|_slice\d+|_elements|_pressed|_not_pressed|_eating|_surrounded)$|_no_(?:north|south|east|west)(?:_|$)/;
const primarySource = /(?:^|[\\/])(?:items|drinks|cheese|dishes)\.yml$|[\\/]item[\\/]|[\\/]dish[\\/]|[\\/]furniture[\\/]|[\\/]appliance[\\/]|[\\/]utility_furniture\.yml$/;

const outputs = new Set([...recipeMap.values()].map((r) => r.lines?.map((l) => l.id)).flat().filter(Boolean));
for (const r of recipeMap.values()) for (const o of r.outputs) outputs.add(o.id);
const candidates = records.filter((it) => {
  if (excludedIds.has(it.id) || internalId.test(it.id)) return false;
  if (excludedSources.some((re) => re.test(it.source)) && !blockDishes.has(it.id)) return false;
  if (it.id.startsWith('farmersdelight:apple_pie_slice') && /slice\d/.test(it.id)) return false;
  return true;
});

function canonicalScore(it) {
  let score = 0;
  if (outputs.has(it.id)) score += 80;
  if (it.mcmod) score += 50;
  if (primarySource.test(it.source)) score += 20;
  if (/[\\/]blocks\.yml$/.test(it.source)) score += 10;
  if (/[\\/]palm_tree\.yml$/.test(it.source)) score += 12;
  score -= Math.min(it.id.split(':')[1].length, 30) * 0.1;
  return score;
}
const grouped = new Map();
for (const it of candidates) {
  const key = `${it.pack}|${norm(it.name)}`;
  const current = grouped.get(key);
  if (!current || canonicalScore(it) > canonicalScore(current)) grouped.set(key, it);
}
const canon = [...grouped.values()];

// Keep the MC Encyclopedia link on the chosen canonical id.
for (const it of canon) {
  it.mcmod ||= findMcmod(it.id, it.name, it.english);
  it.aliases = [...new Set([
    it.english, it.mcmod?.name, it.mcmod?.en,
  ].filter((x) => x && norm(x) !== norm(it.name)))].filter(Boolean);
}
const byId = new Map(canon.map((x) => [x.id, x]));
const bySlug = new Map();
const slugOf = (id) => id.replace(/[:/]/g, '-').replace(/_/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-');
for (const it of canon) {
  let slug = slugOf(it.id);
  if (bySlug.has(slug)) slug += '-' + (bySlug.get(slug) + 1);
  else bySlug.set(slug, 1);
  it.slug = slug;
  bySlug.set(it.id, slug);
}

const deepFindNumber = (value, keys, inPath = false) => {
  if (!value || typeof value !== 'object') return undefined;
  for (const [k, v] of Object.entries(value)) {
    const hit = inPath || keys.includes(k);
    if (hit && typeof v === 'number') return v;
    if (hit && typeof v === 'string' && Number.isFinite(Number(v))) return Number(v);
    const found = deepFindNumber(v, keys, hit);
    if (found !== undefined) return found;
  }
  return undefined;
};
function numericFood(def) {
  let nutrition, saturation;
  const visit = (v) => {
    if (!isObj(v) || nutrition !== undefined) return;
    if (v.food || v['minecraft:food']) {
      const food = v.food || v['minecraft:food'];
      if (typeof food.nutrition === 'number' || typeof food.nutrition === 'string') nutrition = Number(food.nutrition);
      if (typeof food.saturation === 'number' || typeof food.saturation === 'string') saturation = Number(food.saturation);
    }
    for (const child of Object.values(v)) if (isObj(child) || Array.isArray(child)) visit(child);
  };
  visit(def);
  if (nutrition === undefined) nutrition = deepFindNumber(def.data || {}, ['nutrition']);
  if (saturation === undefined) saturation = deepFindNumber(def.data || {}, ['saturation']);
  return { nutrition, saturation };
}
function effectsOf(def) {
  const effects = [];
  const visit = (v, chance) => {
    if (Array.isArray(v)) return v.forEach((x) => visit(x, chance));
    if (!isObj(v)) return;
    const localChance = v.value !== undefined && v.type === 'random' ? Number(v.value) : chance;
    if (v.type === 'potion_effect' && v['potion-effect']) {
      const effectName = vanillaTranslations[`effect.minecraft.${String(v['potion-effect']).replace(/^minecraft:/, '')}`] || String(v['potion-effect']).replace(/^minecraft:/, '');
      const seconds = Number(v.duration) / 20 || undefined;
      const level = Number(v.amplifier) + 1 || 1;
      effects.push({ name: effectName, seconds, level, chance: localChance });
    }
    for (const child of Object.values(v)) visit(child, localChance);
  };
  visit(def.events || [], undefined);
  return effects;
}
function stackOf(def) {
  return (
    deepFindNumber(def.data?.components || {}, ['max_stack_size', 'max-stack-size']) ??
    deepFindNumber(def.data || {}, ['max_stack_size', 'max-stack-size']) ??
    64
  );
}

// --- Icon lookup -----------------------------------------------------------
const textureCache = new Map();
function resourcePath(value) {
  if (typeof value !== 'string') return undefined;
  const raw = value.replace(/^minecraft:/, 'minecraft:');
  if (!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(raw)) return undefined;
  const [ns, path] = raw.split(':');
  return { ns, path };
}
function textureFromLocation(loc, pack) {
  if (!loc) return undefined;
  const p = loc.path.replace(/\.png$/i, '');
  const packDir = loc.ns === 'minecraft' ? pack : loc.ns;
  for (const ns of [...new Set([loc.ns, 'minecraft'])]) {
    for (const base of [...new Set([p, `item/${p}`, `block/${p}`])]) {
      const file = join(resources, packDir, 'resourcepack', 'assets', ns, 'textures', base + '.png');
      if (existsSync(file)) return file;
    }
  }
  return undefined;
}
function modelTextures(loc, pack) {
  if (!loc) return [];
  const p = loc.path.replace(/\.json$/i, '');
  const packDir = loc.ns === 'minecraft' ? pack : loc.ns;
  const file = join(resources, packDir, 'resourcepack', 'assets', loc.ns, 'models', p + '.json');
  if (!existsSync(file)) return [];
  try {
    const model = JSON.parse(readFileSync(file, 'utf8'));
    const values = Object.entries(model.textures || {}).sort(([a], [b]) => (a === 'layer0' ? -1 : b === 'layer0' ? 1 : 0));
    return values.map(([, v]) => resourcePath(v)).filter(Boolean);
  } catch {}
  return [];
}
function iconForItem(it) {
  const cacheKey = it.id;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey);
  const def = it.def || {};
  const locations = [];
  const push = (v) => {
    const loc = resourcePath(v);
    if (loc) locations.push(loc);
  };
  if (typeof def.texture === 'string') push(def.texture);
  const collectTextureStrings = (v) => {
    if (Array.isArray(v)) return v.forEach(collectTextureStrings);
    if (!isObj(v)) return;
    for (const [k, x] of Object.entries(v)) {
      if ((k === 'layer0' || k === 'texture') && typeof x === 'string') push(x);
      else collectTextureStrings(x);
    }
  };
  collectTextureStrings(def.model);
  const modelCandidates = [];
  const collectModels = (v) => {
    if (Array.isArray(v)) return v.forEach(collectModels);
    if (!isObj(v)) return;
    if (typeof v.path === 'string' && (v.type === 'minecraft:model' || v.generation || Object.keys(v).length === 1)) modelCandidates.push(v.path);
    for (const child of Object.values(v)) collectModels(child);
  };
  collectModels(def.model);
  if (typeof def.model === 'string') modelCandidates.push(def.model);
  if (typeof def.legacy_model?.path === 'string') modelCandidates.push(def.legacy_model.path);
  for (const model of modelCandidates) {
    const loc = resourcePath(model);
    if (loc) locations.push(loc);
  }
  for (const model of modelCandidates) locations.push(...modelTextures(resourcePath(model), it.pack));
  for (const loc of locations) {
    const found = textureFromLocation(loc, it.pack);
    if (found) { textureCache.set(cacheKey, found); return found; }
  }
  const ns = it.id.split(':')[0];
  const path = it.id.split(':')[1];
  const fallbacks = [
    join(resources, ns, 'resourcepack/assets', ns, 'textures/item', path + '.png'),
    join(resources, ns, 'resourcepack/assets', ns, 'textures/block', path + '.png'),
    join(resources, ns, 'resourcepack/assets/minecraft/textures/item/custom/cook/food', path + '.png'),
    join(resources, ns, 'resourcepack/assets/minecraft/textures/block/custom/cook/block/food/item', path + '.png'),
  ];
  const found = fallbacks.find(existsSync);
  textureCache.set(cacheKey, found);
  return found;
}

// --- Ingredient naming and icons ------------------------------------------
const customIconPath = (it) => `/media/cooking/items/${it.slug}.png`;
const vanillaSlug = (id) => id.replace(/[:/]/g, '-').replace(/_/g, '-');
const vanillaIconPath = (id) => `/media/cooking/vanilla/${vanillaSlug(id)}.png`;
const tagNames = {
  'farmersdelight:tools/knives': '农夫乐事刀具',
  'c:drinks/milk': '奶类饮品',
  'c:foods/raw_beef': '生牛肉类',
  'c:foods/cabbage': '卷心菜类',
  'c:crops/corn': '玉米类',
  'c:crops/rice': '稻米类',
  'c:crops/tomato': '番茄类',
  'c:crops/onion': '洋葱类',
  'c:crops/cabbage': '卷心菜类',
  'c:crops/potato': '马铃薯类',
  'c:crops/carrot': '胡萝卜类',
  'c:crops/beetroot': '甜菜根类',
  'c:eggs': '蛋类',
  'minecraft:eggs': '蛋类',
  'c:seeds/corn': '玉米种子类',
  'c:crops': '作物类',
  'minecraft:logs': '原木类',
  'minecraft:planks': '木板类',
  'minecraft:wooden_slabs': '木台阶类',
  'minecraft:wool': '羊毛类',
  'farmersdelight:leafs': '叶菜类',
  'c:foods/vegetable': '蔬菜类',
  'c:foods/leafy_green': '绿叶菜类',
  'c:foods/shulker_meat': '潜影贝肉类',
  'c:foods/raw_fish': '生鱼类',
  'c:foods/safe_raw_fish': '安全生鱼类',
  'c:foods/cooked_fish': '熟鱼类',
  'c:foods/raw_dragon_meat': '生龙肉类',
  'c:foods/raw_meat': '生肉类',
  'c:foods/raw_chicken': '生鸡肉类',
  'c:foods/raw_pork': '生猪肉类',
  'c:foods/raw_mutton': '生羊肉类',
  'c:foods/raw_rabbit': '生兔肉类',
  'c:foods/raw_cod': '生鳕鱼类',
  'c:foods/raw_salmon': '生鲑鱼类',
  'c:foods/raw_bacon': '生培根类',
  'c:foods/cooked_beef': '熟牛肉类',
  'c:foods/cooked_pork': '熟猪肉类',
  'c:foods/cooked_mutton': '熟羊肉类',
  'c:foods/cooked_chicken': '熟鸡肉类',
  'c:foods/cooked_bacon': '熟培根类',
  'c:foods/cooked_cod': '熟鳕鱼类',
  'c:foods/bread': '面包类',
  'c:foods/pasta': '面食类',
  'c:foods/popcorn': '爆米花类',
  'c:foods/dough': '面团类',
  'c:foods/tomato': '番茄类',
  'c:foods/onion': '洋葱类',
  'c:foods/cabbage': '卷心菜类',
  'c:foods/tortilla': '玉米饼类',
  'c:tortilla': '玉米饼类',
  'brewinandchewin:foods/cheese_wedge': '奶酪块类',
  'crabbersdelight:raw_seafood': '生海鲜类',
  'crabbersdelight:cooked_seafood': '熟海鲜类',
  'crabbersdelight:palm_logs': '棕榈原木类',
  'barbequesdelight:skewer_vegetables': '可穿串蔬菜类',
  'barbequesdelight:skewer_fruits': '可穿串水果类',
};
function vanillaName(id) {
  if (extraVanillaNames[id]) return extraVanillaNames[id];
  const [ns, path] = id.split(':');
  if (ns !== 'minecraft') return undefined;
  const raw = path.replace(/\/.*$/, '');
  return (
    vanillaTranslations[`item.minecraft.${raw}`] ||
    vanillaTranslations[`block.minecraft.${raw}`] ||
    vanillaTranslations[`item.minecraft.${raw.replace(/s$/, '')}`]
  );
}
function refInfo(r) {
  if (!r) return undefined;
  if (r.options) {
    const options = r.options.map(refInfo).filter(Boolean);
    return { count: r.count || 1, name: options.map((x) => x.name).join(' / '), options, icon: options.find((x) => x.icon)?.icon };
  }
  if (r.tag) {
    const raw = r.raw || `#${r.tag}`;
    return { count: r.count || 1, name: tagNames[r.tag] || mcmodTagLabel(r.tag), raw, tag: r.tag };
  }
  if (!r.id) return r.raw ? { count: r.count || 1, name: r.raw } : undefined;
  const custom = byId.get(r.id);
  const anyNamed = records.find((x) => x.id === r.id);
  const specialName = {
    'minecraft:water': '水', 'minecraft:lava': '熔岩', 'minecraft:milk': '奶',
    'brewinandchewin:milk': '牛奶', 'brewinandchewin:honey': '蜂蜜',
  }[r.id];
  const name = custom?.name || anyNamed?.name || specialName || toolAliases[r.id] || vanillaName(r.id) || '专用材料';
  const icon = custom ? customIconPath(custom) : r.id.startsWith('minecraft:') ? vanillaIconPath(r.id) : anyNamed && iconForItem(anyNamed) ? vanillaIconPath(r.id) : undefined;
  return { id: r.id, count: r.count || 1, name, icon, customSlug: custom?.slug };
}

function methodSteps(r, item, ingredients) {
  const output = `${item.name}${r.outputCount > 1 ? ` ×${r.outputCount}` : ''}`;
  const seconds = r.timeSeconds ? `${r.timeSeconds} 秒` : r.time ? `${Math.round((r.time / 20) * 10) / 10} 秒` : '';
  const inputNames = ingredients.map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`).join('、');
  const steps = [];
  switch (r.methodId) {
    case 'crafting_shaped':
      steps.push('在工作台的 3×3 合成格中，按图示标记与数量摆好材料。', `核对配方无误后取出 ${output}。`); break;
    case 'crafting_shapeless':
      steps.push('打开工作台或物品栏合成格，将所列材料放入任意格位。', '无序合成不要求摆放形状，核对数量后取出成品。'); break;
    case 'smelting': steps.push('把原料放入熔炉上方输入格，并在下方放入燃料。', `烧制 ${seconds || '约 10 秒'} 后，从输出格取出 ${output}。`); break;
    case 'blasting': steps.push('把原料放入高炉，并在下方放入燃料。', `烧炼 ${seconds} 后取出 ${output}。`); break;
    case 'smoking': steps.push('把原料放入烟熏炉，并在下方放入燃料。', `熏制 ${seconds} 后取出 ${output}。`); break;
    case 'campfire': steps.push('把原料放在点燃的营火上。', `等待 ${seconds || '约 30 秒'} 烤熟后取下 ${output}。`); break;
    case 'stonecutting': steps.push('打开切石机，选择对应配方。', `放入材料并取出 ${output}。`); break;
    case 'smithing': steps.push('在锻造台放入锻造模板、底座与升级材料。', `确认结果后取出 ${output}。`); break;
    case 'cooking_pot': {
      steps.push('在厨锅下方放置热源并点燃。', `将 ${ingredients.filter((x) => x.role !== 'container').map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`).join('、')} 放入食材格。`);
      if (r.container) steps.push(`在容器格放入 ${r.container.name}。`);
      steps.push(`等待 ${seconds || '约 10 秒'}，出现成品后盛出 ${output}。`); break;
    }
    case 'cutting_board': {
      const input = ingredients[0];
      steps.push(`将 ${input ? `${input.name}${input.count > 1 ? ` ×${input.count}` : ''}` : '原料'} 放在砧板上。`, `手持${r.tool?.name || '刀具'}右键切配，取得 ${output}。`); break;
    }
    case 'keg': {
      const fluid = ingredients.find((x) => x.role === 'fluid');
      const solids = ingredients.filter((x) => x.role !== 'fluid');
      if (fluid) steps.push(`向酒桶倒入 ${fluid.name}${fluid.count > 1 ? ` ×${fluid.count}` : ''}。`);
      if (solids.length) steps.push(`放入 ${solids.map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`).join('、')}。`);
      steps.push(`将发酵温度保持在${r.temperature || '常温'}，发酵 ${seconds || '一段时间'}后取出 ${output}。`); break;
    }
    case 'grill': steps.push(`把 ${ingredients[0]?.name || '原料'} 放到烤架上。`, `烤制 ${seconds}；按玩法需要翻面或撒调料，完成后取下 ${output}。`); break;
    case 'skewering': steps.push('把食材放入食材盆。', '主手准备木棍，将盆内食材穿成串。', `取得 ${output}。`); break;
    case 'wok': steps.push(`向炒锅放入 ${ingredients.filter((x) => x.role !== 'carrier').map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`).join('、')}。`, `按配比翻炒至成菜${ingredients.some((x) => x.role === 'carrier') ? `，用 ${ingredients.find((x) => x.role === 'carrier')?.name} 盛出` : ''}。`); break;
    case 'stockpot': {
      const liquid = ingredients.find((x) => x.role === 'liquid' || x.id === 'minecraft:water' || /^(?:水|熔岩|.*桶)$/.test(x.name));
      const carrier = ingredients.find((x) => x.role === 'carrier');
      const solids = ingredients.filter((x) => x !== liquid && x.role !== 'carrier');
      if (liquid) steps.push(`向汤锅加入 ${liquid.name}${liquid.count > 1 ? ` ×${liquid.count}` : ''}。`);
      if (solids.length) steps.push(`放入 ${solids.map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`).join('、')}。`);
      steps.push(`炖煮完成后${carrier ? `用 ${carrier.name} 盛出` : '取出'} ${output}。`); break;
    }
    case 'steamer': steps.push(`向蒸笼加入 ${ingredients[0]?.name || '原料'}，并准备热源。`, `蒸制完成后取出 ${output}。`); break;
    case 'millstone': steps.push(`把 ${ingredients[0]?.name || '原料'} 放入石磨。`, `转动石磨研磨，取得 ${output}。`); break;
    case 'shawarma': steps.push(`把 ${ingredients[0]?.name || '原料'} 放到旋风烤肉塔上。`, `烤制完成后取下 ${output}。`); break;
    case 'teapot': {
      const liquid = ingredients.find((x) => x.role === 'liquid' || /^(?:水|.*桶)$/.test(x.name));
      const tea = ingredients.filter((x) => x !== liquid);
      if (liquid) steps.push(`向茶壶加入 ${liquid.name}${liquid.count > 1 ? ` ×${liquid.count}` : ''}。`);
      if (tea.length) steps.push(`放入 ${tea.map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`).join('、')}。`);
      steps.push(`加热 ${seconds || '约 12 秒'}，将茶汤倒入空茶杯，取得 ${output}。`); break;
    }
    case 'kaleido_board': steps.push(`把 ${ingredients[0]?.name || '原料'} 放在菜板上。`, `使用菜刀切配，取得 ${output}。`); break;
    case 'crab_trap': steps.push(`把 ${ingredients[0]?.name || '饵料'} 放入捕蟹笼。`, '把捕蟹笼放在水域中并等待收获。', `检查捕蟹笼，取得 ${output}。`); break;
    case 'aging': steps.push(`准备 ${ingredients[0]?.name || '未熟成奶酪轮'}。`, '将其放在符合要求的发酵/熟成环境中。', `熟成完成后取得 ${output}。`); break;
    case 'skillet': steps.push(`把 ${ingredients[0]?.name || '原料'} 放入煎锅，并用热源加热。`, `翻面煎至熟透后取出 ${output}。`); break;
    case 'trade': steps.push(`准备 ${ingredients.map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`).join('、')}。`, `与流浪商人交易，换取 ${output}。`); break;
    case 'mcmod_workbench': steps.push(`准备以下材料：${ingredients.map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`).join('、')}。`, '在工作台合成并取出成品。'); break;
    case 'interact': {
      const vessel = ingredients.find((x) => /碗|盘|瓶/.test(x.name));
      const targetRef = ingredients.find((x) => x !== vessel);
      steps.push(`准备 ${targetRef?.name || '对应方块'}${vessel ? `和${vessel.name}${vessel.count > 1 ? ` ×${vessel.count}` : ''}` : ''}。`, `手持${vessel?.name || '容器'}右击${targetRef?.name || '对应方块'}进行盛取或交互。`, `取得 ${output}。`); break;
    }
    default: steps.push(`准备材料：${inputNames}。`, `按对应设备处理并取得 ${output}。`);
  }
  return steps;
}

const normalizedRecipes = [];
for (const raw of recipeMap.values()) {
  const ingredients = [];
  for (const source of raw.ingredients) {
    const info = refInfo(source);
    if (!info) continue;
    const entry = { ...info, role: source.role };
    const existing = ingredients.find((current) =>
      current.role === entry.role && current.name === entry.name
      && current.id === entry.id && current.tag === entry.tag && current.customSlug === entry.customSlug,
    );
    if (existing) existing.count += entry.count;
    else ingredients.push(entry);
  }
  const patternIngredients = {};
  if (raw.patternIngredients) for (const [k, v] of Object.entries(raw.patternIngredients)) patternIngredients[k] = refInfo(v);
  const r = {
    id: raw.id, methodId: raw.methodId, method: raw.method, outputId: raw.outputId,
    outputCount: raw.outputs[0]?.count || 1,
    ingredients, pattern: raw.pattern, patternIngredients,
    tool: raw.tool ? refInfo(raw.tool) : undefined,
    container: raw.container ? refInfo(raw.container) : undefined,
    timeSeconds: raw.time ? Math.round((raw.time / 20) * 10) / 10 : undefined,
    experience: raw.experience, temperature: raw.temperature ? tempLabels[raw.temperature] || raw.temperature : undefined,
    notes: [],
  };
  if (raw.methodId === 'keg') r.notes.push(`理想温度：${tempLabels[raw.temperature] || '常温'}。`);
  if (r.timeSeconds) r.notes.push(`标准耗时约 ${r.timeSeconds} 秒${raw.methodId === 'keg' ? '（游戏内发酵时间）' : ''}。`);
  if (raw.experience) r.notes.push(`经验参考：${raw.experience} 点。`);
  if (raw.conditions?.water) r.notes.push('需要水域环境。');
  normalizedRecipes.push(r);
}

// Attach recipes, stats, description and icons to canonical items.
const recipesByOutput = new Map();
const localRecipesByOutput = new Map();
for (const r of normalizedRecipes) {
  if (!byId.has(r.outputId)) {
    if (/^brewinandchewin:(?:flaxen|scarlet)_cheese$/.test(r.outputId)) continue; // keg fluid, not an item
    if (r.outputId === 'kaleidoscopecookery:recipe_item_no_recipe') continue;
    const candidateName = records.find((x) => x.id === r.outputId)?.name;
    const match = candidateName
      ? canon.find((it) => it.pack === r.outputId.split(':')[0] && norm(it.name) === norm(candidateName))
      : undefined;
    if (match) r.outputId = match.id;
    else continue;
  }
  const target = byId.get(r.outputId);
  if (recipeOmissions.has(r.outputId)) continue;
  // MC Encyclopedia is the primary recipe source for items it covers.
  // Local recipes become acquisition details when MC Encyclopedia has no table,
  // and full recipe cards only for server-specific items absent from MC Encyclopedia.
  r.steps = methodSteps(r, target, r.ingredients);
  if (target.mcmod) {
    if (!localRecipesByOutput.has(r.outputId)) localRecipesByOutput.set(r.outputId, []);
    localRecipesByOutput.get(r.outputId).push(r);
    continue;
  }
  if (!recipesByOutput.has(r.outputId)) recipesByOutput.set(r.outputId, []);
  recipesByOutput.get(r.outputId).push(r);
}

// MC Encyclopedia recipe tables are the primary recipe source.
const vanillaByZh = new Map();
for (const [key, value] of Object.entries(vanillaTranslations)) {
  const id = key.replace(/^item\.minecraft\.|^block\.minecraft\./, '').replace(/_/g, ' ');
  if (key.startsWith('item.minecraft.') || key.startsWith('block.minecraft.')) {
    const raw = key.replace(/^item\.minecraft\.|^block\.minecraft\./, '');
    if (!vanillaByZh.has(norm(value))) vanillaByZh.set(norm(value), `minecraft:${raw.replace(/ /g, '_')}`);
  }
}
const methodByUse = [
  [/^工作台/, 'mcmod_workbench', '工作台合成'], [/^厨锅/, 'cooking_pot', '厨锅烹煮'],
  [/^菜板/, 'kaleido_board', '菜板切配'], [/^(?:砧板|切菜板)/, 'cutting_board', '砧板切配'], [/^(?:熔炉|烧炼)/, 'smelting', '熔炉烧制'],
  [/^高炉/, 'blasting', '高炉烧炼'], [/^烟熏炉/, 'smoking', '烟熏炉熏制'],
  [/^营火/, 'campfire', '营火烹饪'], [/^切石机/, 'stonecutting', '切石机制作'],
  [/^煎锅/, 'skillet', '煎锅煎制'], [/^烤架/, 'grill', '烤架烤制'], [/^石磨/, 'millstone', '石磨研磨'],
  [/^炒锅/, 'wok', '炒锅翻炒'], [/^汤锅/, 'stockpot', '汤锅炖煮'], [/^蒸笼/, 'steamer', '蒸笼蒸制'],
  [/^(?:茶壶|水壶)/, 'teapot', '茶壶冲泡'], [/^酒桶/, 'keg', '酒桶发酵'], [/^锻造台/, 'smithing', '锻造台升级'],
  [/^交互/, 'interact', '交互盛取'],
];
const instructionIngredient = /^(?:至少|需要|注意|等待|翻炒|烤制|烧制|炖煮|蒸制|并|且|工作时间|燃烧时间|价格乘数|村民获得的经验值|失效前可交易次数)/;
const metadataInstruction = /^(?:工作时间|燃烧时间|价格乘数|村民获得的经验值|失效前可交易次数)/;
const allowedMcmodUse = /^(?:工作台|厨锅|菜板|砧板|切菜板|熔炉|烧炼|高炉|烟熏炉|营火|切石机|煎锅|烤架|石磨|炒锅|汤锅|蒸笼|茶壶|水壶|酒桶|锻造台|交互)/;
const mcmodRowAcquisitions = new Map();
for (const record of Object.values(mcmodRecipes)) {
  if (!record?.itemId || !byId.has(record.itemId) || !record.rows?.length) continue;
  const target = byId.get(record.itemId);
  if (recipeOmissions.has(target.id)) continue;
  const targetNames = new Set([target.name, target.mcmod?.name].filter(Boolean).map(norm));
  const targetRows = record.rows.filter((row) =>
    !/移除/.test(row.remark || '') && (row.outputs || []).some((x) => targetNames.has(norm(x.name))),
  );
  for (const row of targetRows) {
    if (/交易/.test(row.use || '')) {
      if (!mcmodRowAcquisitions.has(target.id)) mcmodRowAcquisitions.set(target.id, []);
      mcmodRowAcquisitions.get(target.id).push(`可通过${row.use}获得${target.name}。`);
    } else if (/生物常见掉落物/.test(row.use || '') && row.remark) {
      if (!mcmodRowAcquisitions.has(target.id)) mcmodRowAcquisitions.set(target.id, []);
      mcmodRowAcquisitions.get(target.id).push(`生物掉落：${cleanMcmod(row.remark)}`);
    }
  }
  const matchingRows = targetRows.filter((row) => allowedMcmodUse.test(row.use || ''));
  matchingRows.forEach((row, rowIndex) => {
    const mapped = methodByUse.find(([re]) => re.test(row.use || '')) || [];
    const instructionNotes = [];
    let inferredTimeSeconds;
    const ingredients = (row.ingredients || []).flatMap((x) => {
      const isTag = /（标签）$/.test(x.name) || x.name.startsWith('矿词:');
      const rawId = !isTag && /^[a-z0-9_-]+:[a-z0-9_/.-]+$/.test(x.name) ? x.name : '';
      const cleanedName = mcmodIngredientName(x.name);
      const cleanName = cleanedName.replace(/^[（(]\s*不消耗\s*[）)]\s*/, '') + (/^[（(]\s*不消耗/.test(cleanedName) ? '（不消耗）' : '');
      if (!isTag && instructionIngredient.test(cleanedName) && !vanillaByZh.has(norm(cleanName)) && !canon.some((it) => norm(it.name) === norm(cleanName))) {
        const time = cleanedName.match(/工作时间\s*(\d+(?:\.\d+)?)\s*秒/);
        if (time) inferredTimeSeconds = Number(time[1]);
        if (!metadataInstruction.test(cleanedName)) instructionNotes.push(cleanName);
        return [];
      }
      const custom = canon.find((it) => norm(it.name) === norm(cleanName)) || (rawId ? canon.find((it) => it.id === rawId) : undefined);
      const vanillaId = !isTag ? rawId || vanillaByZh.get(norm(cleanName)) : undefined;
      return [{
        name: cleanName, count: x.count || 1,
        icon: custom ? customIconPath(custom) : vanillaId ? vanillaIconPath(vanillaId) : undefined,
        ...(custom ? { customSlug: custom.slug } : {}), ...(vanillaId ? { id: vanillaId } : {}),
        ...(isTag ? { raw: `#${x.name.replace(/（标签）$/, '')}`, tag: x.name.replace(/（标签）$/, '') } : {}),
      }];
    });
    if (!ingredients.length) return;
    let preparedIngredients = ingredients;
    let container;
    let tool;
    if (mapped[1] === 'cutting_board' || mapped[1] === 'kaleido_board') {
      const toolPattern = /(?:刀(?:具)?|剪刀|割草工具|斧(?:类(?:工具)?|（去皮）)?)$/;
      tool = ingredients.find((x) =>
        toolPattern.test(x.name)
        || ((target.id === 'endsdelight:liquid_dragon_egg' || target.id === 'endsdelight:dragon_egg_shell') && x.name === '下界之星'),
      );
      if (tool) preparedIngredients = ingredients.filter((x) => x !== tool);
    }
    if (!preparedIngredients.length) return;
    if (mapped[1] === 'cooking_pot') {
      container = preparedIngredients.find((x) => /^(?:碗|玻璃瓶|桶|花盆)$/.test(x.name));
      if (container) preparedIngredients = preparedIngredients.filter((x) => x !== container);
    }
    if (mapped[1] === 'wok' || mapped[1] === 'stockpot') {
      const carrier = preparedIngredients.find((x) => /^(?:碗|盘|花盆)$/.test(x.name));
      if (carrier) carrier.role = 'carrier';
    }
    const outputCount = row.outputs?.find((x) => targetNames.has(norm(x.name)))?.count || 1;
    const seconds = row.time ? (/分钟/.test(row.time) ? parseFloat(row.time) * 60 : parseFloat(row.time)) : undefined;
    const r = {
      id: `mcmod:${record.itemId}:${rowIndex}`, methodId: mapped[1] || 'mcmod_recipe', method: mapped[2] || '加工制作',
      outputId: target.id, outputCount, ingredients: preparedIngredients, pattern: [], patternIngredients: {},
      tool, container,
      timeSeconds: Number.isFinite(seconds) ? seconds : inferredTimeSeconds, experience: row.experience,
      temperature: undefined,
      notes: [
        ...(row.remark && !/是由另一个模组提供的/.test(row.remark) ? [`版本说明：${cleanMcmod(row.remark)}`] : []),
        ...(instructionNotes.length ? [`操作提示：${instructionNotes.join('；')}。`] : []),
      ],
      source: 'mcmod',
    };
    r.steps = methodSteps(r, target, preparedIngredients);
    if (!recipesByOutput.has(target.id)) recipesByOutput.set(target.id, []);
    recipesByOutput.get(target.id).push(r);
  });
}

// If MC Encyclopedia has no recipe table for an item, use its server-side CraftEngine recipe.
for (const [targetId, localRecipes] of localRecipesByOutput) {
  if (recipesByOutput.has(targetId)) continue;
  recipesByOutput.set(targetId, localRecipes);
}

// Acquisition text shown when MC Encyclopedia has no recipe table for an item.
const acquisitionOverrides = {
  'crabbersdelight:crab_claw': { status: 'none', source: 'server', lines: [], note: '当前服务器暂无获取方式。' },
  'farmersdelight:tree_bark': {
    status: 'found', source: 'craftengine',
    lines: ['将原木、木头或棕榈木原木放在砧板上，手持斧右键去皮即可获得树皮，原木会变为对应的去皮原木。'],
  },
  'farmersdelight:straw': {
    status: 'found', source: 'craftengine',
    lines: [
      '用刀割成熟的小麦、稻穗可取得草秆；用刀割矮草或高草时也有概率获得草秆。',
      '用刀切配玉米或野生玉米时，会同时得到玉米粒与草秆；切配玉米棒也可取得草秆。',
    ],
  },
  'crabbersdelight:signed_note': {
    status: 'found', source: 'craftengine',
    lines: [
      '用纸、墨囊和羽毛合成空白便笺，放置并书写署名后获得签名便笺。',
      '已有签名便笺时，可与空白便笺一起合成复制；原件保留，每张空白便笺变成一份副本，副本的副本不能继续复制。',
    ],
  },
  'crabbersdelight:worm': {
    status: 'found', source: 'craftengine',
    lines: [
      '自然生成的含蚯蚓泥土在不使用精准采集破坏时会掉落蚯蚓。',
      '向蚯蚓箱投入任意可堆肥物品，蚯蚓箱会随时间持续产出蚯蚓。',
    ],
  },
  'crabbersdelight:message_bottle': {
    status: 'found', source: 'craftengine',
    lines: [
      '在捕蟹笼中放入蚯蚓、鳕鱼、鲑鱼、河豚或热带鱼等饵料并等待，有概率获得瓶中信。',
      '使用带饵钓具钓鱼时，也有概率将渔获替换为瓶中信。',
    ],
  },
  'crabbersdelight:bottled_note': {
    status: 'found', source: 'craftengine',
    lines: [
      '将签名便笺、1 个玻璃瓶以及任意一种奖励物品一起放入合成格，可得到装有该奖励的瓶中便笺。',
      '不放入额外奖励物品时，只生成普通瓶中便笺。',
    ],
  },
  'crabbersdelight:conch': {
    status: 'found', source: 'craftengine',
    lines: ['在藏宝图指向的埋藏宝藏箱子中有概率找到海螺。'],
  },
  'crabbersdelight:clam': {
    status: 'found', source: 'craftengine',
    lines: [
      '通过钓鱼有概率获得蛤蜊。',
      '在捕蟹笼内放入蛤蜊诱饵桶时，可稳定产出蛤蜊。',
    ],
  },
  'brewinandchewin:glittering_grenadine': {
    status: 'found', source: 'craftengine',
    lines: ['将水、发光浆果、荧石粉和荧光墨囊放入酒桶，在寒冷温度下发酵，即可获得闪耀果浆。'],
  },
  'crabbersdelight:palm_log': {
    status: 'found', source: 'server',
    lines: ['海边会自然生成棕榈树；砍伐棕榈树获得棕榈木原木。'],
  },
  'crabbersdelight:palm_leaves': {
    status: 'found', source: 'server',
    lines: ['海边自然生成的棕榈树带有棕榈树叶；使用剪刀或带精准采集的工具破坏树叶可获得树叶方块。'],
  },
  'crabbersdelight:palm_sapling': {
    status: 'found', source: 'server',
    lines: ['海边会自然生成棕榈树；破坏棕榈树叶时有概率掉落棕榈树苗，时运附魔可提高概率。'],
  },
  'kaleidoscopecookery:raw_donkey_meat': {
    status: 'found', source: 'craftengine',
    lines: ['击杀驴或骡时掉落 1–3 个生驴肉（未着火）；若目标处于着火状态则掉落熟驴肉。掉落数量受抢夺附魔影响。'],
  },
};
const descriptionOverrides = {
  'farmersdelight:tree_bark': [
    '在砧板上用斧给原木或木头去皮时获得，可用于合成有机堆肥。',
    '去皮后原木会变成对应的去皮原木；已支持的原木、木头和棕榈木原木都可以处理。',
  ],
  'farmersdelight:straw': [
    '干燥的植物纤维，可用于合成绳子、草帽、榻榻米等物品。',
    '用刀收割草类、小麦或稻穗可获得草秆；切配玉米、野生玉米或玉米棒时也会掉落草秆。',
  ],
};
const headingPattern = /^(?:获取|获取方式|获取方法|获得方式|获取途径)$/;
const stopPattern = /^(?:用途|历史|相关进度|相关料理|进度|放置|食用|相关配方|你知道吗|画廊)(?:$|[：:])/;
const acquisitionVerbPattern = /(?:掉落|获得|获取|得到|产出|产物|制作而成|制作得到|制作|合成得到|合成出|合成而得|烹饪而得|烧炼|烤制|烧烤|烤\s*\d+\s*秒|切制|切成|切出|交易|购买|种植|收获|采集|生成于|生成在|自然生成|生成|盛出|右击|右键|开启|打开|钓|捕|挖掘|破坏|击杀|杀死|剪下|剪取|挤出|分解|转化为|熟成|风干|发酵|提取|成为)/;
const acquisitionLeadingPattern = /^(?:由|用|使用|通过|在|击杀|杀死|破坏|挖掘|收获|种植|自然生成|常与|生成在|生成于|与|和|玩家|手持|右击|右键|将|把|从|打开|可用|可以用|需要|该物品|其由|对|切制|烤串时|制作方法为|捕蟹笼|钓鱼竿|工作台|砧板|厨锅|炒锅|汤锅|发酵桶|酒桶|蒸笼|石磨|茶壶|烤架|也会在)/;
const acquisitionNoisePattern = /(?:食用后|饮用后|食用时|可以食用|可直接食用|不可食用|恢复.*饥饿|饱和度|给予.*效果|获得.*效果|使用后.*效果|用于合成|可用于|用于制作|主要用途|堆肥|附魔|耐久|进度|纹理|版本更新|版本调整|历史)/;
function acquisitionCandidates(parts) {
  const found = [];
  const push = (text) => {
    const cleaned = cleanMcmod(text).replace(/^[：:，,。\s]+/, '').trim();
    if (cleaned && !found.includes(cleaned)) found.push(cleaned);
  };
  let collecting = false;
  for (const part of parts) {
    if (headingPattern.test(part)) { collecting = true; continue; }
    const inline = part.match(/^(?:获取方式|获得方式)[:：]\s*(.+)$/);
    if (inline) { push(inline[1]); continue; }
    if (!collecting) continue;
    if (stopPattern.test(part)) { collecting = false; continue; }
    if (/^(?:饥饿值|饱和度)/.test(part) || part.length < 3) continue;
    push(part);
    if (found.length >= 4) collecting = false;
  }
  if (found.length) return found.slice(0, 4);

  for (const part of parts) {
    if (stopPattern.test(part)) break;
    if (headingPattern.test(part)) continue;
    const sentences = part
      .replace(/，(?=(?:食用后|饮用后|使用后|使用时会|使用后会|食用时|可食用|不可食用|并获得|同时|恢复|饱和度|饥饿值|当玩家首次|可用于|也可用于|可以用于|可用作|可被|可以在|可以用|挖掘后|掉落))/g, '。')
      .split(/(?<=[。！？；])/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sentence of sentences) {
      if (acquisitionNoisePattern.test(sentence)) continue;
      const explicit = /(?:掉落|概率获取|固定产出|交易获得|自然生成|生成于|制作而成|制作得到|合成得到|合成出|烹饪而得|用.{0,32}(?:制作|合成|烹饪|发酵|酿造)|在.{0,16}制作|烧烤\s*\d+\s*秒|切制.*获得|使用刀击杀.*(?:获得|掉落))/.test(sentence);
      const directed = (acquisitionLeadingPattern.test(sentence) || /^(?:\d+|[一二三四五六七八九十]+)份/.test(sentence)) && acquisitionVerbPattern.test(sentence);
      if (!explicit && !directed) continue;
      push(sentence);
      if (found.length >= 4) break;
    }
    if (found.length >= 4) break;
  }
  return found.slice(0, 4);
}

const iconDir = join(root, 'public/media/cooking/items');
mkdirSync(iconDir, { recursive: true });
let copied = 0;
const missingIcons = [];
const fallbackDescription = (category) => ({
  food: '可用于料理与食用的物品，具体配方、饱食度与效果见下方资料。',
  drink: '可饮用或用于调制的饮品，具体配方与状态见下方资料。',
  ingredient: '用于烹饪、合成或继续加工的食材与材料。',
  crop: '可用于种植、留种或继续加工的基础作物。',
  equipment: '厨房加工设备或功能方块，放置并交互后使用。',
  building: '用于厨房收纳、陈设或建筑装饰的方块与摆件。',
  tool: '厨房或配套玩法使用的工具、装备与用品。',
  other: '厨房主题玩法中的功能物品，具体用途见下方说明。',
}[category] || '厨房与料理资料库收录的物品。');

const items = canon.map((it) => {
  const pack = packMeta[it.pack];
  const rawCategory = it.mcmod?.category || '';
  let category = rawCategoryMap[rawCategory];
  if (!category) {
    const path = it.id.split(':')[1];
    if (/knife|sickle|shovel|helmet|armor|chest_plate|leggings|boots|lure|fishing_line|tankard|hat/.test(path)) category = 'tool';
    else if (/tea|juice|cider|beer|vodka|mead|grog|wine|rum|ale|stout|kombucha|nog|shake|milk|drink|cocktail|bubble/.test(path)) category = 'drink';
    else if (/(?:soup|stew|broth|salad|mushroom_rice)$/.test(path) || /(?:pumpkin_pie_slice|kelp_roll_slice)$/.test(path)) category = 'food';
    else if (/seed|sapling|crop|rice|tomato|lettuce|chili/.test(path) && !/sauce|soup|rice_bowl|fried_rice/.test(path)) category = 'crop';
    else if (/cabinet|crate|basket|tray|coaster|chair|stool|table|tatami|rug|block|barrel|planks|log|fence|door|slab|stairs|button|pressure_plate|trapdoor/.test(path) && it.def.behavior?.type !== 'block_item') category = 'building';
    else category = 'ingredient';
  }
  if (it.def.behavior?.type === 'block_item' && category === 'ingredient') {
    const path = it.id.split(':')[1];
    category = /stove|pot|skillet|steamer|millstone|chopping_board|cutting_board|grill|basin|keg|teapot|trashcan|racks|board|spit|bowl|furnace/.test(path) ? 'equipment' : 'building';
  }
  const food = numericFood(it.def);
  const effects = effectsOf(it.def);
  let descriptionParts = (it.mcmod?.details?.paragraphs || []).map(cleanMcmod).filter(Boolean);
  if (it.id === 'crabbersdelight:crab_claw') {
    descriptionParts = [
      '当前服务器暂无获取方式。',
      '持有蟹钳时，主手或副手放置、破坏方块的触及半径提升 3 格。蟹钳可以像剪刀一样剪树叶、藤蔓和羊毛，每次使用消耗 1 点耐久，可获得耐久与经验修补附魔。',
    ];
  }
  if (descriptionOverrides[it.id]) descriptionParts = [...descriptionOverrides[it.id]];
  const override = acquisitionOverrides[it.id];
  const seenRecipeSignatures = new Set();
  const attachedRecipes = (recipesByOutput.get(it.id) || []).filter((recipe) => {
    const signature = [
      recipe.methodId, recipe.outputCount, recipe.tool?.name || '', recipe.container?.name || '',
      ...recipe.ingredients.map((entry) => `${entry.name}×${entry.count}`).sort(),
      JSON.stringify(recipe.pattern || []),
    ].join('|');
    if (seenRecipeSignatures.has(signature)) return false;
    seenRecipeSignatures.add(signature);
    return true;
  }).sort((a, b) => {
    const order = ['crafting_shaped','crafting_shapeless','cooking_pot','wok','stockpot','steamer','cutting_board','kaleido_board','keg','teapot','grill','skewering','smelting','smoking','campfire','crab_trap','aging'];
    return (order.indexOf(a.methodId) + 1 || 99) - (order.indexOf(b.methodId) + 1 || 99) || a.id.localeCompare(b.id);
  });
  const acquisitionLines = override?.lines || (it.mcmod ? acquisitionCandidates(descriptionParts) : []);
  let acquisitionSource = override ? override.source || 'server' : acquisitionLines.length ? 'mcmod' : '';
  if (!override && !acquisitionLines.length && mcmodRowAcquisitions.has(it.id)) {
    acquisitionLines.push(...mcmodRowAcquisitions.get(it.id));
    acquisitionSource = 'mcmod';
  }
  if (!acquisitionLines.length && it.mcmod && !attachedRecipes.length && it.id.startsWith('barbequesdelight:grilled_')) {
    const suffix = it.id.match(/^barbequesdelight:grilled_(.+)_skewer$/)?.[1];
    const raw = suffix ? byId.get(`barbequesdelight:raw_${suffix}_skewer`) : undefined;
    const rawText = (raw?.mcmod?.details?.paragraphs || []).map(cleanMcmod).join(' ');
    const seconds = rawText.match(/需要烧烤\s*(\d+)\s*秒/)?.[1];
    if (raw && seconds) {
      acquisitionLines.push(`将${raw.name}放在烤架上烤制 ${seconds} 秒（及时翻面）即可获得${it.name}。`);
      acquisitionSource = 'mcmod';
    }
  }
  if (!acquisitionLines.length && it.mcmod && !attachedRecipes.length) {
    const relationPattern = /(?:用碗|手持碗|碗右击|右击.{0,16}(?:获得|得到)|右键.{0,16}(?:获得|得到)|盛出|击杀.{0,20}掉落|与.{0,20}交易|交易获得|购买|收获|采集|种植)/;
    for (const other of canon) {
      if (other.id === it.id) continue;
      const otherText = (other.mcmod?.details?.paragraphs || []).map(cleanMcmod).join(' ');
      if (!otherText.includes(it.name)) continue;
      const sentences = otherText.split(/(?<=[。！？；])/).map((s) => s.trim()).filter(Boolean);
      const hit = sentences.find((sentence) =>
        sentence.includes(it.name) && relationPattern.test(sentence) && !/可用于|用于合成|作为材料|作为原料/.test(sentence),
      );
      if (hit) {
        acquisitionLines.push(cleanMcmod(hit));
        acquisitionSource = 'mcmod';
        break;
      }
    }
  }
  if (!acquisitionLines.length && it.mcmod && !attachedRecipes.length) {
    const localRecipes = localRecipesByOutput.get(it.id) || [];
    const seen = new Set();
    for (const recipe of localRecipes) {
      const materials = recipe.ingredients
        .map((x) => `${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`)
        .join('、');
      const key = `${recipe.method}|${materials}`;
      if (seen.has(key)) continue;
      seen.add(key);
      acquisitionLines.push(`${recipe.method}${materials ? `：需要 ${materials}` : ''}。`);
      if (acquisitionLines.length >= 4) break;
    }
    if (acquisitionLines.length) acquisitionSource = 'craftengine';
  }
  const acquisitionStatus = override?.status || (attachedRecipes.length ? 'recipe' : acquisitionLines.length ? 'found' : 'unknown');
  const acquisitionNote = override?.note || '';
  const rawDescription = descriptionParts.join('\n');
  const effectText = effects.map((e) => `${e.name}${e.level > 1 ? ` ${e.level}` : ''}${e.seconds ? `（${Math.round(e.seconds)} 秒` + (e.chance !== undefined ? `，${Math.round(e.chance * 100)}% 概率` : '') + '）' : ''}`);
  const description = rawDescription || fallbackDescription(category);
  const summaryCandidates = descriptionParts.filter((part) => part.length >= 6 && !/[：:]$/.test(part));
  const summarySource = summaryCandidates.find((part) => part.length >= 12 && /(?:可|用于|食用|制作|获得|恢复|合成|烹饪|方块|工具|材料|饮品|食物)/.test(part))
    || summaryCandidates[0] || description;
  const summary = collapse(summarySource).slice(0, 86);
  const notes = [];
  if (food.nutrition !== undefined || effects.length) {
    const stat = food.nutrition !== undefined ? `食用恢复 ${food.nutrition} 点饥饿值${food.saturation !== undefined ? `、${food.saturation} 点饱和度` : ''}` : '';
    if (effects.length) notes.push(`${stat ? stat + '；' : ''}食用后效果：${effectText.join('、')}。`);
  }
  if (it.def.behavior?.type === 'block_item') notes.push('可放置为方块；放置、交互与破坏行为以游戏内实际表现为准。');
  notes.push('实际配方、材料与数值请以游戏内配方书和物品提示为准。');
  const iconFile = iconForItem(it);
  let icon = `/media/vanilla/java-farm.png`;
  if (iconFile) {
    const dest = join(iconDir, `${it.slug}.png`);
    copyFileSync(iconFile, dest);
    icon = customIconPath(it);
    copied++;
  } else missingIcons.push(it.id);
  return {
    id: it.id, slug: it.slug, name: it.name, english: it.english,
    aliases: it.aliases, pack: it.pack, packName: pack.name,
    category, categoryLabel: categoryOrder.find((c) => c.id === category).label,
    sourceCategory: rawCategory || '', icon, summary, description,
    nutrition: food.nutrition, saturation: food.saturation, stackSize: stackOf(it.def), effects,
    notes, recipes: attachedRecipes,
    acquisition: acquisitionLines, acquisitionStatus, acquisitionNote, acquisitionSource,
    mcmodId: it.mcmod?.id || '',
    mcmodUrl: it.mcmod ? `https://www.mcmod.cn/item/${it.mcmod.id}.html` : `https://www.mcmod.cn/class/${pack.classId}.html`,
    guideUrl: `/wiki/${pack.guide}/`,
  };
});
writeFileSync(
  join(root, 'docs/migration/cooking-acquisition-unknown.json'),
  JSON.stringify(
    items
      .filter((item) => item.acquisitionStatus === 'unknown')
      .map((item) => ({ id: item.id, name: item.name, pack: item.packName, category: item.categoryLabel })),
    null,
    2,
  ),
);

items.sort((a, b) => {
  const pa = Object.keys(packMeta).indexOf(a.pack), pb = Object.keys(packMeta).indexOf(b.pack);
  const ca = categoryOrder.findIndex((c) => c.id === a.category), cb = categoryOrder.findIndex((c) => c.id === b.category);
  return pa - pb || ca - cb || a.name.localeCompare(b.name, 'zh-CN') || a.id.localeCompare(b.id);
});

const categories = categoryOrder.map((c) => ({ ...c, count: items.filter((i) => i.category === c.id).length })).filter((c) => c.count);
const packs = Object.entries(packMeta).map(([id, p]) => ({ id, name: p.name, summary: p.summary, count: items.filter((i) => i.pack === id).length, classUrl: `https://www.mcmod.cn/class/${p.classId}.html` }));
const result = {
  generatedAt: new Date().toISOString().slice(0, 10),
  scope: 'CraftEngine 料理资源包与 MC 百科资料整理',
  categories, packs, items,
};
writeFileSync(join(root, 'src/data/cooking-library.json'), JSON.stringify(result, null, 2));

// A compact list for the vanilla texture downloader.
const vanillaNeeded = new Map();
for (const item of items) for (const recipe of item.recipes) {
  const refs = [...recipe.ingredients, recipe.tool, recipe.container, ...Object.values(recipe.patternIngredients || {})];
  for (const ing of refs.filter(Boolean)) {
    const add = (x) => { if (x?.id?.startsWith('minecraft:')) vanillaNeeded.set(x.id, x.icon); };
    if (ing.options) ing.options.forEach(add); else add(ing);
  }
}
writeFileSync(join(root, '.superpowers/vanilla-assets-needed.json'), JSON.stringify([...vanillaNeeded], null, 2));

const unresolvedOutputs = [...new Set([...recipeMap.values()].flatMap((r) => r.outputs.map((o) => o.id)))]
  .filter((id) => !id.startsWith('minecraft:') && !byId.has(id));
console.log(JSON.stringify({
  rawItems: resourceItems.size, named: records.length, candidates: candidates.length,
  canonicalItems: items.length, recipes: items.reduce((n, i) => n + i.recipes.length, 0),
  uniqueRecipeRecords: new Set(items.flatMap((i) => i.recipes.map((r) => r.id))).size,
  copiedIcons: copied, missingIcons: missingIcons.length, missingIconsSample: missingIcons.slice(0, 30),
  unresolvedRecipeOutputs: unresolvedOutputs.length, unresolvedOutputs: unresolvedOutputs.slice(0, 50),
  categories: Object.fromEntries(categories.map((c) => [c.label, c.count])),
  packs: Object.fromEntries(packs.map((p) => [p.name, p.count])),
  noMcmod: items.filter((i) => !i.mcmodId).length,
  noRecipes: items.filter((i) => !i.recipes.length).length,
  acquisitionFound: items.filter((i) => i.acquisitionStatus === 'found').length,
  acquisitionNone: items.filter((i) => i.acquisitionStatus === 'none').length,
  acquisitionUnknown: items.filter((i) => i.acquisitionStatus === 'unknown').length,
}, null, 2));
