import type { CookingEffect, CookingItem, CookingRecipe, CookingRef } from './cooking.ts';

export const KALEIDO_PACK_ID = 'kaleidoscopecookery';
export const KALEIDO_UPDATE_DATE = '2026-12-06';
export const KALEIDO_UPDATE_PATH = '/updates/#v2026-12-06';
export const KALEIDO_FOOD_NOTICE = '本服森罗物语的食物暂时没有效果。';
export const KALEIDO_REFERENCE_PREFIX = '原模组资料（仅供参考）';
export const KALEIDO_USAGE_HINT = '本服食物暂时没有效果。';

const GENERIC_COPY = new Set([
  '用于厨房收纳、陈设或建筑装饰的方块与摆件。',
  '用于烹饪、合成或继续加工的食材与材料。',
  '厨房或配套玩法使用的工具、装备与用品。',
  '可用于料理与食用的物品，具体配方、饱食度与效果见下方资料。',
  '可饮用或用于调制的饮品，具体配方与状态见下方资料。',
  '可用于种植、留种或继续加工的基础作物。',
  '厨房加工设备或功能方块，放置并交互后使用。',
  '厨房主题玩法中的功能物品，具体用途见下方说明。',
  '厨房与料理资料库收录的物品。',
]);

const SECTION_HEADINGS = new Set(['描述', '数据', '获取', '用途', '历史', '相关进度', '用法', '说明']);
const TERTIARY_HEADINGS = new Set([
  '进度', '提示', '种类', '其中', '热源', '界面', '加工方式', '绑定生物', '补充信息', '你知道吗',
  '温度状态', '冷冻', '受热', '游戏原版', '本模组物品', '附属相关', '转化机制',
]);
const RESIDUAL_MULTIPLIER = /\s*[（(]\s*[×xX]\s*\d+\s*[）)]/g;
const RECIPE_JARGON = /精确配方|模糊配方|精准配方|种子码/;

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** Removes icon placeholders left in the imported copy without touching item quantities such as “×3”. */
export function stripKitchenArtifacts(value: string): string {
  return clean(
    value
      .replace(RESIDUAL_MULTIPLIER, '')
      .replace(/\s+([，。；：、！？）])/g, '$1')
      .replace(/([（])\s+/g, '$1'),
  );
}

export function isKaleidoItem(item: CookingItem): boolean {
  return item.pack === KALEIDO_PACK_ID;
}

/** The owner-confirmed “food temporarily has no effect” notice applies to 森罗 food and drinks only. */
export function isKaleidoDietary(item: CookingItem): boolean {
  return isKaleidoItem(item) && (item.category === 'food' || item.category === 'drink');
}

export function isGenericKitchenCopy(value: string): boolean {
  const text = clean(value);
  return (
    GENERIC_COPY.has(text) ||
    /(?:具体(?:配方|用途|状态)[^。]*(?:见下方|见下)|见下方资料|见下方说明)/.test(text)
  );
}

export function hasRecipeJargon(value: string): boolean {
  return RECIPE_JARGON.test(value);
}

const NUMBER = '(\\d+(?:\\.\\d+)?)';

function collectMatches(text: string, patterns: RegExp[], target: Set<number>) {
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) target.add(Number(match[1]));
  }
}

export function extractNutrientClaims(value: string): { nutrition: number[]; saturation: number[] } {
  const text = stripKitchenArtifacts(value).normalize('NFKC').replace(/\s+/g, ' ');
  const nutrition = new Set<number>();
  const saturation = new Set<number>();
  collectMatches(
    text,
    [
      new RegExp(`(?:饥饿值|饱食度)\\s*(?:为|是|达|达到|：|:)?\\s*${NUMBER}\\s*点?`, 'g'),
      new RegExp(
        `(?:恢复|回复|提供|获得|可恢复|可回复|补充|能恢复|能回复)\\s*${NUMBER}\\s*点(?:的)?\\s*(?:饥饿值|饱食度)`,
        'g',
      ),
      new RegExp(`${NUMBER}\\s*点(?:的)?\\s*(?:饥饿值|饱食度)`, 'g'),
    ],
    nutrition,
  );
  collectMatches(
    text,
    [
      new RegExp(
        `饱和度\\s*(?:为|是|达|达到|：|:|恢复|回复|提供|获得|被调整为|调整为|调整至|调整到)?\\s*${NUMBER}\\s*点?`,
        'g',
      ),
      new RegExp(
        `(?:恢复|回复|提供|获得|可恢复|可回复|补充|能恢复|能回复)\\s*${NUMBER}\\s*点(?:的)?\\s*饱和度`,
        'g',
      ),
      new RegExp(`${NUMBER}\\s*点(?:的)?\\s*饱和度`, 'g'),
    ],
    saturation,
  );
  return { nutrition: [...nutrition], saturation: [...saturation] };
}

