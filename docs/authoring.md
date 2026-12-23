# 条目维护指南

## 添加文章

在 `src/content/wiki/` 下新建 UTF-8 的 `.md` 文件。建议与同类文章放在一起。路径由 `slug` 决定，与文件夹和中文标题无关。例：

```markdown
---
slug: village-tour
category: start
title: 村庄参观指南
summary: 第一次出发前需要准备什么。
order: 45
icon: java-start
aliases: [参观, 村庄]
sectionAliases:
  arrival: [到达村庄]
sources:
  - name: Calitina 游玩指南
    url: https://docs.qq.com/aio/DWnB0dkF5SnJjRG1s
---

这里放一两句概述，把示例来源改成实际出处。

## 出发之前 {#arrival}

1. 写出第一个操作。
2. 说明完成标志。

> 例外、限制或常见错误放在相关步骤旁。

参阅[入服流程](/wiki/join/#connect)。
```

- `slug` 全站唯一，章节 ID 页内唯一，建议仅用小写英文、数字、连字符。保留已有 ID 可让群里的老链接继续使用。更改中文标题时可把旧称留在 `aliases` 或 `sectionAliases`。如果一定要换 URL，先在托管层保留旧地址重定向；已有章节锚点建议保留不改。
- 只使用 `##`、`###`，每个标题后留空格再写 `{#id}`。不写一级标题。不要在正文中插入可执行脚本或未经审阅的 HTML。内容作者属于受信任的维护者。
- `category` 对应 `src/data/categories.json`。按 `order` 升序显示，顺序相同时按 `slug`。普通条目自动加入侧栏、分类和索引。新增分类需同时提供对应的 `public/media/vanilla/java-分类ID.png`，登记官方来源；别将任意图标改称官方贴图。
- 料理文章加 `category: features`、`topic: cooking`、`english` 和 `scope`。当前只配置了 `cooking` 专题。首页与专题均自动列出该组文章。初始七篇章节数量有回归断言；如有意扩展，同步调整 `tests/catalog.test.ts` 中的基线。
- 站内链接用根路径 `/wiki/条目标识/#章节标识`，不要手写部署子目录。图片放在 `public/media/guide/`，用 `![替代说明](/media/guide/文件名.png)` 引用。正文从本地读取，不依赖腾讯临时图片地址。

## 添加或修改指令

在 `src/data/commands.json` 查找或添加一条记录。`id` 不重复，`syntax` 是要复制的原始内容，`description` 是用途，`channel` 区分游戏与 QQ 群，`sourceId` 记录来源。需要玩家替换参数时加 `parameterHelp`。可省略的末尾参数用 `optionalArgument`（如 `query`），页面显示方括号，复制时只复制基础指令。权限节点填在 `permission`，不随指令复制。在章节内部单独一行写 `::command[指令id]`，前后保留空行。首页常用指令 ID 在 `src/pages/index.astro`。

插件示例 `::example[cooking-pot]` 从 `src/data/cooking-pot.json` 读九格数据，数量自动统计；这不是单独的配方页。游戏内实测前不要把默认配方改成「本服固定」。

## 核对与交付

1. 对照腾讯原文或服主公告，核对条件、比较符、例外、单位、指令参数、外链及图片；把本服已确认的变更写在相关段落旁。
2. 更新 `docs/migration/ledger.json` 的去向、核对日期和差异原因。已核对写 `verified`，明确暂缓写 `deferred`，缺资料写 `blocked`。新增来源时适当更新来源基线测试；不要只改测试绕过漏页。
3. `npm run check`、`npm run build`、`npm run e2e`；打开直达链接，检查手机目录、搜索、亮暗主题和复制。按 README 发布完整目录。

## 服务器更新日志

在 `src/data/updates.ts` 的数组中增加一项即可。日期用 `YYYY-MM-DD`，同一天的改动合并成一篇；日期也是分享链接的锚点，不要随意改动。每条改动写短标签和玩家需要知道的变化，可用 `href` 指向站内操作说明（以 / 开头，不写部署前缀）。需要玩家操作时填写 `tip`，说明默认行为、步骤和前提。首页、日志页和搜索按日期自动更新。若指令或支持版本变了，还要同步维护 commands.json 和 FAQ 等现行指南。
