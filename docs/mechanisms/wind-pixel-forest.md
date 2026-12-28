# D14 风中像素林

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

用滑块或按键改变风向、强度，点林间加入局部阵风。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/wind-pixel-forest/index.html) · [app.js](../../demos/wind-pixel-forest/app.js) |
| 规则与呈现 | 风场叠加持续风与局部脉冲。相机与整数像素绘制共同决定屏幕落点，注意区分物理方向与投影偏移。 | [wind-physics.js](../../demos/wind-pixel-forest/wind-physics.js) · [pixel-renderer.js](../../demos/wind-pixel-forest/pixel-renderer.js) · [scene-camera.js](../../demos/wind-pixel-forest/scene-camera.js) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/wind-pixel-forest/README.md) · [verify-d14.mjs](../../demos/wind-pixel-forest/verify-d14.mjs) · [verify-d14-app.mjs](../../demos/wind-pixel-forest/verify-d14-app.mjs) · [MODEL-LOG.md](../../demos/wind-pixel-forest/MODEL-LOG.md) |

## 怎样核对

- [ ] 反转风向，再点击一棵树，观察局部扰动衰减后是否回到持续风方向。
- [ ] 按 R 重置，检查滑块与画面一致。改变窗口尺寸后再次点击同一树冠。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
