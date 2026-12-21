# Calitina Wiki Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 交付可独立部署、能全文搜索的中文服务器 Wiki，含七篇料理攻略，本期不做独立配方页面。

**Architecture:** 构建时将 Markdown、指令数据和本地素材编译为静态页面和按章节组织的搜索索引。正文、导航和目录无需 JavaScript 即可使用，搜索、主题记忆与复制在浏览器增强。迁移台账和开发资料不进入发布包。

**Tech Stack:** Astro、TypeScript、Markdown、Node.js、Playwright。锁定实际验证过的依赖版本并提交锁文件至交付目录。

**Spec:** [已确认的设计稿及范围变更](../specs/2026-12-20-calitina-wiki-design.md) · [原文范围清单](2026-12-20-calitina-source-scope.md)

## Global Constraints

- 服主最新要求优先：暂缓新增物品配方、工作台配方、切石机配方和对应图册。不收集画册、不发布空页、不设置「即将上线」占位。普通攻略内已有的示例、指令和厨具步骤保留。
- 首页用用户厨房图 1920 × 823；物品贴图只用清单内核验过的 Minecraft Java 版 1.21.1 官方原版素材，不自绘，不打包客户端。
- 八类导航、七篇料理、29 个原有料理章节。本服设定、插件默认、原模组参考、后续计划各自标明。不得编造服务器地址或未公开数值。
- 交付源码、锁文件、静态 `dist/` 和维护说明；不开通线上服务。当前目录不是 Git 仓库，各任务通过测试记录检查点，不初始化仓库或虚构提交。

## Review Focus

1. 仅正文链接可达的子页也要入账；不能只抓左栏或误把外部公会文档当成本站子页。
2. 旧原文仍提到配方页时，导航、搜索、正文都不得产生通往暂缓页的死链。
3. 输入法选词回车不能误跳转；相近工具「砧板」和「切菜板」不可混作一个结果。
4. 拒绝剪贴板权限、禁用脚本或索引不可用时，玩家仍能读正文、选中指令、浏览分类。
5. 静态站部署到子目录后直接刷新带锚点的地址，图片、脚本、搜索结果和定位仍正常。

---

## 文件与顺序

`src/lib/` 定义内容、索引与路径接口；`src/content/wiki/` 放各条目；`src/data/` 放分类和复用数据；`src/pages/` 输出路由；`src/layouts/`、`src/components/`、`src/styles/` 只管理展示；`public/media/` 仅含站点素材；`docs/migration/` 做原文核对；`tests/` 管理单元、产物和浏览器测试。先固定内容接口，再分别整理原文与料理；页面和索引共用同一份文章模型，最后联调。

### Task 1: 内容接口及发布边界

