# D05 林间一瞥

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

移动指针或轻触，引导猫头鹰凝视，再观察停手后的呼吸。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/woodland-glimpse/index.html) · [main.js](../../demos/woodland-glimpse/main.js) |
| 规则与呈现 | 凝视位置和呼吸驱动肖像，WebGL2 网格与 Canvas 2D 回退有不同绘制路径。两者应保持相同的操作方向。 | [d05-logic.mjs](../../demos/woodland-glimpse/d05-logic.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/woodland-glimpse/README.md) · [test-logic.mjs](../../demos/woodland-glimpse/test-logic.mjs) · [QA.md](../../demos/woodland-glimpse/QA.md) · [MODEL-LOG.md](../../demos/woodland-glimpse/MODEL-LOG.md) |

## 怎样核对

- [ ] 在两条渲染路径分别指向中心和画面四角，观察目光、变形幅度和边缘。
- [ ] 开启减少动态，移开指针再触控，检查画面稳定、交互仍可辨认。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
