# Calitina Wiki

面向卡莉蒂娜服务器玩家的中文静态 Wiki。使用 Astro、TypeScript 和 Markdown，无需数据库或运行中的 Node 服务即可部署。内容基线见[迁移说明](docs/migration/terms.md)。

## 本地运行

使用 Node.js 24.19.0、npm 11.17.0 测试。进入含 `package.json` 的目录后运行：

```powershell
npm ci
npm run dev
```

打开终端显示的本地地址。编辑 `src/content/wiki/` 中的 Markdown；如果新增条目后开发服务器没有刷新，重启 `npm run dev`。更新正文不必改页面模板。详见[维护指南](docs/authoring.md)。

## 检查与预览

```powershell
npm run check
npm run build
npm run preview -- --host 127.0.0.1 --port 4321
```

- `check`：单元测试、迁移范围、核心数值、图片哈希、索引和类型检查。
- `build`：输出 `dist/`，检查发布包的本地链接、锚点、索引、预览凭证及暂缓路由。有错误时不要上线。
- `npm run e2e`：构建后执行浏览器回归。默认复用 4321 上的本项目预览，未开启时会临时启动。Windows 默认用已安装的 Edge；其他平台需先 `npx playwright install chromium`。若 4321 是其他项目，请先释放端口。浏览器测的是构建产物，修改后要重新构建。

## 厨房与料理资料库

“厨房与料理”专题 `/topic/cooking/` 现为可浏览、可搜索的物品资料库，包含 639 件物品和 713 条做法记录。支持按内容分类与七个玩法主题筛选、关键词即时过滤、加载更多及 URL 状态恢复；每件物品都有独立详情页 `/cooking/item/<slug>/`，列出用途、制作方式、材料、步骤、可跳转的相关物品和备注。

配方优先采用 `mcmod.cn` 物品页的合成表，并过滤掉其他物品的配方与已移除版本；MC 百科没有合成表时，使用本服 CraftEngine 的对应配方。厨锅、砧板、酒桶、烤架、食材盆、捕蟹笼等特殊做法使用 CraftEngine 资源包中的配方界面贴图。仍没有配方的物品展示“获得方式”，内容取自 MC 百科说明、相关物品、特殊配方或本服明确设定；查不到的项目标记为待确认。所有材料名称统一显示为中文类别或中文物品名，不显示内部命名空间和标签原文。资料采集缓存位于 `docs/migration/mcmod-cooking*.json` 与 `vanilla-zh_cn.json`，物品图标位于 `public/media/cooking/`。更新资料包后可运行 `npm run cooking:data` 重新整理，再运行 `npm run check` 与 `npm run build`。

物品名称、英文名、物品 ID、主题、分类、用途说明、效果、配方做法、材料、工具、容器、步骤与备注都已接入全站搜索，结果直接指向对应物品详情页。

## 发布到服务器

**使用静态包**：解压 `Calitina-Wiki-static.zip`，将其中的 `index.html`、`_astro/`、`media/`、`wiki/`、`category/`、`topic/` 与 `search.json` 一起放到域名根目录。也可以直接上传 `dist/` **里面**的所有文件。不要上传源码、`.superpowers/`、`node_modules/` 或校对资料。不要双击 HTML 打开，站内路径和搜索需要 HTTP 服务。

开启 HTTPS、UTF-8 和目录默认文件 `index.html`。无需 SPA 路由重写。Nginx 示例（放在已配置证书与域名的 server 块内，按实际目录调整）：

```nginx
root /srv/calitina/public;
index index.html;
location / { try_files $uri $uri/ =404; }
```

**挂在子目录**：例如域名下的 `/server/`，不能直接使用根目录压缩包。请先重新构建（PowerShell）：

```powershell
$env:BASE_PATH='/server/'
npm run build
npm run preview
# 之后恢复根目录构建前执行：
Remove-Item Env:BASE_PATH
```

将新 `dist/` 内容放到对应的 `server/` 目录。检查首页、`wiki/farm/#cooking-pot`、`search.json` 和深层页面刷新。复制按钮要求 HTTPS 或本机回环地址，其他环境可手动选中文字。保留上个版本的完整产物，更新时整包切换，异常时整包回退。不要长期缓存 HTML 和 `search.json`。

## 资料边界

此前单列的“新增物品配方”“工作台配方”“切石机配方”三个独立页面及画册仍不单独制作；相关配方现已按物品归档到厨房资料库的详情页中。游戏内查配方、攻略内的厨具示例不受影响。服务器设定与插件参考分开标注。外部资料可直接在每篇末尾查阅。服务器 IP 由审核群提供。本项目不代为连接游戏服务器、执行指令或处理支付。

首页图由服主提供；物品图标来源见 `docs/migration/assets.json`。使用原图标仅为说明游戏内容，部分自定义物品以最接近的原版物品作分类标识。不要在发布包中加入游戏客户端或仿制贴图。
