# D04 / D06 / D15 折页观察站

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

点击或键盘打开折页，改变纸张外观，再撤销操作。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/folio-observatory/index.html) · [main.js](../../demos/folio-observatory/main.js) |
| 规则与呈现 | 折页状态与皮肤决定内容和材质。弹簧只控制过渡，减少动态时也要保留相同的状态变化和焦点顺序。 | [d04-logic.mjs](../../demos/folio-observatory/d04-logic.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/folio-observatory/README.md) · [test-logic.mjs](../../demos/folio-observatory/test-logic.mjs) · [MODEL-LOG.md](../../demos/folio-observatory/MODEL-LOG.md) |

## 怎样核对

- [ ] 快速交替开合两页，等动画结束后核对可见正文和键盘焦点。
- [ ] 换纸面后进行撤销，开启减少动态再重复一次，核对文字清晰度与操作结果。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
