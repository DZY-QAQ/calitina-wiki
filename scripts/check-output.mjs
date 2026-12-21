import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const recipePage = /(?:^|\/)(?:[\w-]+-)?recipes?(?:-[\w-]+)?(?:\.html)?(?:\/|$)/i;
const preview = /\blocalhost\b|\b127\.0\.0\.1\b|\[::1\]|[?&](?:amp;)?(?:key|token|access_token)=|\bpreview[_-]?(?:key|token)\b/i;

function decodeAttribute(value) {
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
  return value.replace(/&(amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi, (_, name) => {
    if (!name.startsWith('#')) return entities[name.toLowerCase()];
    const n = Number(name.slice(1).replace(/^x/i, '0x'));
    return n <= 0x10ffff ? String.fromCodePoint(n) : '\ufffd';
  });
}

// Read start tags only. Quoted attribute values may contain whitespace, > or HTML examples.
function parsePage(html) {
  const ids = new Set();
  const links = [];
  const tags = /<!--[\s\S]*?-->|<([a-z][\w:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
  const attrs = /\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  const markup = html.replace(/(<(script|style|textarea|title)\b[^>]*>)[\s\S]*?<\/\2\s*>/gi, '$1');
  for (const [, tag, attributes] of markup.matchAll(tags)) {
    if (!tag) continue;
    for (const [, key, double, single, plain] of attributes.matchAll(attrs)) {
      const name = key.toLowerCase();
      const value = decodeAttribute(double ?? single ?? plain);
      if (name === 'id' || (name === 'name' && tag.toLowerCase() === 'a')) ids.add(value);
      if (name === 'href' || name === 'src') links.push(value);
    }
  }
  return { ids, links };
}

/** Check a static output tree without serving it or fetching remote URLs. @returns {string[]} */
export function checkOutput(dir, base = '/') {
  const errors = [];
  const root = new URL(`/${base.split('/').filter(Boolean).join('/')}`, 'https://wiki.invalid');
  if (!root.pathname.endsWith('/')) root.pathname += '/';
  const files = new Set();
  const pages = new Map();
  const previewFiles = new Set();
  let search;

  // Inventory first so forward references and file name casing work on every platform.
  try {
    for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const path = join(entry.parentPath, entry.name);
      const file = relative(dir, path).split(sep).join('/');
      files.add(file);
      if (!/\.(?:html|json|m?js|css|svg|txt|xml)$/i.test(file)) continue;
      const text = readFileSync(path, 'utf8');
      if (preview.test(text)) previewFiles.add(file);
      if (file === 'search.json') search = text;
      if (/\.html$/i.test(file)) {
        if (recipePage.test(file)) errors.push(`${file}: standalone recipe page`);
        pages.set(file, parsePage(text));
      }
    }
  } catch (error) {
    return [`${dir}: ${error.message}`];
  }

  function checkLink(source, from, raw) {
    const link = raw.trim();
    // HTML entities and JSON escapes can hide keys in the raw text. Never echo them.
    if (preview.test(link)) {
      previewFiles.add(source);
      return;
    }
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(link)) return;
    let path, anchor;
    try {
      const url = new URL(link, from);
      if (url.origin !== root.origin) return;
      if (url.pathname === root.pathname.slice(0, -1)) url.pathname += '/';
      if (!url.pathname.startsWith(root.pathname)) {
        errors.push(`${source}: outside ${root.pathname}: ${link}`);
        return;
      }
      path = decodeURIComponent(url.pathname.slice(root.pathname.length));
      anchor = decodeURIComponent(url.hash.slice(1));
    } catch {
      errors.push(`${source}: invalid URL: ${link}`);
      return;
    }

    // Resolve only against the inventory, never open a user-supplied path.
    const directory = path && !path.endsWith('/') ? `${path}/` : path;
    const file = files.has(path) ? path : `${directory}index.html`;
    if (recipePage.test(path) && (!files.has(path) || pages.has(path))) {
      errors.push(`${source}: standalone recipe link: ${link}`);
    } else if (!files.has(file)) {
      errors.push(`${source}: missing file: ${link}`);
    } else if (source === 'search.json' && !pages.has(file)) {
      errors.push(`${source}: not an HTML page: ${link}`);
    } else if (anchor && pages.has(file) && !pages.get(file).ids.has(anchor)) {
      errors.push(`${source}: missing anchor: ${link}`);
    }
  }

  if (!pages.size) errors.push('No HTML pages found');
  for (const [file, page] of pages) {
    const from = new URL(file.split('/').map(encodeURIComponent).join('/'), root);
    for (const link of page.links) checkLink(file, from, link);
  }
  if (search === undefined) {
    errors.push('search.json: missing file');
  } else {
    try {
      const records = JSON.parse(search);
      if (!Array.isArray(records)) errors.push('search.json: expected an array');
      else records.forEach((record, i) => {
        if (typeof record?.url !== 'string') errors.push(`search.json: expected string url at [${i}]`);
        else checkLink('search.json', root, record.url);
      });
    } catch {
      errors.push('search.json: invalid JSON');
    }
  }
  for (const file of previewFiles) errors.push(`${file}: localhost or preview key/token in published output`);
  return errors;
}

if (import.meta.main) {
  const errors = checkOutput('dist', process.env.BASE_PATH || '/');
  for (const error of errors) console.error(error);
  if (errors.length) process.exitCode = 1;
}