export type CookingStatField = 'nutrition' | 'saturation';

function sameNumber(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.005;
}

function fieldConflicts(raw: number | undefined, texts: string[], field: CookingStatField): boolean {
  if (raw == null) return false;
  for (const text of texts) {
    const claims = extractNutrientClaims(text)[field];
    if (claims.length && !claims.some((claim) => sameNumber(claim, raw))) return true;
  }
  return false;
}

export function cookingStatConflicts(item: CookingItem): CookingStatField[] {
  const texts = [item.summary, item.description, ...item.notes, ...item.acquisition].filter(Boolean);
  const fields: CookingStatField[] = [];
  if (fieldConflicts(item.nutrition, texts, 'nutrition')) fields.push('nutrition');
  if (fieldConflicts(item.saturation, texts, 'saturation')) fields.push('saturation');
  return fields;
}

function hasClaimFor(text: string, fields: CookingStatField[]): boolean {
  if (!fields.length) return false;
  const claims = extractNutrientClaims(text);
  return fields.some((field) => claims[field].length > 0);
}

/** Drops only clauses that assert a numeric value for a field whose sources disagree. */
function removeConflictingClaims(value: string, fields: CookingStatField[]): string {
  if (!fields.length) return value;
  return value
    .split('\n')
    .map((line) =>
      (line.match(/[^。！？!?；;]+[。！？!?；;]*/g) || [])
        .map((sentence) => {
          const terminal = sentence.match(/[。！？!?；;]+$/)?.[0] || '';
          const body = terminal ? sentence.slice(0, -terminal.length) : sentence;
          const kept = body
            .split(/[，,]/)
            .map((clause) => clause.trim())
            .filter((clause) => clause && !hasClaimFor(clause, fields));
          if (!kept.length) return '';
          const first = kept[0].replace(/^(?:并且|并|而且|同时|以及|且|还|也|再)\\s*/, '');
          return `${[first, ...kept.slice(1)].join('，')}${terminal}`;
        })
        .join(''),
    )
    .filter(Boolean)
    .join('\n');
}

function cleanCopy(value: string): string {
  return stripKitchenArtifacts(value)
    .replace(/（支持标签）/g, '（可用同类食材替代）')
    .replace(/支持标签/g, '可用同类食材替代')
    .replace(/^[，,；;。]+/, '')
    .replace(/[，,；;]+([。！？])/g, '$1')
    .replace(/^[并而且同时以及还也再]+\s*/, '')
    .replace(/[；;]$/, '。')
    .trim();
}

function isLowValueLine(value: string): boolean {
  const text = clean(value);
  if (SECTION_HEADINGS.has(text) || TERTIARY_HEADINGS.has(text)) return true;
  if (/^[^，。！？；：]{1,14}[：:]$/.test(text)) return true;
  if (/\.json[:：]|\.java\b|src\/main\//i.test(text)) return true;
  if ((text.match(/（/g) || []).length !== (text.match(/）/g) || []).length) return true;
  if (text.length <= 10 && !/[，。！？；、]/.test(text)) return true;
  return false;
}

function sanitizeCopyForItem(value: string, item: CookingItem, fields = cookingStatConflicts(item)): string {
  let text = stripKitchenArtifacts(value);
  if (hasRecipeJargon(text)) return '';
  if (fields.length) text = removeConflictingClaims(text, fields);
  return cleanCopy(text);
}

function isNumericOnly(value: string): boolean {
  return /^(?:饥饿值|饱食度|饱和度)\s*[：:]?\s*\d+(?:\.\d+)?\s*点?$/.test(clean(value));
}

function isMeaningful(value: string): boolean {
  return /[\u3400-\u9fffA-Za-z]{2,}/.test(value);
}

function itemHasRecipeJargon(item: CookingItem): boolean {
  return hasRecipeJargon(
    [item.summary, item.description, ...item.acquisition, ...item.notes, ...item.recipes.flatMap((r) => [...r.steps, ...r.notes])].join(
      '\n',
    ),
  );
}

export function cookingRefName(ref: CookingRef): string {
  if (ref.options?.length) {
    const names = [...new Set(ref.options.map(cookingRefName).filter(Boolean))];
    return names.join('或');
  }
  return ref.name || '';
}

function isCarrier(ref: CookingRef): boolean {
  return ref.role === 'carrier';
}

function recipeSupplies(recipe: CookingRecipe) {
  const carriers = recipe.ingredients.filter(isCarrier);
  const ingredients = recipe.ingredients.filter((ref) => !isCarrier(ref));
  if (recipe.container) carriers.push(recipe.container);
  return { ingredients, carriers };
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values.map(clean).filter(Boolean))];
}

