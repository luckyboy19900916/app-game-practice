# D03 穿谷巡检

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

用方向键、WASD 或单拇指操控盘调整俯仰与横滚，依次穿过巡检环。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/canyon-inspection/index.html) · [main.js](../../demos/canyon-inspection/main.js) |
| 规则与呈现 | 飞行模拟记录穿环进度，操控参数影响响应。透视投影会改变环在屏幕上的位置和大小，需与仿真坐标对照。 | [flight-sim.mjs](../../demos/canyon-inspection/flight-sim.mjs) · [feel-table.mjs](../../demos/canyon-inspection/feel-table.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/canyon-inspection/README.md) · [test-d03.mjs](../../demos/canyon-inspection/test-d03.mjs) · [MODEL-LOG.md](../../demos/canyon-inspection/MODEL-LOG.md) |

## 怎样核对

- [ ] 比较从中心通过、擦边和错过三种轨迹，核对四个巡检环的进度。
- [ ] 按 R 重开并松开触控盘，检查旧输入与上一轮进度均已清除。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
