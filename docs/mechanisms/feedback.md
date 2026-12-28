# 入场、声音与动态反馈

[机制速览](../../OVERVIEW.md) · [启动与作品清单](../../README.md) · [共享接口](../../shared/API.md)

先确认作品能否进入，再检查是否解锁音频和生成了相应声景。静音与减少动态需要分别验证。

## 子系统与操作

| 环节 | 行为与边界 | 依据与入口 |
| --- | --- | --- |
| 入场 | `createEntryGate` 接受点击或 Enter / Space，一次进入时尝试解锁。关闭门层的调试参数不能代替用户手势测试。 | [entry-gate.js](../../shared/entry-gate.js) |
| 混音 | 音频引擎负责音轨、静音、可见性与限幅。各作品通过独立声景将场景事件转成声音。 | [audio-engine.js](../../shared/audio-engine.js) · [soundscapes](../../shared/soundscapes) |
| 反馈 | 统一处理顿帧、震动衰减、弹簧和输入缓冲。消费这些效果的作品还需核对减少动态和闪烁保护。 | [feel-engine.js](../../shared/feel-engine.js) · [verify-shared.mjs](../../shared/verify-shared.mjs) |

## 怎样核对

- [ ] 从根目录运行 `node shared/verify-shared.mjs`，再用正常入口进入、静音、切到后台并返回，观察是否叠音或自行解除静音。
- [ ] 在开启减少动态时用键盘进入并快速重复操作，核对关键反馈仍可理解。耳机与扬声器听感需要分别试听。
