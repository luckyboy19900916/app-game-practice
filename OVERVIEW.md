# Interesting Demos 机制速览

展厅帮人发现作品，各作品独立处理操作和画面。先按症状分清是展厅入口、跨作品的声音与反馈，还是某个场景的规则。一个作品可能合并多个灵感编号。

## 按任务找

| 想解决的问题 | 负责机制 | 核心作用 |
| --- | --- | --- |
| 筛选后打开了错误的作品？ | [展厅与作品入口](docs/mechanisms/gallery.md) | 连接作品标识、卡片、预览与独立页面。 |
| 所有作品都无声或反馈太强？ | [入场、声音与动态反馈](docs/mechanisms/feedback.md) | 区分手势、声部、音量和视觉反馈。 |
| 涟漪出现在水洼之外？ | [D01 渡影](docs/mechanisms/duying-puddle.md) | 水洼几何决定交点，渲染器负责折射与两种倒影。 |
| 点击纸外也会移动？ | [D07 盐沼立体书](docs/mechanisms/saltmarsh-papercraft.md) | 纸面边界和接近距离决定移动与展开。 |
| 树冠摆向和风向不符？ | [D14 风中像素林](docs/mechanisms/wind-pixel-forest.md) | 风场叠加持续风与局部脉冲。 |
| 只换一个位置能复盘吗？ | [D10 苔桥守望](docs/mechanisms/mossbridge-watch.md) | 仿真根据布置推演各波结果，求解器用于复核组合。 |
| 潮位切换后航线还成立吗？ | [D02 雾里航路](docs/mechanisms/fog-harbour.md) | 海图核心按潮位与礁区判定航段可通行性。 |
| 明明穿环却没被记录？ | [D03 穿谷巡检](docs/mechanisms/canyon-inspection.md) | 飞行模拟记录穿环进度，操控参数影响响应。 |
| 拖放和键盘得到不同线索？ | [D09 窗边的四个座位](docs/mechanisms/four-window-seats.md) | 座位分配决定每条线索是否满足。 |
| 反向拖动后天气跳变？ | [D08 / D13 候潮](docs/mechanisms/tide-headland.md) | 时间位置驱动三幅画和天气叠层的混合。 |
| 回退渲染时目光偏移？ | [D05 林间一瞥](docs/mechanisms/woodland-glimpse.md) | 凝视位置和呼吸驱动肖像，WebGL2 网格与 Canvas 2D 回退有不同绘制路径。 |
| 展开状态和键盘焦点不同步？ | [D04 / D06 / D15 折页观察站](docs/mechanisms/folio-observatory.md) | 折页状态与皮肤决定内容和材质。 |
| 切换光栅后模型位置变了？ | [D12 原初点云匣](docs/mechanisms/coastal-cairn-splat.md) | 生成脚本产生场景数据，解析与排序供着色器绘制。 |

## 一次查找示例

在「渡影」里听不到踩水声时，先看[入场与声音](docs/mechanisms/feedback.md)能否解锁、其他作品是否有声。只有该作品异常，再对照[水洼判定](docs/mechanisms/duying-puddle.md)区分脚步事件丢失与声景问题。

## 本仓入口

[启动与作品清单](README.md) · [共享接口](shared/API.md) · [灵感出处](DEMO-SOURCES.md) · [许可](LICENSE)