function compactSentence(value: string, max = 96): string {
  const text = clean(value);
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const cut = Math.max(...['。', '；', '！', '？'].map((mark) => head.lastIndexOf(mark)));
  if (cut >= 32) return head.slice(0, cut + 1);
  return `${head.replace(/[，、；：,;:：]+$/, '')}…`;
}

export type CookingAcquisitionKind = 'recipe' | 'found' | 'unrecorded' | 'unavailable';

export type CookingAcquisitionView = {
  kind: CookingAcquisitionKind;
  label: string;
  title: string;
  lines: string[];
  note: string;
  summary: string;
  showCerHelp: boolean;
};

function sanitizeAcquisitionLine(line: string, item: CookingItem, fields: CookingStatField[]): string {
  let text = sanitizeCopyForItem(line, item, fields);
  if (!text && hasRecipeJargon(line)) {
    const recipe = item.recipes[0];
    if (recipe) {
      const { ingredients, carriers } = recipeSupplies(recipe);
      const supplies = ingredients.map((ref) => `${cookingRefName(ref)} ×${ref.count}`).join('、');
      const carrierText = carriers.length ? `，另备${uniqueStrings(carriers.map(cookingRefName)).join('、')}` : '';
      text = `${recipe.method}：准备${supplies}${carrierText}。`;
    } else {
      text = '具体材料与数量请在游戏内配方书核对。';
    }
  }
  return text;
}

export function presentCookingAcquisition(item: CookingItem): CookingAcquisitionView {
  const fields = cookingStatConflicts(item);
  const rawLines = uniqueStrings(item.acquisition);
  const lines = uniqueStrings(rawLines.map((line) => sanitizeAcquisitionLine(line, item, fields)));

  if (item.acquisitionStatus === 'found' && lines.length) {
    return {
      kind: 'found',
      label: '已收录获取方式',
      title: `怎么获得${item.name}`,
      lines,
      note: '',
      summary: compactSentence(lines[0]),
      showCerHelp: true,
    };
  }

  if (item.recipes.length) {
    const methods = uniqueStrings(item.recipes.map((recipe) => recipe.method));
    return {
      kind: 'recipe',
      label: '按配方制作',
      title: `如何制作${item.name}`,
      lines: [],
      note: '按下方配方备料；配方书里查不到时，记下物品名到游戏内 /cer 核对。',
      summary: `${methods.join('、')}；共 ${item.recipes.length} 种做法，见下方步骤。`,
      showCerHelp: true,
    };
  }

  if (item.acquisitionStatus === 'none') {
    const rawNote = item.acquisitionNote || rawLines[0] || '当前服务器暂无获取方式。';
    const note = sanitizeCopyForItem(rawNote, item, fields) || '当前服务器暂无获取方式。';
    return {
      kind: 'unavailable',
      label: '目前无法获得',
      title: '当前服务器暂无获取途径',
      lines: [],
      note,
      summary: '目前无法获得；这是服务器尚未开放的获取途径。',
      showCerHelp: true,
    };
  }

  return {
    kind: 'unrecorded',
    label: '暂未收录获得方法',
    title: '暂未收录获得方法',
    lines: [],
    note: '本站资料尚未收录它的做法或获取途径。没有合成表不等于绝版，请先在游戏内核对。',
    summary: '暂未收录获得方法；可在游戏内输入 /cer 搜索核对。',
    showCerHelp: true,
  };
}

function recipeActionSummary(item: CookingItem): string {
  const recipe = item.recipes[0];
  const { ingredients, carriers } = recipeSupplies(recipe);
  const prepared = ingredients.map((ref) => {
    const label = cookingRefName(ref);
    if (ref.options?.length) return `${label}（任选其一）×${ref.count}`;
    return ref.count > 1 ? `${label} ×${ref.count}` : label;
  });
  const carrierText = carriers.length ? `，另备${uniqueStrings(carriers.map(cookingRefName)).join('、')}` : '';
  const stepText = recipe.steps.length ? `；按下方 ${recipe.steps.length} 步操作` : '';
  return `${recipe.method}：准备${prepared.join('、')}${carrierText}${stepText}。`;
}

