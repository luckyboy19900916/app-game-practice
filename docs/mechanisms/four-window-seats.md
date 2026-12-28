# D09 窗边的四个座位

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

拖拽三位客人到四张座位，或从键盘选人再选座。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/four-window-seats/index.html) · [main.js](../../demos/four-window-seats/main.js) |
| 规则与呈现 | 座位分配决定每条线索是否满足。求解器检验约束，界面还要避免误拖、占位冲突和拖拽中键盘干扰。 | [puzzle-core.mjs](../../demos/four-window-seats/puzzle-core.mjs) · [solver.mjs](../../demos/four-window-seats/solver.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/four-window-seats/README.md) · [test-d09.mjs](../../demos/four-window-seats/test-d09.mjs) · [MODEL-LOG.md](../../demos/four-window-seats/MODEL-LOG.md) |

## 怎样核对

- [ ] 用拖放与键盘分别达成相同座次，逐条比较线索状态和最终结果。
- [ ] 拖到空白处或已有客人的座位，原客人应保留。撤销一次再重置，观察焦点和座次。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
