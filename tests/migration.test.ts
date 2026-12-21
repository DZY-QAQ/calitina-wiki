import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, cpSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { loadCatalog, buildIndex } from '../src/lib/catalog.ts';
const data = loadCatalog('.');
const rows: { sourceId: string; location: string; targets: string[]; status: string }[] = JSON.parse(
  readFileSync('docs/migration/ledger.json', 'utf8'),
);
test('21 migrated source pages resolve to real sections, 3 explicitly deferred', () => {
  const valid = new Set([
    '/',
    '/category/features/',
    '/topic/cooking/',
    ...buildIndex(data).map((r) => r.url),
  ]);
  assert.equal(new Set(rows.filter((r) => r.status === 'verified').map((r) => r.sourceId)).size, 21);
  assert.ok(rows.some((r) => r.sourceId === '1Ol0tW3MpuSIpdJ3kRXuFm'));
  assert.deepEqual(
    rows
      .filter((r) => r.status === 'deferred')
      .map((r) => r.sourceId)
      .sort(),
    ['3zpeOlG4KInJnyU0SvPwCF', 'Op1lFRG3j4PjDxMSc42BZ5', 'rypyaI0X8tiNBqlzKABeqy'],
  );
  for (const row of rows) {
    assert.notEqual(row.status, 'blocked');
    assert.equal(row.status === 'verified', row.targets.length > 0);
    for (const url of row.targets) assert.ok(valid.has(url), row.location + ' ' + url);
  }
  const docs = buildIndex(data)
    .map((r) => r.text)
    .join('\n');
  for (const key of [
    '1093799569',
    '≤ 3',
    '50,000',
    '2/3',
    '/cer search',
    '/cer',
    '/bot list',
    '/player list',
    '26.33',
    '26.1.2',
    '26.2',
    'IMBlocker',
    '±50%',
    '15 天',
    '50 小时',
  ])
    assert.ok(docs.includes(key), key);
  assert.doesNotMatch(docs, /\/fd\b|\/ce item browser|新增物品配方|工作台配方|切石机配方/);
});
test('new article requires Markdown only; invalid inputs name the source', () => {
  const root = mkdtempSync(join(tmpdir(), 'wiki-check-'));
  try {
    cpSync('src/data', join(root, 'src/data'), { recursive: true });
    cpSync('public/media/vanilla', join(root, 'public/media/vanilla'), { recursive: true });
    const dir = join(root, 'src/content/wiki');
    mkdirSync(dir, { recursive: true });
    const source = readFileSync('src/content/wiki/start/join.md', 'utf8').replace(
      'slug: join',
      'slug: demo',
    );
    const file = join(dir, 'example.md');
    writeFileSync(file, source);
    assert.ok(buildIndex(loadCatalog(root)).some((r) => r.url === '/wiki/demo/#connect'));
    for (const altered of [
      source + '\n## 新章节 {#connect}\n',
      source.replace('category: start', 'category: no-such-category'),
      source.replace('java-start', 'java-absent'),
    ]) {
      writeFileSync(file, altered);
      assert.throws(() => loadCatalog(root), /example\.md/);
    }
    writeFileSync(file, source);
    writeFileSync(join(dir, 'duplicate.md'), source);
    assert.throws(() => loadCatalog(root), /重复/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
