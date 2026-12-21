import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkOutput } from '../scripts/check-output.mjs';

function fixture(t: TestContext, files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'wiki-output-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'dist');
  for (const [name, content] of Object.entries(files)) {
    const file = join(dir, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return dir;
}

for (const base of ['/', '/server/']) {
  test(`resolves directory, file, asset and fragment URLs under ${base}`, t => {
    const dir = fixture(t, {
      'index.html': `<a href="${base}wiki/farm/#cooking-pot">攻略</a>
        <a href="about.html?q=1&amp;b=2#%E7%AB%A0">章</a><link href="${base}site.css">
        <script src="app.js"></script><a href="${base}search.json">索引</a>`,
      'wiki/farm/index.html': `<h2 id='cooking-pot'>/fd recipe</h2>
        <a href="#cooking-pot"></a><a href=""></a><a href="#"></a><a href="?q=1"></a>
        <img src="../../media/a%20b.png?v=1"><a href='../../about.html#章'></a>`,
      'about.html': `<h2 ID=章></h2><a HREF = '#章'></a><a href=""></a>
        <a href='wiki/farm/index.html#cooking-pot'></a><a href="./"></a>`,
      'site.css': '', 'app.js': '', 'media/a b.png': '',
      'search.json': JSON.stringify([{ url: `${base}wiki/farm/#cooking-pot` }, { url: 'about.html#章' }]),
    });
    assert.deepEqual(checkOutput(dir, base), []);
  });
}

test('ignores external links, non-HTTP schemes and HTML lookalikes', t => {
  const dir = fixture(t, {
    'index.html': `<a href="https://example.org/recipes/#external"></a><img src="//cdn.example.org/x">
      <a href="mailto:a@example.org"></a><img src="data:image/png;base64,YQ==">
      <a data-href="/missing/" title="href='/missing' >"></a><!-- <img src="bad"> -->
      <script>const example = '<a href="bad">'</script>`,
    'search.json': '[{"url":"https://example.org/guide"}]',
  });
  assert.deepEqual(checkOutput(dir), []);
});

test('reports missing and malformed targets against their own source, not any matching ID', t => {
  const dir = fixture(t, {
    'index.html': `<p id="other"></p><a href="#absent"></a><a href="guide.html#other"></a>
      <a href="not-found.html"></a><img src='missing.png?size=1'><script src=missing.js></script>
      <link href="missing.css"><a href="%zz"></a>`,
    'guide.html': '<a href="#nested"></a>',
    'search.json': '[{"url":"guide.html#gone"},{"url":"/unknown/"}]',
  });
  const errors = checkOutput(dir);
  for (const target of ['#absent', 'guide.html#other', 'not-found.html', 'missing.png', 'missing.js', 'missing.css', '%zz']) {
    assert.ok(errors.some(e => e.includes('index.html') && e.includes(target)), target);
  }
  assert.ok(errors.some(e => e.includes('guide.html') && e.includes('#nested')));
  for (const target of ['#gone', '/unknown/']) {
    assert.ok(errors.some(e => e.includes('search.json') && e.includes(target)), target);
  }
});

test('does not silently rebase root links, escaped paths or similar prefixes', t => {
  const dir = fixture(t, {
    'index.html': '<a href="/guide.html"></a><img src="../asset.png"><a href="/server2/"></a>',
    'guide.html': '', 'asset.png': '', 'search.json': '[{"url":"/guide.html"}]',
  });
  const errors = checkOutput(dir, '/server/');
  for (const target of ['/guide.html', '../asset.png', '/server2/']) {
    assert.ok(errors.some(e => e.includes('index.html') && e.includes(target)), target);
  }
  assert.ok(errors.some(e => e.includes('search.json') && e.includes('/guide.html')));
});

test('requires a readable search.json array with a string URL on each record', t => {
  for (const value of [undefined, '{', '{}', '[null]', '[{}]', '[{"url":12}]']) {
    const dir = fixture(t, { 'index.html': '', ...(value === undefined ? {} : { 'search.json': value }) });
    assert.ok(checkOutput(dir).some(e => e.includes('search.json')), String(value));
  }
});

test('rejects standalone recipe pages even when unlinked, plus links and index records', t => {
  const dir = fixture(t, {
    'index.html': '<a href="/recipes/crafting/">配方</a>',
    'recipes/crafting/index.html': '', 'wiki/stonecutter-recipes.html': '',
    'search.json': '[{"url":"/recipes/crafting/"}]',
  });
  const errors = checkOutput(dir);
  for (const source of ['index.html:', 'recipes/crafting/index.html', 'wiki/stonecutter-recipes.html', 'search.json']) {
    assert.ok(errors.some(e => e.startsWith(source) && /recipe/i.test(e)), source);
  }
});

test('flags loopback and preview credentials in published text without printing their values', t => {
  const dir = fixture(t, {
    'index.html': '<img src="http://localhost:3000/preview?key=secret-value">',
    'bundle.js': 'const link = "http://127.0.0.1:8080/";',
    'search.json': '[{"url":"/","text":"?key=secret-value"}]',
  });
  const errors = checkOutput(dir);
  for (const file of ['index.html', 'bundle.js', 'search.json']) {
    assert.ok(errors.some(e => e.startsWith(file)), file);
  }
  assert.doesNotMatch(errors.join('\n'), /secret-value/);
});

test('checks decoded links and does not leak encoded preview keys in diagnostics', t => {
  const dir = fixture(t, {
    'index.html': '<a href="/&#63;key=hidden-value"></a>',
    'search.json': '[{"url":"/\\u003fkey=hidden-value"}]',
  });
  const errors = checkOutput(dir);
  for (const file of ['index.html', 'search.json']) {
    assert.ok(errors.some(e => e.startsWith(file) && /key/.test(e)), file);
  }
  assert.doesNotMatch(errors.join('\n'), /hidden-value/);
});

test('CLI reads dist relative to cwd, uses BASE_PATH and returns nonzero on failure', t => {
  const dir = fixture(t, { 'index.html': '<a href="/server/#ok" id="ok"></a>', 'search.json': '[]' });
  const cli = fileURLToPath(new URL('../scripts/check-output.mjs', import.meta.url));
  const run = (base: string) => spawnSync(process.execPath, [cli], {
    cwd: dirname(dir), env: { ...process.env, BASE_PATH: base }, encoding: 'utf8',
  });
  const good = run('/server/');
  assert.equal(good.status, 0, good.stderr);
  const bad = run('');
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /index\.html.*\/server\//);
});
