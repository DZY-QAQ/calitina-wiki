const root = document.querySelector<HTMLElement>('[data-kitchen]');
if (root) {
  const inputs = {
    search: root.querySelector<HTMLInputElement>('[data-kitchen-search]')!,
    clear: root.querySelector<HTMLButtonElement>('[data-kitchen-clear]')!,
    count: root.querySelector<HTMLElement>('[data-kitchen-count]')!,
    sort: root.querySelector<HTMLSelectElement>('[data-kitchen-sort]')!,
    cards: root.querySelector<HTMLElement>('[data-kitchen-cards]')!,
    empty: root.querySelector<HTMLElement>('[data-kitchen-empty]')!,
    more: root.querySelector<HTMLButtonElement>('[data-kitchen-more]')!,
    resetButtons: Array.from(root.querySelectorAll<HTMLButtonElement>('[data-kitchen-reset], [data-kitchen-reset-bar]')),
    resetBar: root.querySelector<HTMLButtonElement>('[data-kitchen-reset-bar]')!,
    catButtons: Array.from(root.querySelectorAll<HTMLButtonElement>('[data-kitchen-cat]')),
    packButtons: Array.from(root.querySelectorAll<HTMLButtonElement>('[data-kitchen-pack]')),
    exampleLinks: Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-kitchen-example]')),
    resultBar: root.querySelector<HTMLElement>('.kitchenResultBar')!,
  };
  const cards = Array.from(inputs.cards.querySelectorAll<HTMLAnchorElement>('.dishCard')).map((el, index) => ({
    el,
    index,
    category: el.dataset.category || '',
    pack: el.dataset.pack || '',
    name: el.dataset.name || '',
    nameSearch: normalize(el.dataset.name || ''),
    recipes: Number(el.dataset.recipes) || 0,
    search: normalize(el.dataset.search || ''),
  }));
  const pageSize = 24;
  const totalRecipes = cards.reduce((sum, card) => sum + card.recipes, 0);
  const validCategories = new Set(inputs.catButtons.map((button) => button.dataset.kitchenCat || 'all'));
  const validPacks = new Set(inputs.packButtons.map((button) => button.dataset.kitchenPack || 'all'));
  const state = {
    q: '',
    category: 'all',
    pack: 'all',
    sort: 'default',
    limit: pageSize,
  };

  function normalize(value: string): string {
    return value.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    state.q = params.get('q') || '';
    const category = params.get('cat') || 'all';
    const pack = params.get('pack') || 'all';
    const sort = params.get('sort') || 'default';
    state.category = validCategories.has(category) ? category : 'all';
    state.pack = validPacks.has(pack) ? pack : 'all';
    state.sort = ['default', 'name', 'recipes'].includes(sort) ? sort : 'default';
    state.limit = pageSize;
    inputs.search.value = state.q;
    inputs.sort.value = state.sort;
  }

  function writeUrl() {
    const params = new URLSearchParams(location.search);
    const values: [string, string, string][] = [
      ['q', state.q.trim(), ''],
      ['cat', state.category, 'all'],
      ['pack', state.pack, 'all'],
      ['sort', state.sort, 'default'],
    ];
    for (const [key, value, fallback] of values) {
      if (value && value !== fallback) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? `?${query}` : '') + location.hash);
  }

  function apply(updateUrl = true) {
    const phrase = normalize(state.q);
    const terms = phrase ? phrase.split(' ') : [];
    const filtered = cards.filter((card) => {
      if (state.category !== 'all' && card.category !== state.category) return false;
      if (state.pack !== 'all' && card.pack !== state.pack) return false;
      return terms.every((term) => card.search.includes(term));
    });

    filtered.sort((a, b) => {
      if (state.sort === 'name') return a.name.localeCompare(b.name, 'zh-CN') || a.index - b.index;
      if (state.sort === 'recipes') return b.recipes - a.recipes || a.name.localeCompare(b.name, 'zh-CN');
      if (terms.length) {
        const score = (card: (typeof cards)[number]) => {
          if (card.nameSearch === phrase) return 120;
          if (card.nameSearch.startsWith(phrase)) return 80;
          if (card.nameSearch.includes(phrase)) return 60;
          return terms.reduce((value, term) => value + (card.nameSearch.includes(term) ? 12 : 0), 0);
        };
        return score(b) - score(a) || a.index - b.index;
      }
      return a.index - b.index;
    });

    for (const card of cards) card.el.hidden = true;
    const visible = filtered.slice(0, state.limit);
    for (const card of visible) {
      card.el.hidden = false;
      inputs.cards.append(card.el);
    }

    for (const button of inputs.catButtons) {
      const active = (button.dataset.kitchenCat || 'all') === state.category;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    for (const button of inputs.packButtons) {
      const active = (button.dataset.kitchenPack || 'all') === state.pack;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }

    inputs.clear.hidden = !state.q;
    inputs.resetBar.hidden = !(state.q.trim() || state.category !== 'all' || state.pack !== 'all' || state.sort !== 'default');
    inputs.empty.hidden = filtered.length > 0;
    inputs.more.hidden = filtered.length <= state.limit;
    if (!inputs.more.hidden) inputs.more.textContent = `加载更多物品（还有 ${filtered.length - state.limit} 件）`;
    if (filtered.length === cards.length) {
      inputs.count.textContent = `共 ${cards.length} 件物品 · ${totalRecipes} 条做法`;
    } else if (filtered.length > state.limit) {
      inputs.count.textContent = `筛选到 ${filtered.length} 件物品，当前显示 ${state.limit} 件`;
    } else {
      inputs.count.textContent = `筛选到 ${filtered.length} 件物品`;
    }
    if (!filtered.length) {
      inputs.empty.querySelector('p')!.textContent = state.q.trim()
        ? `没有同时匹配“${state.q.trim()}”与当前筛选条件的物品。试试更短的关键词，或清除一个筛选条件。`
        : '这个分类与主题组合下暂时没有物品，换一个筛选条件再看看。';
    }
    if (updateUrl) writeUrl();
  }

  let composing = false;
  let timer: number | undefined;
  const queueApply = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      state.q = inputs.search.value;
      state.limit = pageSize;
      apply();
    }, 70);
  };
  inputs.search.addEventListener('compositionstart', () => (composing = true));
  inputs.search.addEventListener('compositionend', () => {
    composing = false;
    queueApply();
  });
  inputs.search.addEventListener('input', () => {
    if (!composing) queueApply();
  });
  inputs.search.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && inputs.search.value) {
      inputs.search.value = '';
      queueApply();
    }
  });
  inputs.clear.addEventListener('click', () => {
    inputs.search.value = '';
    state.q = '';
    state.limit = pageSize;
    apply();
    inputs.search.focus();
  });
  inputs.catButtons.forEach((button) =>
    button.addEventListener('click', () => {
      state.category = button.dataset.kitchenCat || 'all';
      state.limit = pageSize;
      apply();
    }),
  );
  inputs.packButtons.forEach((button) =>
    button.addEventListener('click', () => {
      state.pack = button.dataset.kitchenPack || 'all';
      state.limit = pageSize;
      apply();
    }),
  );
  inputs.sort.addEventListener('change', () => {
    state.sort = inputs.sort.value;
    state.limit = pageSize;
    apply();
  });
  inputs.more.addEventListener('click', () => {
    state.limit += pageSize;
    apply(false);
  });
  inputs.exampleLinks.forEach((example) =>
    example.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      state.q = example.dataset.kitchenExample || '';
      state.limit = pageSize;
      inputs.search.value = state.q;
      apply();
      inputs.search.focus({ preventScroll: true });
      inputs.resultBar.scrollIntoView({ block: 'start' });
    }),
  );
  inputs.resetButtons.forEach((button) =>
    button.addEventListener('click', () => {
      state.q = '';
      state.category = 'all';
      state.pack = 'all';
      state.sort = 'default';
      state.limit = pageSize;
      inputs.search.value = '';
      inputs.sort.value = 'default';
      apply();
      inputs.search.focus();
    }),
  );
  addEventListener('popstate', () => {
    readUrl();
    apply(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    if (/^(?:INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
    event.preventDefault();
    inputs.search.focus();
  });

  readUrl();
  apply(false);
}
