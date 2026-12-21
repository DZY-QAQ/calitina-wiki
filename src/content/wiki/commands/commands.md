---
slug: "commands"
category: "commands"
title: "服务器指令"
summary: "游戏内和 QQ 群指令，点击右侧按钮即可复制。"
order: 10
icon: "java-commands"
aliases: ["指令大全", "指令速查", "设置家", "查熊"]
sectionAliases:
  cooking: ["食材配方表", "农夫乐事", "查配方", "CER", "CraftEngineRecipe"]
sources: [{"name":"CraftEngineRecipe 官方说明","url":"https://github.com/che11111/CraftEngineRecipe/blob/main/README.md"}, {"name": "服务器指令", "url": "https://docs.qq.com/aio/DWnB0dkF5SnJjRG1s?p=OMC5evt7kQIIGDvKoOTJnL"}, {"name": "农夫乐事", "url": "https://docs.qq.com/aio/DWnB0dkF5SnJjRG1s?p=tcIgOtxlNdcyY2MHyl4GQM"}]
---

以下指令默认在**游戏聊天框**输入，最后一节单列 QQ 群指令。复制模板后，请把方括号和其中的内容一起换成实际值。不要在 QQ 群里发送密码。

## 账号与登录 {#account}

::command[reg]

::command[l]

::command[premium]

::command[logout]

::command[email-add]

::command[changepass]

## 传送与设置家 {#home}

::command[sethome]

::command[home]

::command[homes]

::command[delhome]

::command[warp]

::command[back]

## 头衔与称号 {#titles}

::command[plt]

::command[plt-open]

## 皮肤 {#skin}

::command[skin-menu]

::command[skin-set]

::command[skin-clear]

::command[skin-upload]

::command[skin-url]

## 性能与延迟 {#tps}

::command[tpsbar]

## 配方查询 · CraftEngineRecipe {#cooking}

**CraftEngineRecipe（CER）** 是游戏里的物品和配方浏览器。想知道一道菜怎么做，就查成品；想知道手里的食材能做什么，就查用途。浏览时不会消耗材料，也不会自动合成。

::command[cer]

**以玉米为例**：打开搜索，输入「玉米」或拼音 `yumi`。在结果中左键点「煮玉米」看做法，右键点「玉米」看哪些配方用到了它。点击配方窗口外的空白处，可以返回上一层。

::command[cer-search]

::command[cer-hand]

::command[cer-target]

::command[cer-items]

::command[cer-craft]

::command[cer-open]

**搜不到配方？** 先试试更短的关键词，再到对应的厨具界面核对。CER 只展示服务器开放的内容，能搜到物品不代表它有制作配方。子指令和界面样式以本服版本及设置为准，只有开启快捷键后才能用 `Shift + F` 打开菜单。

[厨房与料理指南](/topic/cooking/) · [插件官方说明](https://github.com/che11111/CraftEngineRecipe/blob/main/README.md) · [搜索与鼠标操作](https://che11111.github.io/CraftEngineRecipe-wiki/docs/guide/search/)

## 动作与私聊 {#actions}

::command[killme]

::command[kiss]

::command[sit-playertoggle]

::command[sit-toggle]

::command[lay]

::command[spin]

::command[crawl]

::command[bellyflop]

::command[hat]

::command[tell]

## 签到 {#signin}

> 进服自动签到，奖励状态每天 00:00 刷新。

::command[signin-gui]

::command[signin-click]

::command[signin-leaderboard]

::command[signin-help]

## 查熊插件 {#inspect}

::command[co-i]

假人操作见[假人指令](/wiki/bots/#bot-commands)；袭击模式和物品锁定见[服务器特殊机制](/wiki/mechanics/#raids)。

## QQ 群指令 {#qq}

以下内容发送到 QQ 群，不要输入游戏聊天框。

::command[qq-52]

::command[qq-53]

::command[qq-54]

::command[qq-55]

::command[qq-56]
