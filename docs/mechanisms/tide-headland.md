# D08 / D13 候潮

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

拖动或点击，在薄雾、暮色、细雨之间来回移动。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/tide-headland/index.html) · [main.js](../../demos/tide-headland/main.js) |
| 规则与呈现 | 时间位置驱动三幅画和天气叠层的混合。静帧便于对比相同位置的画面与连续动态。 | [d08-logic.mjs](../../demos/tide-headland/d08-logic.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/tide-headland/README.md) · [test-logic.mjs](../../demos/tide-headland/test-logic.mjs) · [MODEL-LOG.md](../../demos/tide-headland/MODEL-LOG.md) |

## 怎样核对

- [ ] 从薄雾穿过暮色到细雨，再反向回到中点，检查中间没有闪帧和叠层残留。
- [ ] 进入静帧并恢复，确认原构图和可操作性保留。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
