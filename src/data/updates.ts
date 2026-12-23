export type Release = {
  date: string;
  title: string;
  changes: { label: string; text: string; href?: string }[];
  tip?: { title: string; text: string };
};

export const updates: Release[] = [
  {
    date: '2026-12-06',
    title: '森罗物语上线，农夫乐事兼容基岩版',
    changes: [
      { label: '基岩版', text: '农夫乐事等内容现已完全兼容基岩版。', href: '/wiki/farm/' },
      { label: '假人', text: '假人功能已恢复。', href: '/wiki/bots/' },
      { label: '查熊', text: '查熊指令改为 /coi。想知道方块是谁放的，输入指令后左键点击方块。', href: '/wiki/commands/#inspect' },
      { label: '冒险', text: '更新了冒险结构中部分物品的贴图。' },
      { label: '版本', text: '现在可以用基岩版 26.63 进入服务器。', href: '/wiki/faq/#versions' },
      { label: '料理', text: '新增森罗物语。这个系列的食物暂时没有效果。', href: '/wiki/kaleido/' },
      { label: '材质包', text: '服务器材质包已更新，进服时会自动下载。', href: '/wiki/faq/#missing-textures' },
    ],
    tip: {
      title: '不想自动下载材质包？',
      text: '默认不用改设置。想自己管理材质包，请先手动添加并启用新版材质包，再打开「多人游戏」，选中本服，点击「编辑」，把「服务器资源包」改为「禁用」。',
    },
  },
  {
    date: '2026-11-05',
    title: '1.6 · 新增本服原创附魔「超耐久」',
    changes: [
      { label: '获取', text: '开启试炼密室的不祥宝库，有 5% 的概率获得超耐久附魔书。普通宝库和其他结构不掉落。', href: '/wiki/enchantments/#super-durability' },
      { label: '效果', text: '工具、武器和盔甲耐久归零后不会消失，但会失去使用效果和属性加成。用铁砧修好后，原有附魔全部保留。' },
    ],
  },
];
updates.sort((a, b) => b.date.localeCompare(a.date));
