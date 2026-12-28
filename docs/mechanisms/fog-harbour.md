# D02 雾里航路

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

点击海图航标规划航线，在不同潮位下预览通路。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/fog-harbour/index.html) · [main.js](../../demos/fog-harbour/main.js) |
| 规则与呈现 | 海图核心按潮位与礁区判定航段可通行性。比较同一对航标，排查是通路判定还是海图颜色错误。 | [harbour-core.mjs](../../demos/fog-harbour/harbour-core.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/fog-harbour/README.md) · [test-d02.mjs](../../demos/fog-harbour/test-d02.mjs) · [MODEL-LOG.md](../../demos/fog-harbour/MODEL-LOG.md) |

## 怎样核对

- [ ] 在三种潮位下选择同一条经过浅滩的线路，核对阻断反馈与可选航段。
- [ ] 切换潮位后退回上一步，检查路径与提示一致，触摸相邻航标不会串选。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
