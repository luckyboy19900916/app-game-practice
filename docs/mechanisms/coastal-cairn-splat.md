# D12 原初点云匣

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

拖动轨道旋转并滚轮缩放，在柔和光栅与 Bayer 像素模式间切换。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 操作入口 | 从独立页面进入，用主脚本核对事件绑定与当前画面。 | [index.html](../../demos/coastal-cairn-splat/index.html) · [main.js](../../demos/coastal-cairn-splat/main.js) |
| 规则与呈现 | 生成脚本产生场景数据，解析与排序供着色器绘制。先确认数据和相机，再比较两种光栅表现。 | [generate_splat.py](../../demos/coastal-cairn-splat/generate_splat.py) · [splat-core.mjs](../../demos/coastal-cairn-splat/splat-core.mjs) · [shaders.mjs](../../demos/coastal-cairn-splat/shaders.mjs) |
| 证据 | 先按本作说明重现操作，脚本只覆盖其中可计算的部分。创作记录用于回溯来源。 | [README.md](../../demos/coastal-cairn-splat/README.md) · [splat-core.test.mjs](../../demos/coastal-cairn-splat/tests/splat-core.test.mjs) · [viewer.test.mjs](../../demos/coastal-cairn-splat/tests/viewer.test.mjs) · [MODEL-LOG.md](../../demos/coastal-cairn-splat/MODEL-LOG.md) |

## 怎样核对

- [ ] 分别在无参数、`?mode=pixel`、`?mode=smooth`、`?mode=bad` 下核对启动模式与控件。默认值和无效输入的回退要分别断言，差异见[本作记录](../../demos/coastal-cairn-splat/README.md#实测验收与未证明边界)。
- [ ] 选择一个能看到前后遮挡的角度，来回切换光栅，核对视角和主体轮廓稳定。
- [ ] 缩放到两端再旋转，检查遮挡顺序和越界表现。解析测试通过后仍要在真实 WebGL2 画面上看一次。

若多款作品都有相同症状，先排查[共享反馈](feedback.md)和[展厅入口](gallery.md)。
