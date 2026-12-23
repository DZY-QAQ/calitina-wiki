import { search, type SearchRecord } from '../lib/search';
const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const drawer = el<HTMLDialogElement>('.sheet');
const dialog = el<HTMLDialogElement>('.search');
const input = el<HTMLInputElement>('.query input');
const results = el('.results');
const listbox = el('#search-options');
const notice = el('#search-message');
const announcement = el('#search-status');
const theme = el('.theme');
const modeLabel = () =>
  theme.setAttribute(
    'aria-label',
    document.documentElement.classList.contains('night') ? '切换浅色模式' : '切换深色模式',
  );
modeLabel();
theme.onclick = () => {
  const dark = document.documentElement.classList.toggle('night');
  modeLabel();
  try {
    localStorage.setItem('theme', dark ? 'night' : 'light');
  } catch {}
};
el('.menu').onclick = () => drawer.showModal();
let index: SearchRecord[] | undefined,
  current = 0;
const matches = () => Array.from(listbox.querySelectorAll('a'));
function selectOption(links: HTMLAnchorElement[], next: number) {
  const previous = links[current];
  previous?.classList.remove('chosen');
  previous?.setAttribute('aria-selected', 'false');
  current = next;
  const active = links[current];
  active.classList.add('chosen');
  active.setAttribute('aria-selected', 'true');
  input.setAttribute('aria-activedescendant', active.id);
}
function message(text: string, hasOptions = false) {
  input.removeAttribute('aria-activedescendant');
  input.setAttribute('aria-expanded', String(hasOptions));
  listbox.hidden = !hasOptions;
  listbox.replaceChildren();
  results.scrollTop = 0;
  notice.hidden = !text;
  notice.textContent = text;
  announcement.textContent = text;
}
dialog.addEventListener('close', () => {
  if (!dialog.open) message('');
});
function list() {
  if (!index || !dialog.open) return;
  const q = input.value.trim();
  const hits = q
    ? search(index, q)
    : ['入服流程', '炖锅合成', '红石机器建造与运行规范', '/home']
        .map((q) => search(index!, q)[0])
        .filter(Boolean);
  if (!hits.length) return message('没有找到相关内容。试试更短的词，如「炖锅」或「/home」。');
  message(q ? '' : '常用入口', true);
  hits.forEach((r, i) => {
    const a = document.createElement('a'),
      title = document.createElement('b'),
      desc = document.createElement('small');
    a.id = `search-option-${i}`;
    a.tabIndex = -1;
    a.setAttribute('role', 'option');
    a.setAttribute('aria-selected', 'false');
    a.href = r.url;
    title.textContent = r.title;
    const preview = (r as SearchRecord & { preview?: string }).preview;
    if (preview) {
      desc.textContent = `${r.path} · ${preview.length > 78 ? `${preview.slice(0, 78)}…` : preview}`;
    } else {
      const at = Math.max(0, r.text.toLowerCase().indexOf(q.toLowerCase().split(/\s/)[0]) - 14);
      desc.textContent =
        r.path +
        ' · ' +
        (at ? '…' : '') +
        r.text.slice(at, at + 58) +
        (at + 58 < r.text.length ? '…' : '');
    }
    a.append(title, desc);
    listbox.append(a);
  });
  selectOption(matches(), 0);
  if (q) announcement.textContent = `“${q}”有 ${hits.length} 条搜索结果。`;
}
async function showSearch() {
  drawer.close();
  if (dialog.open) return;
  input.value = '';
  dialog.showModal();
  input.focus();
  if (!index) {
    message('正在读取搜索索引…');
    try {
      const res = await fetch(dialog.dataset.index!);
      if (!res.ok) throw Error();
      index = await res.json();
    } catch {
      message('暂时无法加载搜索。请关闭窗口，从分类中查找，或稍后重试。');
      return;
    }
  }
  list();
}
input.addEventListener('input', list);
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.key === 'Process') return;
  if (e.key === 'Escape' && dialog.open) {
    e.preventDefault();
    dialog.close();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    showSearch();
    return;
  }
  if (!dialog.open || document.activeElement !== input) return;
  const links = matches();
  if (!links.length) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    links[current].click();
  }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    selectOption(links, (current + (e.key === 'ArrowUp' ? -1 : 1) + links.length) % links.length);
    links[current].scrollIntoView({ block: 'nearest' });
  }
});
let timer: number;
function toast(text: string) {
  const status = el('.pop');
  status.textContent = text;
  status.hidden = false;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => (status.hidden = true), 2600);
}
document.addEventListener('click', async (e) => {
  const t = e.target as Element;
  if (t.closest('[data-find]')) {
    showSearch();
    return;
  }
  if (t.closest('[data-close],a') || t.tagName === 'DIALOG') {
    dialog.close();
    drawer.close();
  }
  if (t.closest('.mobile a')) el<HTMLDetailsElement>('.mobile').open = false;
  const b = t.closest<HTMLElement>('[data-copy],[data-anchor]');
  if (!b) return;
  const { anchor, copy } = b.dataset;
  const url = new URL(location.href);
  if (anchor) url.hash = anchor;
  try {
    await navigator.clipboard.writeText(copy || url.href);
    toast(anchor ? '章节链接已复制' : b.querySelector('span') ? '模板已复制，请替换参数' : '指令已复制');
  } catch {
    if (anchor) {
      location.hash = anchor;
      toast('请复制地址栏中的章节链接');
    } else {
      const code = b.closest('.row')?.querySelector('code');
      if (code) window.getSelection()?.selectAllChildren(code);
      toast('请选中指令手动复制');
    }
  }
});
const headings = Array.from(document.querySelectorAll<HTMLElement>('article :is(h2,h3)[id]'));
const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.chapters a'));
let previous = -1;
function track() {
  if (!links.length) return;
  let i = Math.max(
    0,
    headings.findLastIndex((h) => h.getBoundingClientRect().top < 125),
  );
  if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2)
    i = headings.length - 1;
  if (i === previous) return;
  previous = i;
  for (const a of links) a.classList.toggle('active', a.hash === '#' + headings[i]?.id);
  const a = links[i],
    parent = a?.parentElement;
  if (
    parent &&
    a &&
    (a.offsetTop < parent.scrollTop ||
      a.offsetTop + a.offsetHeight > parent.scrollTop + parent.clientHeight)
  )
    parent.scrollTop = a.offsetTop - parent.clientHeight / 2;
}
addEventListener('scroll', track, { passive: true });
track();