export type CookingDisplayOptions = { usedBy?: string[] };

function deriveSummary(item: CookingItem, options: CookingDisplayOptions): string {
  const usedBy = uniqueStrings(options.usedBy || []).filter((name) => name !== item.name);
  const ingredientLike = item.category === 'ingredient' || item.category === 'crop';
  if (!isKaleidoDietary(item) && ingredientLike && usedBy.length) {
    return `可用于制作：${usedBy.slice(0, 3).join('、')}${usedBy.length > 3 ? '等' : ''}。`;
  }
  if (item.recipes.length) {
    if (itemHasRecipeJargon(item)) return recipeActionSummary(item);
    const recipe = item.recipes[0];
    const { ingredients, carriers } = recipeSupplies(recipe);
    const names = uniqueStrings([...ingredients.map(cookingRefName), ...carriers.map(cookingRefName)]);
    return `${recipe.method}：备齐${names.slice(0, 4).join('、')}。`;
  }
  const acquisition = presentCookingAcquisition(item);
  if (acquisition.kind === 'found') return compactSentence(acquisition.lines[0]);
  if (acquisition.kind === 'unavailable') return '当前服务器暂无获取方式。';
  if (acquisition.kind === 'unrecorded') return '做法与获取方式暂未收录。';
  return compactSentence(acquisition.summary);
}

function chooseSummary(item: CookingItem, options: CookingDisplayOptions, fields: CookingStatField[]): string {
  const raw = clean(item.summary);
  const lines = item.description.split(/\r?\n/).map(clean).filter(Boolean);
  const truncatedLine = !lines.includes(raw) && lines.some((line) => line.startsWith(raw));
  if (
    isKaleidoDietary(item) ||
    itemHasRecipeJargon(item) ||
    isGenericKitchenCopy(raw) ||
    truncatedLine ||
    isNumericOnly(raw)
  ) {
    return deriveSummary(item, options);
  }
  const cleaned = sanitizeCopyForItem(raw, item, fields);
  if (!cleaned || !isMeaningful(cleaned) || isGenericKitchenCopy(cleaned) || isNumericOnly(cleaned)) {
    return deriveSummary(item, options);
  }
  return cleaned;
}

export type CookingNotice = {
  title: string;
  text: string;
  linkLabel: string;
  href: string;
};

export function kaleidoNotice(): CookingNotice {
  return {
    title: '本服提示',
    text: KALEIDO_FOOD_NOTICE,
    linkLabel: '查看 2026-12-06 更新公告',
    href: KALEIDO_UPDATE_PATH,
  };
}

export type CookingStatsView = {
  nutrition?: number;
  saturation?: number;
  conflictFields: CookingStatField[];
  hiddenForKaleido: boolean;
  note: string;
};

export function presentCookingStats(item: CookingItem): CookingStatsView {
  if (isKaleidoItem(item)) {
    return { conflictFields: [], hiddenForKaleido: true, note: '' };
  }
  const conflictFields = cookingStatConflicts(item);
  const nutrition = item.nutrition != null && !conflictFields.includes('nutrition') ? item.nutrition : undefined;
  const saturation = item.saturation != null && !conflictFields.includes('saturation') ? item.saturation : undefined;
  const note = conflictFields.length
    ? '恢复数值的资料存在出入，本站暂不列出冲突项；请以游戏内物品说明为准。'
    : '';
  return { nutrition, saturation, conflictFields, hiddenForKaleido: false, note };
}

function sanitizeParagraphs(item: CookingItem, summary: string, acquisition: CookingAcquisitionView, fields: CookingStatField[]) {
  const lines = item.description.split(/\r?\n/).map(clean).filter(Boolean);
  const seen = new Set<string>([clean(summary), ...acquisition.lines.map(clean)].filter(Boolean));
  const paragraphs: string[] = [];
  for (const rawLine of lines) {
    if (isLowValueLine(rawLine) || isGenericKitchenCopy(rawLine)) continue;
    const cleaned = sanitizeCopyForItem(rawLine, item, fields);
    if (!cleaned || !isMeaningful(cleaned) || isGenericKitchenCopy(cleaned) || isNumericOnly(cleaned)) continue;
    if (seen.has(clean(cleaned))) continue;
    seen.add(clean(cleaned));
    paragraphs.push(cleaned);
  }
  return paragraphs;
}

