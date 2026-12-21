---
slug: bbq
category: features
topic: cooking
title: 烧烤乐事
english: Barbeque's Delight
summary: 穿串、翻面、调味与手持烧烤
scope: 农夫乐事插件玩法参考
order: 70
icon: java-bbq
aliases: ["Barbeque's Delight"]
sources:
  - name: MC 百科 · 烧烤乐事
    url: https://www.mcmod.cn/class/14508.html
  - name: 插件附属指南：烤架、翻面与调味
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/addon-guide/README.md#barbeques-delight-bbqd
  - name: 插件工作站说明：食材盆与主副手分工
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/api-docs/zh-cn/debug-tools.md
  - name: 插件玩家指南：手持烤串
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/player-guide/zh-cn/food.md#手持烤串
---

用食材盆和木棍穿串，在烤架上翻面烤熟，趁串还在架上撒孜然。

## 用食材盆穿串 {#skewers}

本服已添加烧烤乐事。以下操作以插件指南为参考，具体配方以服内配方书和厨具界面为准。

用以下指令查想吃的烤串，先看生串怎么做，再看烤熟后是什么。第一次可以挑一道只需要两种食材的串，备好食材盆、木棍和烤架。

::command[cer]

1. 把配方列出的第一种食材放进盆里，第二种留在副手。
2. 主手拿木棍，对着食材盆穿串。做不出来时，先看副手是不是还拿着盾牌，再核对盆里和副手的食材有没有放反。

> 有些配方接受一类食材。想用家里的存货替换时，先看本服配方列出的可用物品，同样是蔬菜也未必能互换。

## 烤架加热与翻面 {#turn}

烤架能同时烤两串。先给烤架供热，放上一串，烤到一半就翻面，再把另一面烤熟。错过翻面的时机会烤焦，第一次最好守在架子旁，等摸准火候再同时烤两串。

中途断火，烹饪进度会往回退，但烤架仍记得这串有没有翻过面。恢复供热后，已经翻过的那串继续烤就好，不用从头再翻一次。

## 烤熟再撒孜然 {#seasoning}

先别把熟串取下来。手持孜然，对着烤架上的熟串按右键调味，再取下装盘。调味没反应时，确认瞄准的是熟串，尤其别点到旁边刚放上去的生串。

按插件默认设置，孜然能恢复生命，辣椒能补充饥饿值，却也会让吃的人着火。给朋友烤串前，可以一起翻翻配方书里的调味料说明，按本服效果选口味。

## 出门没带烤架怎么办？ {#hand-grilling}

若本服开启手持烧烤，靠近点燃的热源，用主手或副手拿着生肉串、生蔬菜串等支持手烤的串，按住右键烤制。整块生牛肉、普通鸡肉和马铃薯不能这样烤，换用篝火就好。
