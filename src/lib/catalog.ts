import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { updates } from '../data/updates.ts';
import { parse } from 'yaml';
import { marked } from 'marked';
import type { SearchRecord } from './search.ts';
import { loadCookingLibrary, searchableCookingText, usedByCookingItems, type CookingLibrary } from './cooking.ts';
import { cookingSearchPreview } from './cooking-display.ts';

export type Category = { id: string; title: string; summary: string };
export type Command = {
  id: string;
  syntax: string;
  description: string;
  channel: string;
  sourceId: string;
  parameterHelp?: string;
  optionalArgument?: string;
  permission?: string;
};
export type Section = {
  id: string;
  title: string;
  level: number;
  html: string;
  text: string;
  aliases: string[];
  commandIds: string[];
};
export type Article = {
  slug: string;
  category: string;
  topic?: string;
  title: string;
  summary: string;
  order: number;
  icon: string;
  aliases: string[];
  english?: string;
  scope?: string;
  sources: { name: string; url: string }[];
  sectionAliases?: Record<string, string[]>;
  intro: string;
  sections: Section[];
};
export type Catalog = { categories: Category[]; articles: Article[]; commands: Command[]; cooking: CookingLibrary };
export function sitePath(path: string, base = '/') {
  return path.startsWith('/') ? base.replace(/\/$/, '') + path : path;
}
const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const plain = (html: string) =>
  html
    .replace(/<img [^>]*alt="([^"]*)"[^>]*>/gi, '$1')
    .replace(
      /<\/?(?:p|br|hr|div|section|article|h[1-6]|ul|ol|li|dl|dt|dd|blockquote|pre|table|tr|th|td|figure|figcaption)\b[^>]*>/gi,
      ' ',
    )
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
const render = (s: string, base: string) =>
  marked
    .parse(s, { async: false })
    .replace(/(href|src)="(\/[^"\s]*)"/g, (_, attr, url) => `${attr}="${sitePath(url, base)}"`);