function sanitizeArchive(item: CookingItem, fields: CookingStatField[]): string[] {
  const lines = item.description.split(/\r?\n/).map(clean).filter(Boolean);
  const archive: string[] = [];
  for (const rawLine of lines) {
    if (isLowValueLine(rawLine) || isGenericKitchenCopy(rawLine)) continue;
    let cleaned = stripKitchenArtifacts(rawLine);
    if (hasRecipeJargon(cleaned)) continue;
    if (fields.length) cleaned = removeConflictingClaims(cleaned, fields);
    cleaned = cleanCopy(cleaned);
    if (!cleaned || !isMeaningful(cleaned)) continue;
    archive.push(cleaned);
  }
  return uniqueStrings(archive);
}

function sanitizeNotes(item: CookingItem, fields: CookingStatField[]): string[] {
  const notes: string[] = [];
  for (const rawNote of item.notes) {
    if (isKaleidoDietary(item) && /^食用恢复/.test(rawNote)) continue;
    const cleaned = sanitizeCopyForItem(rawNote, item, fields);
    if (!cleaned || !isMeaningful(cleaned)) continue;
    notes.push(cleaned);
  }
  return uniqueStrings(notes);
}

export function formatCookingEffect(effect: CookingEffect): string {
  const level = effect.level && effect.level > 1 ? ` ${effect.level} 级` : '';
  const seconds = effect.seconds ? ` · ${Math.round(effect.seconds)} 秒` : '';
  const chance = effect.chance != null ? ` · ${Math.round(effect.chance * 100)}% 概率` : '';
  return `${effect.name}${level}${seconds}${chance}`;
}

export type CookingQuickAnswer = {
  obtainLabel: string;
  obtain: string;
  tools: string[];
  materials: string[];
  materialsNote: string;
  steps: string[];
  stepsNote: string;
  uses: string[];
};

export type CookingItemView = {
  item: CookingItem;
  summary: string;
  usage: string[];
  archive: { label: string; lines: string[] } | null;
  notice: CookingNotice | null;
  stats: CookingStatsView;
  acquisition: CookingAcquisitionView;
  quick: CookingQuickAnswer;
  effects: CookingEffect[];
  notes: string[];
  isKaleido: boolean;
  isKaleidoDietary: boolean;
};

function isUsefulQuickUse(line: string, summary: string): boolean {
  const text = clean(line);
  if (!text || text === clean(summary)) return false;
  if (/^(?:当前服务器暂无获取方式|本站资料尚未收录|暂未收录|实际配方、|可放置为方块；)/.test(text)) return false;
  if (/^(?:饥饿值|饱和度|饱食度)\s*[：:]?\s*\d/.test(text)) return false;
  if (/^\d/.test(text) && !/效果|返还|放置|制作|用于|解除|传送/.test(text)) return false;
  if (/^(?:食用后)?(?:恢复|回复|提供|获得)?\s*\d+(?:\.\d+)?\s*点/.test(text) && !/效果|返还|放置|制作|用于|解除|传送/.test(text)) return false;
  if (!/效果|返还|放置|可用于|可用于制作|可食用|不可食用|可直接食用|可饮用|可以用于|能用于|繁殖|堆肥|燃料|交易/.test(text)) return false;
  if (text.length < 4) return false;
  return /[\u3400-\u9fff]/.test(text);
}

