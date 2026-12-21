import assert from 'node:assert/strict';
import test from 'node:test';
import { search, type SearchRecord } from '../src/lib/search.ts';

function section(url: string, title: string, fields: Partial<SearchRecord> = {}): SearchRecord {
  return { url, title, path: '', aliases: [], commands: [], text: '', ...fields };
}

const cooking = [
  section('/wiki/kitchen/#fish', '用炒锅做红烧鱼'),
  section('/wiki/farm/#cooking-pot', '炖锅合成与煮汤'),
  section('/wiki/drinks/#beer', '啤酒发酵：原料与温度'),
  section('/wiki/crab/#trap', '准备捕蟹笼和饵料'),
  section('/wiki/end/#egg', '本服调整：香煎龙蛋'),
  section('/wiki/corn/#kernels', '分清玉米、玉米粒和玉米芯'),
  section('/wiki/grill/#turn', '烤架加热与翻面'),
];

for (const [query, expectedSection] of [
  ['红烧鱼', '/wiki/kitchen/#fish'],
  ['炖锅合成', '/wiki/farm/#cooking-pot'],
  ['厨锅合成', '/wiki/farm/#cooking-pot'],
  ['啤酒 发酵', '/wiki/drinks/#beer'],
  ['捕蟹笼', '/wiki/crab/#trap'],
  ['香煎龙蛋', '/wiki/end/#egg'],
  ['玉米粒', '/wiki/corn/#kernels'],
  ['烤架 翻面', '/wiki/grill/#turn'],
] as const) {
  test(`${query} ranks the relevant section above incidental mentions`, () => {
    const mentions = [1, 2, 3].map(id => section(`#${id}`, '相关条目', { text: query }));
    const hits = search([...mentions, ...cooking], query);
    assert.ok(hits.slice(0, 3).some(hit => hit.url === expectedSection));
  });
}

test('only a complete command outranks an exact title or alias', () => {
  const help = section('#help', '/fd', { aliases: ['/fd recipe'] });
  const recipe = section('#recipe', '查配方', { commands: ['/FD　 Recipe'] });
  const menu = section('#menu', '菜单', { commands: ['/fd'] });
  assert.deepEqual(search([help, recipe, menu], '/fd'), [menu, help, recipe]);
  assert.deepEqual(search([help, menu, recipe], ' ／ＦＤ　 ＲＥＣＩＰＥ '), [recipe, help]);
});

test('exact titles and aliases precede partial keywords, then body text', () => {
  const body = section('#body', '常见问题', { text: 'ＪＡＶＡ 版' });
  const partial = section('#partial', '客户端', { aliases: ['Java 版'] });
  const title = section('#title', 'Java');
  const alias = section('#alias', '电脑版', { aliases: ['ＪＡＶＡ'] });
  assert.deepEqual(search([body, partial, title, alias], 'java'), [title, alias, partial, body]);
});

test('all words must match one section, but can span fields in any order', () => {
  const pot = section('#pot', '炖锅', {
    path: '特色内容 / 农夫乐事', aliases: ['煮汤'], text: '材料包括红砖。',
  });
  const other = section('#other', '红砖', { text: '烧制黏土' });
  assert.deepEqual(search([other, pot], '红砖　 农夫\t煮汤 厨锅'), [pot]);
  assert.deepEqual(search([other, pot], '炖锅 黏土'), []);
  assert.deepEqual(search([pot], '炖锅红砖'), []);
});

test('砧板 and 切菜板 remain distinct even when the guides cross-reference each other', () => {
  const kitchen = section('#kitchen', '备菜：砧板与石磨', { text: '不是农夫的切菜板。' });
  const farm = section('#farm', '切菜板怎么用', { text: '不是森罗的砧板。' });
  assert.equal(search([farm, kitchen], '砧板')[0], kitchen);
  assert.equal(search([kitchen, farm], '切菜板')[0], farm);
  assert.deepEqual(search([section('#one', '砧板')], '切菜板'), []);
  assert.deepEqual(search([section('#two', '切菜板')], '砧板'), []);
});

test('keeps the best record per URL, preserves anchors, stable ties and input data', () => {
  const weaker = section('/wiki/farm/#a', '提示', { text: '炖锅' });
  const first = section('/wiki/farm/#b', '炖锅');
  const better = section('/wiki/farm/#a', '炖锅');
  const index = [weaker, first, better];
  const original = structuredClone(index);
  assert.deepEqual(search(index, '炖锅'), [first, better]);
  assert.deepEqual(index, original);
});

test('blank and unmatched queries return no ranked hits', () => {
  for (const query of ['', ' \t　 ', '不存在的食材']) {
    assert.deepEqual(search(cooking, query), []);
  }
});
