import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type CookingRef = {
  id?: string;
  name: string;
  count: number;
  icon?: string;
  raw?: string;
  tag?: string;
  role?: string;
  customSlug?: string;
  options?: CookingRef[];
};

export type CookingRecipe = {
  id: string;
  methodId: string;
  method: string;
  outputId: string;
  outputCount: number;
  ingredients: CookingRef[];
  pattern?: string[];
  patternIngredients?: Record<string, CookingRef>;
  tool?: CookingRef;
  container?: CookingRef;
  timeSeconds?: number;
  experience?: number;
  temperature?: string;
  notes: string[];
  steps: string[];
  source?: string;
};

export type CookingEffect = { name: string; seconds?: number; level?: number; chance?: number };

export type CookingItem = {
  id: string;
  slug: string;
  name: string;
  english: string;
  aliases: string[];
  pack: string;
  packName: string;
  category: string;
  categoryLabel: string;
  sourceCategory: string;
  icon: string;
  summary: string;
  description: string;
  nutrition?: number;
  saturation?: number;
  stackSize: number;
  effects: CookingEffect[];
  notes: string[];
  recipes: CookingRecipe[];
  acquisition: string[];
  acquisitionStatus: 'recipe' | 'found' | 'none' | 'unknown';
  acquisitionNote: string;
  acquisitionSource: '' | 'mcmod' | 'craftengine' | 'server';
  mcmodId: string;
  mcmodUrl: string;
  guideUrl: string;
};

export type CookingCategory = { id: string; label: string; summary: string; count: number };
export type CookingPack = { id: string; name: string; summary: string; count: number; classUrl: string };
export type CookingLibrary = {
  generatedAt: string;
  scope: string;
  categories: CookingCategory[];
  packs: CookingPack[];
  items: CookingItem[];
};

export function loadCookingLibrary(root: string): CookingLibrary {
  const data = JSON.parse(
    readFileSync(join(root, 'src/data/cooking-library.json'), 'utf8').replace(/^\uFEFF/, ''),
  ) as CookingLibrary;
  if (!Array.isArray(data.items) || !data.items.length) throw Error('cooking-library.json: 缺少物品条目');
  for (const field of ['id', 'slug'] as const) {
    if (new Set(data.items.map((x) => x[field])).size !== data.items.length) {
      throw Error(`cooking-library.json: ${field} 重复`);
    }
  }
  return data;
}

export function searchableCookingText(item: CookingItem): string {
  const recipeText = item.recipes.map((recipe) => {
    const refName = (ref?: CookingRef): string =>
      !ref ? '' : ref.options?.length ? ref.options.map(refName).join(' ') : ref.name;
    return [
      recipe.method,
      recipe.outputCount > 1 ? `产出 ${recipe.outputCount}` : '',
      ...recipe.ingredients.map(refName),
      refName(recipe.tool),
      refName(recipe.container),
      ...(recipe.patternIngredients ? Object.values(recipe.patternIngredients).map(refName) : []),
      ...recipe.steps,
      ...recipe.notes,
    ].join(' ');
  });
  return [
    item.name,
    ...item.aliases,
    item.english,
    item.id,
    item.packName,
    item.categoryLabel,
    item.sourceCategory,
    item.summary,
    item.description,
    ...item.notes,
    ...item.acquisition,
    item.acquisitionNote,
    ...item.effects.map((effect) => effect.name),
    ...recipeText,
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function recipeMaterialSummary(item: CookingItem, limit = 2): string {
  const names: string[] = [];
  const add = (ref?: CookingRef) => {
    if (!ref) return;
    const choice = ref.options?.find((option) => option.icon) || ref.options?.[0];
    const text = choice?.name || ref.name;
    if (!text || /（标签）$/.test(text) || /^(?:forge|c|farmersdelight):/.test(text)) return;
    if (text && !names.includes(text)) names.push(text);
  };
  for (const recipe of item.recipes) {
    for (const ref of recipe.ingredients) add(ref);
    if (names.length >= limit) break;
  }
  return names.slice(0, limit).join('、');
}

type CookingIndex = {
  byId: Map<string, CookingItem>;
  uses: Map<string, Set<string>>;
};
const indexCache = new WeakMap<CookingLibrary, CookingIndex>();
function indexFor(library: CookingLibrary): CookingIndex {
  const cached = indexCache.get(library);
  if (cached) return cached;
  const byId = new Map(library.items.map((item) => [item.id, item]));
  const uses = new Map<string, Set<string>>();
  const add = (ingredientId: string, productId: string) => {
    if (!byId.has(ingredientId) || ingredientId === productId) return;
    if (!uses.has(ingredientId)) uses.set(ingredientId, new Set());
    uses.get(ingredientId)!.add(productId);
  };
  for (const product of library.items) {
    for (const recipe of product.recipes) {
      for (const ref of recipe.ingredients) {
        if (ref.id) add(ref.id, product.id);
        ref.options?.forEach((option) => option.id && add(option.id, product.id));
      }
    }
  }
  const index = { byId, uses };
  indexCache.set(library, index);
  return index;
}

export function relatedCookingItems(library: CookingLibrary, item: CookingItem) {
  const index = indexFor(library);
  const materials: CookingItem[] = [];
  for (const recipe of item.recipes) {
    for (const ref of recipe.ingredients) {
      const candidates = ref.options?.length ? ref.options : [ref];
      for (const candidate of candidates) {
        const found = candidate.id ? index.byId.get(candidate.id) : undefined;
        if (found && found.id !== item.id && !materials.includes(found)) materials.push(found);
      }
    }
  }
  const usedBy = usedByCookingItems(library, item);
  const peers = library.items
    .filter((other) => other.id !== item.id && other.pack === item.pack && other.category === item.category)
    .sort((a, b) => b.recipes.length - a.recipes.length || a.name.localeCompare(b.name, 'zh-CN'));
  return { materials, usedBy, peers };
}

export function usedByCookingItems(library: CookingLibrary, item: CookingItem): CookingItem[] {
  const index = indexFor(library);
  return [...(index.uses.get(item.id) || [])]
    .map((id) => index.byId.get(id)!)
    .filter(Boolean)
    .sort((a, b) => b.recipes.length - a.recipes.length || a.name.localeCompare(b.name, 'zh-CN'));
}
