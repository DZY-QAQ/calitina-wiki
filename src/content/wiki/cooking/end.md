---
slug: end
category: features
topic: cooking
title: 末地乐事
english: End's Delight
summary: 香煎龙蛋调整、紫颂花茶与龙齿刀
scope: 农夫乐事插件玩法参考
order: 50
icon: java-end
aliases: ["End's Delight"]
sources:
  - name: MC 百科 · 末地乐事
    url: https://www.mcmod.cn/class/6298.html
  - name: Calitina 游玩指南 · 香煎龙蛋调整
    url: https://docs.qq.com/aio/DWnB0dkF5SnJjRG1s?p=tcIgOtxlNdcyY2MHyl4GQM
  - name: 插件 Wiki：末地乐事的传送食物、龙齿刀与掉落
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/addon-guide/README.md#L126-L145
  - name: 插件 Wiki：末地炉灶的点火与熄火设置
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/server-guide/zh-cn/block-behaviors.md#L338-L358
  - name: 插件 Wiki：炖锅的加热、取餐与配方筛选
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/player-guide/zh-cn/cooking-pot.md
  - name: 末地乐事原模组：简体中文物品名参考
    url: https://github.com/FoggyHillside/End-s-Delight/blob/5778ed081dfb18656f04cb1ba91220bf87ea2bba/src/main/resources/assets/ends_delight/lang/zh_cn.json
---

探索末地城前，可以备一份紫颂花茶应付飘浮，再把吃了会传送的料理和日常口粮分开放。

## 本服调整：香煎龙蛋 {#egg}

Calitina 下调了香煎龙蛋的数值。旧攻略里的数值不适用于本服，原指南也没有列出调整后的具体数值。用龙蛋下锅前，先查看服内成品说明。

## 出发前查一查紫颂花茶 {#tea-recipe}

打开配方书，搜索「紫颂花茶」，记下材料、设备和盛装容器。

::command[cer]

想找末地炉灶或龙齿刀，也可以直接打开搜索，再输入物品名。

::command[cer-search]

## 用末地炉灶开火 {#end-stove}

1. 若配方标的是炖锅，把锅直接架在点燃的炉灶上。末地炉灶熄火时，按插件默认设置可用打火石或火焰弹重新点燃。
2. 右键打开炖锅，把材料放进食材格。若进度不动，先看锅底有没有火，再取出上一道菜剩下的食材。
3. 锅里已有成品却取不出来时，按配方把空容器放进容器格，再从产出格取餐。无需容器的料理可直接从成品格拿走。

## 在末地城喝紫颂花茶 {#chorus-tea}

被潜影贝击中后，先看脚下。插件版的紫颂花茶能解除飘浮，若离地不高、下方就是平台，可以喝茶停止上升。已经飘高了，就找一处离你较近的楼面，移到它正上方再喝，以免摔伤。

> 部分脆骨料理会把你向上抛，部分紫颂料理会像紫颂果一样让你瞬移。第一次尝试选宽阔的平地，别在跨岛窄桥上拿它们充饥。

## 带小刀收集食材 {#dragon-tooth-knife}

龙齿刀对末影人、潜影贝和末影螨有伤害加成，是否对末影龙生效取决于本服配置。有些材料要求用小刀击杀。若你先用刀打伤目标，最后却用剑收尾，下次换成小刀补最后一击。具体掉落由本服配置决定。
