---
slug: brew
category: features
topic: cooking
title: 饮酒作乐
english: Brewin' And Chewin'
summary: 酒桶发酵、温度与奶酪熟成
scope: 农夫乐事插件玩法参考
order: 30
icon: java-brew
aliases: ["Brewin' And Chewin'"]
sources:
  - name: MC 百科 · 饮酒作乐
    url: https://www.mcmod.cn/class/6829.html
  - name: 插件附属指南：啤酒与发酵
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/addon-guide/README.zh-cn.md#bac-啤酒与发酵
  - name: 插件附属指南：酒桶与奶酪熟成
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/addon-guide/README.md#brewin-and-chewin-bac
  - name: 插件配方书：发酵与倾倒配方
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/api-docs/zh-cn/recipe-type.md#switchtarget
  - name: 插件事件说明：从酒桶取出成品与接酒
    url: https://github.com/IOVEYOUMC0/FarmersdelightPluginWiKi/blob/9cf890a69239daa59121c6526dcc6d671be6f421/api-docs/zh-cn/events.md#farmersdelightproduceevent
---

用小麦酿第一桶啤酒，学会看酒桶的液量和温度，再试试用不同温度制作奶酪。

## 啤酒发酵：原料与温度 {#beer}

先用以下指令查啤酒的发酵配方。除了要放进酒桶的几样食材，还要看清用什么液体、加多少、保持什么温度。下面以插件默认配方为例，若本服配方不同，按游戏里显示的要求准备。

::command[cer]

1. 清空酒桶的原料槽，放入小麦、小麦种子和棕色蘑菇各一份。收小麦时记得留一粒种子，别全种回田里。
2. 往酒桶里倒入一桶水，或者用水瓶分四次加水，总共需要 1000 mB。
3. 让酒桶保持正常温度。默认发酵要 9600 游戏刻，服务器每秒运行 20 刻时约需八分钟。

## 原料齐了，为什么还没开始？ {#fermentation}

先看桶里的水量。只加一瓶水时，桶里有水，却只有 250 mB，还差三瓶。如果是从酒桶打开配方书来填料，原料放齐后仍能再点填充来补水，不必把食材拿出来重放。

水够了再看原料槽里有没有上次留下的杂物，最后对照配方检查温度。啤酒需要正常温度，别照着奶酪的做法给它加热。

## 发酵完怎么取酒 {#pouring}

先看酒桶的产出槽，已有成品就直接取走。若酒还在桶里，查对应的倾倒配方，手持指定容器右键酒桶接酒。接不到酒时，先核对容器，别急着再加一轮原料。

## 换个温度做奶酪 {#cheese}

配方书里有两种奶酪的熟成说明。按插件默认设置，淡黄奶酪需要温暖（warm），猩红奶酪需要高温（hot）。按对应配方发酵出奶酪液，再照说明倒出、熟成。想分给朋友吃，一整个奶酪可以切成四块，凑齐四块又能拼回一个。
