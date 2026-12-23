---
slug: farm
category: features
topic: cooking
title: 农夫乐事
english: Farmer’s Delight
summary: 种植、切菜板、炖锅合成与煎锅
scope: 农夫乐事插件玩法参考
order: 20
icon: java-farm
aliases: ["Farmer’s Delight", "农夫乐事插件"]
sectionAliases:
  cooking-pot: ["炖锅合成", "厨锅合成", "厨锅"]
sources:
  - name: MC 百科 · 农夫乐事
    url: https://www.mcmod.cn/class/2820.html
  - name: Calitina 游玩指南 · 农夫乐事
    url: https://docs.qq.com/aio/DWnB0dkF5SnJjRG1s?p=tcIgOtxlNdcyY2MHyl4GQM
  - name: 插件指南 · 作物
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/player-guide/zh-cn/crops.md
  - name: 插件指南 · 切菜板
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/player-guide/zh-cn/cutting-board.md
  - name: 插件指南 · 炖锅
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/player-guide/zh-cn/cooking-pot.md
  - name: 插件指南 · 煎锅
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/player-guide/zh-cn/skillet.md
  - name: 插件指南 · 食物与宴席
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/player-guide/zh-cn/food.md
---

从采集野生作物到切配、煎制和炖煮，先做一块切菜板，再搭一个能煮汤的灶台。

小刀还能用来战斗，详见[背刺附魔](/wiki/enchantments/#backstabbing)。

## 种番茄、洋葱和水稻 {#crops}

先留一块有光照的耕地，再找一处水边。番茄、卷心菜用种子种，洋葱可以直接种下。番茄成熟后右键采收，留着植株就能再收一茬。

稻米适合种在浸水或紧邻水的泥土、草方块上。等上半截结出成熟稻穗，用小刀收割。拿到的是稻穗时，可以在切菜板上处理成稻米和稻草。

> 本服指南把村民种植和村民交易列为后续计划。开荒时先靠自己留种，不必等村民出售。

## 切菜板怎么用 {#cutting-board}

插件默认配方占两行，两行都从左到右放木棍、木板、木板。做一块切菜板共用 2 根木棍、4 块木板。

1. 手持食材，右键空切菜板放上一份。
2. 换成配方指定的工具再右键，收起从板上弹出的材料。切肉和鱼通常用小刀，有些配方要用斧或剪刀。
3. 放错食材时，空手右键取回。提示工具错误就换工具，提示没有配方则重新查原料。

## 炖锅合成与煮汤 {#cooking-pot}

下图是插件默认的炖锅（厨锅）合成方式。用的是红砖物品，不是红砖块。合成后工作台会留下空桶。

::example[cooking-pot]

打开配方书，搜索「炖锅」，核对本服的做法。

::command[cer]

1. 把炖锅架在点燃的炉灶或营火正上方，右键打开锅。本服可以直接在带界面的厨具里查配方。
2. 查蔬菜汤或炖牛肉，按配方把食材放进六个食材格，别把用来盛汤的碗放进去。
3. 等锅里出现成品，把空碗放进容器格，从产出格取走。也可以手持空碗右键炖锅盛汤。

> 进度不动，检查锅底的火和多余食材。已经煮好却拿不出来，先查容器格。

想查一碗汤需要哪些食材，可以直接打开搜索，输入汤名，再左键点成品。

::command[cer-search]

## 煎锅与日常备餐 {#skillet}

想快速煎熟能在营火上烤的生食，手持煎锅潜行右键，把锅放在热源上。再拿着食材右键下锅，同种食物可以连续加入，煎好后会逐份弹出来。

出门可以带三明治，在基地则可以用甜菜根、牛奶和蘑菇尝试沙拉、炖菜或甜点。本服还收录了装箱乐事，批量收获后可在配方书里查询装箱方式。

手里已有一道菜，想自己再做一份？把它拿在主手，输入下面的指令查做法。

::command[cer-hand]


**本服的附属玩法**

本服也可以直接在有界面的厨具中查看做法。遇到紫黑方块请先[检查资源包](/wiki/faq/#missing-textures)。

- [末地乐事](/wiki/end/)：本服下调了香煎龙蛋数值。参阅[原模组介绍](https://www.mcmod.cn/class/6298.html)。
- [饮酒作乐](/wiki/brew/)：用酒桶发酵和熟成。参阅[原模组介绍](https://www.mcmod.cn/class/6829.html)。
- [装箱乐事（Crate Delight）](https://www.mcmod.cn/class/13206.html)：在本服配方书中查装箱方式。
- [蟹农乐事](/wiki/crab/)与[烧烤乐事](/wiki/bbq/)均已添加，也可以试试[玉米乐事](/wiki/corn/)和[森罗厨房](/wiki/kaleido/)（本服食物暂时没有效果）。

![末地乐事](/media/guide/farm-1.webp) ![饮酒作乐](/media/guide/farm-3.webp) ![装箱乐事](/media/guide/farm-5.webp) ![蟹农乐事](/media/guide/farm-7.webp)

[农夫乐事原模组介绍](https://www.mcmod.cn/class/2820.html)供参考。本服尚未开放村民种植和交易相关作物、物品的功能。建议或问题可在 QQ 群 @管理员 或私信管理。
