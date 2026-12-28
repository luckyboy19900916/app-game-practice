# D01 渡影

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

在岸上拖动画出朋友，停笔后等它醒来。点水洼中央或按回车渡水，下潜时上下拖动可以翻页，松手后页面会弹向最近的一端。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/duying-puddle/index.html) · [app.js](../../demos/duying-puddle/app.js) |
| 规则与呈现 | 水洼几何决定交点，渲染器负责折射与两种倒影。先确认点击落点，再查着色器与画布缩放。 | [puddle-geometry.js](../../demos/duying-puddle/puddle-geometry.js) · [webgl-renderer.js](../../demos/duying-puddle/webgl-renderer.js) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/duying-puddle/README.md) · [verify-d01.mjs](../../demos/duying-puddle/verify-d01.mjs) · [MODEL-LOG.md](../../demos/duying-puddle/MODEL-LOG.md) |

## 怎样核对

- [ ] 在岸上画线，等朋友醒来。入水时拖动翻页，确认不会同时画线，松手后能到达对岸。
- [ ] 按住 Shift 减速，松开恢复。用 `?phase=reflect&flip=0.4` 检查移动端定格画面，翻页角度应保持不变。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
