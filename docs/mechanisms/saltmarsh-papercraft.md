# D07 盐沼立体书

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

用键盘或点击纸面靠近纸鹭，用 V 切换视角，拖拽微调轨道。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/saltmarsh-papercraft/index.html) · [main.js](../../demos/saltmarsh-papercraft/main.js) |
| 规则与呈现 | 纸面边界和接近距离决定移动与展开。相机位置会影响拾取射线，比较同一地点在两种视角的反应。 | [d07-logic.mjs](../../demos/saltmarsh-papercraft/d07-logic.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/saltmarsh-papercraft/README.md) · [test-logic.mjs](../../demos/saltmarsh-papercraft/test-logic.mjs) · [MODEL-LOG.md](../../demos/saltmarsh-papercraft/MODEL-LOG.md) |

## 怎样核对

- [ ] 在纸内、边缘、纸外各点击一次，两种视角下纸外点击都不应触发位移。
- [ ] 靠近纸鹭再远离，检查展开与收拢连续。减少动态下也应看得出当前状态。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