export function loadCatalog(root: string, base = '/'): Catalog {
  const read = (file: string) =>
    readFileSync(join(root, file), 'utf8')
      .replace(/^\uFEFF/, '')
      .replace(/\r\n/g, '\n');
  const json = (file: string) => JSON.parse(read('src/data/' + file + '.json'));
  const categories: Category[] = json('categories'),
    commands: Command[] = json('commands');
  const ingredients = json('cooking-pot')
    .cells.map((c: { name: string }) => c.name)
    .join(' ');
  const order = categories.map((c) => c.id);
  if (new Set(order).size !== order.length || order.some((id) => !validId.test(id)))
    throw Error('categories.json: 分类标识无效或重复');
  const byId = new Map(commands.map((c) => [c.id, c]));
  if (byId.size !== commands.length) throw Error('commands.json: 重复指令 ID');
  const slugs = new Set<string>();
  const dir = 'src/content/wiki';
  const articles = readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const fail = (msg: string): never => {
        throw Error(`${file}: ${msg}`);
      };
      const match =
        read(join(dir, file)).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? fail('缺少 YAML');
      const a: Article = parse(match[1]);
      const body = match[2];
      if (!validId.test(a.slug) || slugs.has(a.slug)) fail(`条目标识无效或重复 ${a.slug}`);
      slugs.add(a.slug);
      if (!order.includes(a.category)) fail(`未知分类 ${a.category}`);
      if (
        !a.title ||
        !a.summary ||
        !Number.isFinite(a.order) ||
        !a.sources?.length ||
        a.sources.some((s) => !s.name || !/^https?:\/\//.test(s.url))
      )
        fail('请核对标题、摘要、顺序及来源');
      a.aliases ??= [];
      a.icon ??= `java-${a.category}`;
      for (const src of [
        `/media/vanilla/${a.icon}.png`,
        ...Array.from(body.matchAll(/!\[.*?\]\((\/[^)]+)\)/g), (m) => m[1]),
      ]) {
        if (!existsSync(join(root, 'public', src))) fail(`缺图 ${src}`);
      }
      const headers = [...body.matchAll(/^(#{2,3}) (.+?) \{#([a-z0-9-]+)\} *$/gm)];
      if (!headers.length || headers.length !== (body.match(/^#+ /gm) ?? []).length)
        fail('请使用 ## 标题 {#stable-id}');
      const ids = new Set<string>();
      a.intro = render(body.slice(0, headers[0].index), base);
      a.sections = headers.map(([line, level, title, id], i) => {
        if (ids.has(id) || !validId.test(id)) fail(`章节标识重复或无效 ${id}`);
        ids.add(id);
        const raw = body.slice(headers[i].index! + line.length, headers[i + 1]?.index).trim();
        const commandIds: string[] = [];
        const html = raw
          .split(/^(::(?:command|example)\[[\w-]+\])$/gm)
          .map((part, j) => {
            if (j % 2 === 0) return render(part, base);
            if (part === '::example[cooking-pot]') return part;
            const key = part.slice(10, -1);
            if (!byId.has(key) || !part.startsWith('::command[')) fail(`未知内容引用 ${part}`);
            commandIds.push(key);
            return part;
          })
          .join('');
        const text = plain(
          html
            .replace(
              /::command\[([\w-]+)\]/g,
              (_, k) => {
                const cmd = byId.get(k)!;
                return ` ${cmd.syntax} ${cmd.description} ${cmd.permission ?? ''} `;
              },
            )
            .replace('::example[cooking-pot]', ingredients),
        );
        return {
          id,
          title: title.replaceAll('`', ''),
          level: level.length,
          html,
          text,
          aliases: a.sectionAliases?.[id] ?? [],
          commandIds,
        };
      });
      return a;
    });
  articles.sort(
    (a, b) =>
      order.indexOf(a.category) - order.indexOf(b.category) ||
      a.order - b.order ||
      a.slug.localeCompare(b.slug),
  );
  return { categories, commands, articles, cooking: loadCookingLibrary(root) };
}
export function buildIndex(catalog: Catalog, base = '/'): SearchRecord[] {
  const { articles, categories, commands } = catalog;
  const rows: SearchRecord[] = [];
  const cookingGuides = articles.filter((a) => a.topic === 'cooking');
  const topicTitle = '厨房与料理';
  if (cookingGuides.length) {
    rows.push({
      url: sitePath('/topic/cooking/', base),
      title: topicTitle,
      path: categories.find((c) => c.id === cookingGuides[0].category)!.title,
      aliases: ['厨房', '料理', '烹饪', '厨房专题', '料理专题', '七项料理指南'],
      text: cookingGuides.map((a) => a.title).join('、'),
      commands: [],
    });
  }
  for (const a of articles) {
    const url = sitePath(`/wiki/${a.slug}/`, base),
      cat = categories.find((c) => c.id === a.category)!.title;
    const path = a.topic === 'cooking' ? `${cat} · ${topicTitle}` : cat;
    rows.push({
      url,
      title: a.title,
      path,
      text: [a.summary, plain(a.intro)].filter(Boolean).join(' · '),
      aliases: a.aliases,
      commands: [],
    });
    for (const s of a.sections) {
      const syntax = s.commandIds.map((id) => commands.find((c) => c.id === id)!.syntax);
      rows.push({
        url: url + '#' + s.id,
        path: `${path} · ${a.title}`,
        title: s.title,
        text: s.text,
        aliases: s.aliases,
        commands: syntax,
      });
    }
  }
  for (const item of catalog.cooking.items) {
    const row: SearchRecord & { preview?: string } = {
      url: sitePath(`/cooking/item/${item.slug}/`, base),
      title: item.name,
      path: `特色内容 · 厨房与料理 · ${item.categoryLabel}`,
      aliases: [item.english, item.id, item.packName, item.categoryLabel, item.sourceCategory, ...item.aliases].filter(
        (x, i, arr): x is string => Boolean(x) && arr.indexOf(x) === i,
      ),
      commands: [],
      text: searchableCookingText(item),
      preview: cookingSearchPreview(item, { usedBy: usedByCookingItems(catalog.cooking, item).map((entry) => entry.name) }),
    };
    rows.push(row);
  }
  rows.push({
    url: sitePath('/updates/', base), title: '服务器更新日志', path: '服务器',
    aliases: ['更新日志', '更新公告', '服务器更新'], text: updates.map(u => u.title).join(' '), commands: [],
  });
  for (const u of updates) {
    const [year, month, day] = u.date.split('-');
    rows.push({
      url: sitePath('/updates/#v' + u.date, base), title: u.date + ' · ' + u.title,
      path: '服务器更新日志', aliases: [u.date, [year.slice(2), Number(month), Number(day)].join('.')],
      text: [...u.changes.map(c => c.label + ' ' + c.text), u.tip?.title, u.tip?.text].join(' '), commands: [],
    });
  }
  return rows;
}
