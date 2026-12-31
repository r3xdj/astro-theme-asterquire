---
title: 把夜晚分成十二份
date: '2025-10-19'
categories: [Code, JavaScript]
tags: [SVG, 座標]
description: 用一個純函式計算鐘面上每個刻度的位置。
series: 桌上的星空
order: 2
---

上篇的方格紙剛好能放進一個 120 × 120 的畫布。把圓心放在正中間，邊緣留十格。

## 一次算完

```js dial.js
function marks(count = 12) {
  return Array.from({ length: count }, (_, index) => {
    const t = 2 * Math.PI * index / count
    return [60 + 50 * Math.sin(t), 60 - 50 * Math.cos(t)]
  })
}
```

試著將 `count` 改成 24，觀察每個點到圓心的距離。只要半徑不變，增加的只有刻度的密度。

![[polar-paper#找到北方|複習角度的選擇]]