export function presentCookingItem(item: CookingItem, options: CookingDisplayOptions = {}): CookingItemView {
  const fields = cookingStatConflicts(item);
  const stats = presentCookingStats(item);
  const acquisition = presentCookingAcquisition(item);
  const summary = chooseSummary(item, options, fields);
  const kaleido = isKaleidoItem(item);
  const kaleidoFood = isKaleidoDietary(item);
  const notice = kaleidoFood ? kaleidoNotice() : null;
  const effects = kaleidoFood ? [] : item.effects;
  const notes = sanitizeNotes(item, fields);

  let usage: string[];
  let archive: { label: string; lines: string[] } | null = null;
  if (kaleidoFood) {
    usage = [];
    const lines = sanitizeArchive(item, fields);
    if (lines.length) archive = { label: KALEIDO_REFERENCE_PREFIX, lines };
  } else {
    usage = sanitizeParagraphs(item, summary, acquisition, fields);
  }

  const usedBy = uniqueStrings(options.usedBy || []).filter((name) => name !== item.name);
  const tools = uniqueStrings([
    ...item.recipes.map((recipe) => recipe.method),
    ...item.recipes.map((recipe) => recipe.tool && cookingRefName(recipe.tool)).filter((x): x is string => Boolean(x)),
  ]);
  const primary = item.recipes[0];
  let materials: string[] = [];
  let materialsNote = '';
  let steps: string[] = [];
  let stepsNote = '';
  if (primary) {
    const supplies = recipeSupplies(primary);
    materials = [...supplies.ingredients, ...supplies.carriers].map((ref) => {
      const label = cookingRefName(ref);
      const choice = ref.options?.length ? '（任选其一）' : '';
      return `${label}${choice} ×${ref.count}`;
    });
    if (item.recipes.length > 1) materialsNote = `共 ${item.recipes.length} 种做法，先列第 1 种的材料。`;
    if (acquisition.kind === 'found') {
      materialsNote = materialsNote ? `${materialsNote}也可按下方配方制作。` : '也可按下方配方制作。';
    }
    steps = primary.steps.map((step) => stripKitchenArtifacts(step));
    if (item.recipes.length > 1) stepsNote = `先看第 1 种做法；其余 ${item.recipes.length - 1} 种见下方。`;
  }

  const uses: string[] = [];
  if (!kaleidoFood) {
    if (effects.length) uses.push(`食用后效果：${effects.map(formatCookingEffect).join('、')}。`);
    if (usedBy.length) {
      uses.push(`可用于制作：${usedBy.slice(0, 4).join('、')}${usedBy.length > 4 ? '等' : ''}。`);
    }
    if (!primary && item.pack !== KALEIDO_PACK_ID) {
      const purpose = isGenericKitchenCopy(item.summary)
        ? undefined
        : item.summary.match(/(?:可用于|可用来|可以用于|能用来)[^。！？；\n]*/)?.[0];
      if (purpose) uses.push(`${clean(purpose).replace(/[。；;]$/, '')}。`);
    }
    for (const line of usage) {
      if (uses.length >= 3) break;
      if (!isUsefulQuickUse(line, summary)) continue;
      const text = compactSentence(line, 90);
      if (!uses.includes(text)) uses.push(text);
    }
  }

  return {
    item,
    summary,
    usage,
    archive,
    notice,
    stats,
    acquisition,
    quick: {
      obtainLabel: acquisition.label,
      obtain: acquisition.summary,
      tools,
      materials,
      materialsNote,
      steps,
      stepsNote,
      uses,
    },
    effects,
    notes,
    isKaleido: kaleido,
    isKaleidoDietary: kaleidoFood,
  };
}

export type CookingCardView = {
  summary: string;
  english: string;
  materials: string;
  recipeLabel: string;
  metaLabel: string;
  kaleidoBadge: string;
};

export function presentCookingCard(item: CookingItem, options: CookingDisplayOptions = {}): CookingCardView {
  const view = presentCookingItem(item, options);
  const primary = item.recipes[0];
  let materials = '';
  if (primary) {
    const supplies = recipeSupplies(primary);
    const names = uniqueStrings([...supplies.ingredients, ...supplies.carriers].map(cookingRefName));
    materials = names.slice(0, 2).join('、');
  }
  const metaLabel = primary
    ? `${item.recipes.length} 种做法`
    : view.acquisition.kind === 'unavailable'
      ? '目前无法获得'
      : view.acquisition.kind === 'unrecorded'
        ? '暂未收录获得方法'
        : '已收录获取方式';
  return {
    summary: view.summary
      .replace(/[；;]\s*按下方\s*\d+\s*步操作[。.]?$/, '。')
      .replace(/\s*按下方\s*\d+\s*步操作[。.]?$/, '')
      .trim(),
    english: item.english || '',
    materials,
    recipeLabel: primary ? `${item.recipes.length} 种做法` : '',
    metaLabel,
    kaleidoBadge: view.isKaleidoDietary ? '暂时没有效果' : '',
  };
}

/** Clean copy for global search results; full raw text stays available for matching. */
export function cookingSearchPreview(item: CookingItem, options: CookingDisplayOptions = {}): string {
  const card = presentCookingCard(item, options);
  const notice = isKaleidoDietary(item) ? KALEIDO_FOOD_NOTICE : '';
  let body = card.summary;
  if (card.materials && !card.materials.split('、').every((name) => body.includes(name))) {
    body += ` 主料：${card.materials}。`;
  }
  return `${notice}${body}`.replace(/\s+/g, ' ').trim();
}