**Files:** `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `src/lib/catalog.ts`, `src/lib/markdown.ts`, `src/data/categories.json`, `tests/catalog.test.ts`。

**Interfaces:** `loadCatalog(root: string): Catalog` 返回 `categories, articles, commands`；`Article` 含 `slug, category, topic?, title, summary, order, icon, aliases, sources, sections`；`Section` 含 `id, title, level, html, text, aliases`。`sitePath(path: string, base: string): string` 统一处理部署前缀。

- [ ] 写临时目录夹具，断言 `assert.equal(catalog.categories.length,8)`、`assert.equal(farm.sections[0].id,'cooking-pot')`、`assert.equal(sitePath('/wiki/farm/','/server/'),'/server/wiki/farm/')`。加入只含一篇新 Markdown 的测试；重复 slug、重复锚点、未知分类、缺图均须报文件名。
- [ ] 配置 Astro 静态输出、类型检查和测试脚本，运行 `npm test -- catalog` 确认缺少内容接口时失败。实现内容接口及 Markdown 解析。读取显式 `{#id}`，旧标识由别名映射保留，排序按分类、order、slug。
- [ ] 运行 `npm test -- catalog`，验证正常夹具可读，错误夹具全部被拒，标题不残留标记。

### Task 2: 原文核对与迁移

**Files:** `docs/migration/ledger.json`, `docs/migration/terms.md`, `src/data/commands.json`, `src/content/wiki/{start,rules,mechanics,commands,community,support,faq,features}/`, `public/media/guide/`, `tests/migration.test.ts`。

**Interfaces:** `LedgerRow` 为 `sourceId, location, kind, checkedAt, targets[], status, note`，状态 `verified | deferred | blocked`；`Command` 为 `id, channel, syntax, description, parameterHelp?, limits?, sourceId`。正文用独立行 `::command[id]` 引用记录。

- [ ] 写测试 `assert.ok(ids.has('1Ol0tW3MpuSIpdJ3kRXuFm'))`、`assert.equal(deferredIds.size,3)`、`assert.equal(blocked.length,0)`；本任务单测用农夫页目标夹具，其余来源直接核验实际目标。任务 3 完成后全量检查必须使用真实文件。运行 `npm test -- migration` 确认缺少台账时失败。
- [ ] 从范围清单核对目录、父页、正文内链、折叠块及非暂缓图片，登记块级来源。保留五个公会外链和内嵌招新页，图片按原序、图注存放。未读到的材料登记 blocked，不用摘要替代。只记录公开内容。
- [ ] 按设计稿映射编写 Markdown 和指令数据；农夫乐事原文交给任务 3 合并。保留 `/fd`、`/fd recipe`、`/ce item browser [自己的名称]` 各自用途，审核群 `1093799569`、鞘翅 `≤ 3`、TNT 同时 `50,000` 连同适用条件逐项复查。移除指向暂缓页的站内跳转，不删独立有效的说明。
- [ ] 运行 `npm test -- migration`；逐项对照原文、数字、处罚及例外、外链与图注。任务 3 完成后再核对农夫条目并关闭对应记录。

### Task 3: 七篇料理与原版素材

**Files:** `src/content/wiki/cooking/{kaleido,farm,brew,crab,end,corn,bbq}.md`, `src/data/cooking-pot.json`, `public/media/vanilla/`, `public/media/farm-hero.png`, `docs/migration/assets.json`, `tests/cooking.test.ts`。

**Interfaces:** 沿用 `Article`；文章内 `::example[cooking-pot]` 渲染单个厨具示例，数据含 `scope, cells[9], source`，不生成独立配方路由。素材 ID 只映射本地清单文件。

- [ ] 以随稿 `calitina-visuals/cooking-guides.json` 为对照，断言 `assert.deepEqual(counts,[4,4,4,4,5,4,4])`（不计共用查配方段），逐节检查步骤、提示、出处。校验 `assert.deepEqual(heroSize,[1920,823])`，每个选用的 PNG 与 `asset-sources.json` 校验值一致。运行 `npm test -- cooking` 确认素材及正文缺失时失败。
- [ ] 将七份草稿整理成文章并合并服务器原文，保留装箱乐事和村民规划，说明两项已上线扩展及香煎龙蛋调整。仅复制所需官方贴图和背景到发布素材目录。示例材料数由格子汇总，非本服确定的配方标明来源。
- [ ] 运行 `npm test -- cooking` 验证 7 篇、29 节、来源与图片。将 `farm` 的章节映射反馈给台账维护者，避免并行改写同一文件。

### Task 4: 首页、分类、专题和阅读页

**Files:** `src/pages/index.astro`, `src/pages/category/[category].astro`, `src/pages/topic/[topic].astro`, `src/pages/wiki/[slug].astro`, `src/layouts/Site.astro`, `src/components/{Nav,Contents,Command,Example}.astro`, `src/styles/site.css`, `src/scripts/reader.ts`, `tests/pages.spec.ts`。

**Interfaces:** 消费 `Catalog` 和 `sitePath`；每篇仅一个 `article`，标题 `id` 与章节一致，链接按 `/category/features/`、`/topic/cooking/`、`/wiki/farm/#cooking-pot` 输出。指令按钮只复制关联记录的 `syntax`。

- [ ] 编写 `await expect(page.locator('article #cooking-pot')).toBeVisible()`、`await expect(page.getByRole('link',{name:'工作台配方'})).toHaveCount(0)`；断言无脚本下普通链接可达七篇、拒绝剪贴板后出现手动复制提示。运行 `npx playwright test tests/pages.spec.ts`，确认无页面时失败。
- [ ] 复现首页背景、分类、专题及常用指令，正文实现三栏、面包屑、当前章节高亮和相邻文章。按 1030、830、610 px 断点折叠目录与导航。用可访问的原生链接和折叠元素提供无脚本路径。
- [ ] 补齐主题偏好、抽屉焦点返回、分享定位、图片替代、模板复制和失败提示。在 360、390、768、1024、1440 px 的两种主题运行 `npx playwright test tests/pages.spec.ts`，断言 `scrollWidth <= clientWidth`，逐屏与设计稿比对。

### Task 5: 章节搜索

**Files:** `src/lib/search.ts`, `src/pages/search.json.ts`, `src/components/Search.astro`, `src/scripts/search.ts`, `tests/search.test.ts`, `tests/search.spec.ts`。

**Interfaces:** `buildIndex(catalog: Catalog): SearchRecord[]` 产出 `url, path, title, aliases, commands, text`；`search(index: SearchRecord[], query: string): SearchRecord[]` 返回有序去重结果。

- [ ] 为红烧鱼、炖锅合成、啤酒 发酵、捕蟹笼、香煎龙蛋、玉米粒、烤架 翻面写 `assert.ok(hits.slice(0,3).some(hit=>hit.url===expectedSection))`。另测「厨锅合成」、`/fd` 与 `/fd recipe` 精确排序、两种切配工具、输入法回车和索引失败退路。运行 `npm test -- search` 确认缺索引时失败。
- [ ] 按章节索引标题、别名、指令、材料、图注、正文；统一全半角与大小写，多词全匹配。完整指令优先，其次精确标题或别名、章节关键词、正文。用纯文本显示附近摘要。
- [ ] 按需加载本站索引，支持 Ctrl/⌘+K、上下选择、回车、Esc 和手机键盘。运行 `npm test -- search`、`npx playwright test tests/search.spec.ts`；确认选词不跳转、退出恢复焦点、索引失败仍能浏览分类。

### Task 6: 独立部署和交接

**Files:** `scripts/check-output.mjs`, `tests/deploy.spec.ts`, `README.md`, `docs/authoring.md`, `docs/migration/verification.md`, `dist/`。

**Interfaces:** `npm run check` 检查类型、内容和测试；`npm run build` 生成并核查静态产物；`npm run preview` 提供本地预览。检查器发现失效文件、锚点或越界内容时返回非零状态。

- [ ] 先用坏锚点、暂缓路由、预览令牌和缺图夹具验证检查器必须拒绝。实现 `checkOutput(dir: string, base: string): string[]`，枚举产物并检查页面、站内链接与索引，断言 `assert.deepEqual(checkOutput(cleanDir,"/"),[])`。新增 `await expect(page.locator('#cooking-pot')).toBeInViewport()`，验证子目录直达、刷新及搜索后的定位。
- [ ] 在独立目录运行 `npm ci`、`npm run check`、`npm run build`、`npm run preview` 和 `npx playwright test`。分别测试根路径与 `/server/`，断开原型和外部内容服务后仍能访问本地正文、图片与索引。检查发布目录不含源资料、客户端或暂缓页面。
- [ ] 再核对腾讯文档变化及范围清单，记录事实、测试结果和待确认项。编写新增条目、升级、静态托管与回退说明；交付源码和 `dist/`，未获授权不发布。如仍有缺项，仅交付标明差异的预览，不声明完整迁移。

