/** Fetch MC Encyclopedia recipe tables for every item in the kitchen library. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const library = JSON.parse(readFileSync('src/data/cooking-library.json', 'utf8'));
const targets = new Map();
for (const item of library.items) {
  if (item.mcmodId) targets.set(item.mcmodId, item.id);
}

const outFile = 'docs/migration/mcmod-cooking-recipes.json';
const cache = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : {};
const decode = (s) =>
  s
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n+/g, '\n')
    .trim();

function parseTable(html) {
  const rows = [];
  for (const table of html.match(/<table[^>]*class="[^"]*item-table-block[\s\S]*?<\/table>/gi) || []) {
    for (const row of table.match(/<tr>[\s\S]*?<\/tr>/gi) || []) {
      let countCell = row.match(/<td[^>]*class="[^"]*item-table-count[^"]*"[^>]*>([\s\S]*?)<\/td>/i)?.[1];
      if (!countCell) continue;
      // Tooltips contain literal HTML in attributes; remove them before parsing paragraphs.
      countCell = countCell.replace(/\sdata-original-title=(?:"[^"]*"|'[^']*')/gi, '');
      countCell = countCell.replace(/\stitle=(?:"[^"]*"|'[^']*')/gi, '');
      const remark = row.match(/<td[^>]*class="[^"]*item-table-remarks[^"]*"[^>]*>([\s\S]*?)<\/td>/i)?.[1] || '';
      const text = decode(countCell);
      const use = text.match(/\[使用:\s*([^\]]+)\]/)?.[1]?.trim() || '';
      const experience = Number(text.match(/获得经验：\s*([\d.]+)/)?.[1]) || undefined;
      const timeText = text.match(/耗时：\s*([\d.]+\s*(?:秒|分钟|刻))/)?.[1]?.trim() || undefined;
      const [before, ...rest] = countCell.split(/<p[^>]*>\s*↓\s*<\/p>/i);
      const after = rest.join(' ');
      const parseLines = (part) =>
        [...part.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
          .map((m) => decode(m[1]))
          .filter((line) => line && !/^\[使用:|^获得经验：|^耗时：/.test(line) && !/^(?:使用|消耗|产出)/.test(line))
          .map((line) => {
            const m = line.match(/^(.+?)\s*\*\s*(\d+)\s*$/);
            if (!m) return { name: line.replace(/\s*\*.*$/, ''), count: 1 };
            const rawName = m[1].trim();
            return { name: rawName.startsWith('标签:') ? rawName.replace(/^标签:\s*/, '') + '（标签）' : rawName, count: Number(m[2]) || 1 };
          });
      const ingredients = before ? parseLines(before) : [];
      const outputs = after ? parseLines(after) : [];
      if (!ingredients.length) continue;
      const cleanRemark = decode(remark).replace(/\s+/g, ' ').replace(/^编辑删除/, '').trim() || undefined;
      // Recipes that use one of the seven server cooking mods as a workstation or ingredient are valid.
      // Drop integrations that require unrelated mods such as Create.
      if (cleanRemark && /需要安装/.test(cleanRemark) && !/(?:农夫乐事|森罗厨房|森罗物语|饮酒作乐|玉米乐事|蟹农乐事|末地乐事|烧烤乐事)/.test(cleanRemark)) continue;
      rows.push({
        use, experience, time: timeText, ingredients, outputs,
        remark: cleanRemark,
      });
    }
  }
  return rows;
}

const todo = [...targets.keys()].filter((id) => !cache[id]);
let index = 0;
async function worker() {
  while (index < todo.length) {
    const id = todo[index++];
    try {
      const res = await fetch(`https://www.mcmod.cn/item/${id}.html`, { headers: { 'user-agent': 'Mozilla/5.0 CalitinaWikiBuilder/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      cache[id] = { itemId: targets.get(id), rows: parseTable(html) };
    } catch (error) {
      cache[id] = { itemId: targets.get(id), rows: [], error: String(error) };
    }
  }
}
await Promise.all(Array.from({ length: 5 }, () => worker()));
writeFileSync(outFile, JSON.stringify(cache, null, 2));
console.log(JSON.stringify({ targets: targets.size, fetched: todo.length, withRows: Object.values(cache).filter((x) => x.rows?.length).length, rows: Object.values(cache).reduce((n, x) => n + (x.rows?.length || 0), 0) }));
