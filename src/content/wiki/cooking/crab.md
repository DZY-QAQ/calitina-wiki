---
slug: crab
category: features
topic: cooking
title: 蟹农乐事
english: Crabber's Delight
summary: 捕蟹笼、蚯蚓箱与自动收获
scope: 农夫乐事插件玩法参考
order: 40
icon: java-crab
aliases: ["Crabber's Delight"]
sources:
  - name: MC 百科 · 蟹农乐事
    url: https://www.mcmod.cn/class/11415.html
  - name: 插件附属指南：捕蟹笼、饵料与蚯蚓箱
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/addon-guide/README.md#crabbers-delight-cd
  - name: 插件工作站说明：种子、鳕鱼诱饵与水域条件
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/api-docs/zh-cn/debug-tools.md
  - name: 插件配置指南：蟹笼和蚯蚓箱的漏斗方向
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/server-guide/zh-cn/first-config.md
---

在常去的水边放一只捕蟹笼，用蚯蚓箱养饵，再接上漏斗收渔获。

## 准备捕蟹笼和饵料 {#trap}

本服已添加蟹农乐事。以下操作以插件指南为参考，具体配方以服内配方书和厨具界面为准。

打开配方书，搜索「捕蟹笼」。查到做法后，先做一只试试。

::command[cer]

1. 选一处你常在附近种田或钓鱼的水域，把笼子放进水里。捕蟹笼要检查周围有没有水，别把它搁在干燥的码头上。
2. 翻看捕蟹笼的说明卡，按饵料查看可能捕到的东西。如果卡上列有鳕鱼，就放一条到饵料槽里，在附近钓会儿鱼再回来看。

> 按插件默认规则，空着饵料槽也能捕捞。放了饵就会消耗，想捞到特定的东西，先看它列在哪种饵料下面。

## 为什么笼子还是空的？ {#empty-trap}

捕蟹笼所在的区块一旦卸载，捕捞就会暂停，回来也不会补算离开期间的收获。先在笼子旁待一阵，确认周围有水，再考虑换位置。

只有服务器指定的水域生物群系才有双倍进度。即使两处都能下笼，捕捞速度也可能不同。进度加快并不代表每次能捞到两份。

## 用蚯蚓箱备饵 {#worm-bin}

收完庄稼，先查蚯蚓箱的说明卡，挑一种箱子接受的种子，投一份进去养蚯蚓。等箱里有了蚯蚓，取出来按捕蟹笼的饵料说明使用。箱子不收材料时，先核对种类，别把整箱余粮都倒进去。

## 让漏斗帮忙收货 {#hoppers}

在捕蟹笼上方装一个朝下的漏斗补饵，下方再放一个漏斗接到箱子里收渔获。蚯蚓箱也能这样上进下出。漏斗不动时，检查出口方向、收货箱的空位，以及附近有没有红石信号锁住漏斗。
