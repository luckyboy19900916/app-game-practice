# D10 苔桥守望

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

在五个桥头石台配置组合，开始三波模拟，结束后可保留布置继续尝试。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/mossbridge-watch/index.html) · [main.js](../../demos/mossbridge-watch/main.js) |
| 规则与呈现 | 仿真根据布置推演各波结果，求解器用于复核组合。画面速度和命中反馈应与结算分开定位。 | [sim.mjs](../../demos/mossbridge-watch/sim.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/mossbridge-watch/README.md) · [solver.mjs](../../demos/mossbridge-watch/solver.mjs) · [MODEL-LOG.md](../../demos/mossbridge-watch/MODEL-LOG.md) |

## 怎样核对

- [ ] 对同一布置重复运行，比较每波结果与失败位置。
- [ ] 失败后保留布置，只换一个位置，确认其余四处不变、上一局进度已清空。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
