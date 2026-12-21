---
slug: "client"
category: "start"
title: "服务器客户端"
summary: "可选的 LinkClient 整合包、模组清单和常见设置。"
order: 20
icon: "java-start"
aliases: ["LinkClient", "客户端整合包", "模组列表"]
sources: [{"name": "服务器客户端", "url": "https://docs.qq.com/aio/DWnB0dkF5SnJjRG1s?p=2Of9QF1oY5qszHfS3uQy1B"}]
---

## 需要安装整合包吗？ {#download}

不需要。你可以直接使用自己的客户端。想要更高帧率、投影和生存辅助工具，可以使用服务器制作的 [LinkClient 整合包（指南原链接）](https://modrinth.com/modpack/linkclient/moderation)。若链接要求权限，请向群内管理索取下载地址。

![LinkClient 客户端封面](/media/guide/linkclient.webp)

原文标记仍在维护的整合包游戏版本为 **26.1.2**。这与服务器的[推荐入服版本](/wiki/faq/#versions)是两个不同的概念。

## 功能与模组清单 {#mods}

整合包优化实体、方块渲染与内存占用。Ixeris 能减轻高轮询率鼠标转动视角时的掉帧。生存辅助包括投影、物品整理和信息显示。

**性能优化**：Sodium, Lithium, VMP, FerriteCore, Entity Culling, More Culling, BadOptimizations, ImmediatelyFast, Lazy Language Loader, Language Reload。

**生存辅助**：Tweakeroo, Litematica, Minihud, Item Scroller, Tweakermore, Jade, Shulker Box Tooltip, Inventory Profiles Next, Xaero’s Minimap, Xaero’s Worldmap, XaeroPlus, Zoomify, Dynamic Crosshair。

**视觉增强**：Iris, Continuity, CustomSkinLoader, SkinLayers 3D, Entity Texture Features, Entity Model Features, Sodium Extra, Reese’s Sodium Options, Gamma Utils。

**客户端杂项**：Chat Heads, NoChat Reports, AppleSkin, Detail Armor Bar, Inventory HUD, Dynamic FPS, Mod Menu, RRLS, AutoFish, Fast IP Ping, Server Pinger Fixer, Entity View Distance, CWB, Gnetum, Ixeris, BBE, IMBlocker。

## 使用中遇到问题 {#tips}

- **PVP 手感不佳？** ImmediatelyFast 和 Gnetum 会影响 GUI 渲染，可以尝试移除这两个模组。
- **灵魂出窍等功能算作弊吗？** 部分服务器会将此类辅助判为作弊，使用前先问服主或管理员。
- **没看到光影？** 整合包包含 Iris，但没有预装光影包。把自己的光影文件放入 `shaderpacks` 文件夹。
- **可以加其他模组吗？** 可以。原整合包偏轻量，大部分模组不会冲突。
