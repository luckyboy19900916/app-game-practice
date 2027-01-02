# 游戏引擎实践

6 个方向 · 28 个外部项目 · 16 个虚幻 · 10 个 Godot · 2 个待核对

本地打开 [引擎展厅](../engines.html) 可筛选模型、引擎、任务和入口。以下项目均为外部参考，尚未计入本仓实测。两个项目可以共用同一条发布帖。

## 角色与战斗

建议实测　近身、锁定、攻击、受击后恢复操作，记录动作与碰撞是否同步。

| 项目与来源 | 引擎与模型 | 观察重点 | 其他入口 |
| --- | --- | --- | --- |
| [Circuit Ruins · 机甲突围](https://x.com/chongdashu/status/2134896929712848901) · 2026-12-21 | UE 5.9 · GPT-6.3 Astra | 先徒步逃离敌方机甲，再进入自己的驾驶舱反击。帖子是第三章集锦，发帖时网页只开放前两关。官网要求桌面 Chrome 支持 WebGPU。 | [网页试玩](https://circuitruins.com/) · [早期预告](https://x.com/chongdashu/status/2134255715170898255) |
| [水墨剑客](https://x.com/chongdashu/status/2135728259220578581) · 2026-12-23 | Unreal · Claude Opus 5.6 | 第三人称剑术原型。可以对照技术拆解，看水墨材质在角色移动和挥刀时怎么保留轮廓。 | [着色器拆解](https://x.com/chongdashu/status/2135999413910950323) |
| [潜行制服动作](https://x.com/StankyDewkie/status/2133605066120540482) · 2026-12-18 | Godot · GPT-6.3 Astra | 单项玩法测试。看两个角色贴近时碰撞检测、身体接触和制服动画的衔接。由 Tripo 收录页核对。 | [收录页](https://www.tripo3d.ai/3d-ai-slop/x-2133605066120540482) |
| [地铁站 FPS](https://x.com/bijanbowen/status/2131609575136890897) · 2026-12-12 | Godot · GPT-6.3 Astra | 以一张参考图为起点，Blender 和 Godot 制作。三分钟素材适合观察镜头移动后场景是否连贯。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/subway-fps-blender-godot/) |
| [Unaccounted For · 玩具兵](https://x.com/MoisesAJunior/status/2134687614682689597) · 2026-12-21 | UE 5.9 · GPT-6.3 Astra | 塑料小兵视角的战术射击。作者说已迭代 50 多小时、完成两关。短片只覆盖部分内容。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/unaccounted-for-plastic-soldier-fps/) |

## 物理与载具

建议实测　重复同一段驾驶或破坏动作，比较碰撞、惯性与重置结果。

| 项目与来源 | 引擎与模型 | 观察重点 | 其他入口 |
| --- | --- | --- | --- |
| [Brrrrt Dogfight · 空战](https://x.com/ForkedPush/status/2135180160970145794) · 2026-12-22 | Godot · Claude Opus 5.6 | 用 A-10 模拟飞行。作者在回复中说网页画质较低，操控仍在调整。可以实际试试转弯和追踪目标。 | [网页试玩](https://forkedpush.itch.io/brrrrt-dogfight) |
| [Bite Size Town](https://x.com/OpenAI/status/2135014459173445999) · 2026-12-21 | UE 5.9 · GPT-Ada | 从订书机开始，靠吞咬物件变大。重点观察不同尺寸下物体的破碎和碰撞。 官方研究预览，两个项目共用一条发布帖，均有 Mac 和 Windows 包。 | [官方下载及演示](https://openai.com/index/next-generation-game-development/) |
| [Slopwater · 深海潜艇](https://x.com/theo/status/2135100311656366451) · 2026-12-22 | UE 5.9 · Claude Opus 5.6 | 小潜艇躲避深海巨兽。作者说明原帖预告录自网页版，UE 版通过另一条回复提供 Mac 和 Windows 下载。 | [虚幻版下载帖](https://x.com/theo/status/2135107960305336396) · [网页对照版](https://games.tslop.org/slopwater-opus/) |
| [公路驾驶模拟](https://x.com/bijanbowen/status/2136883177356767270) · 2026-12-27 | Godot · Claude Opus 5.6 | 用 Blender 参照本地道路和车辆建模。第一版展示驾驶，更新版加入同场对手，可对照车辆相对速度和跟车视角。 | [初版视频](https://x.com/bijanbowen/status/2135491544832417853) |
| [Bayside Cut · 海岸竞速](https://x.com/_MaxBlade/status/2131582084250567106) · 2026-12-12 | UE 5.9 Beta · GPT-6.3 Astra | 直播制作的赛车项目。关注高速下赛道边缘、视角与行车路线。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/bayside-cut-unreal-racing-game/) |
| [荒野越野探索](https://x.com/DaveShapi/status/2132133602838131064) · 2026-12-13 | 待核对 · Godot（待确认） · GPT-6.3 Astra | 作者说自己推测安装了 Godot。值得看的是他把预铺赛道改为涉水、爬坡和泥坑的提示过程。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/offroad-exploration-expeditions-style/) |
| [Greywake Tower · 拆楼](https://x.com/AndTomorrowPlay/status/2133694291268731022) · 2026-12-18 | UE 5.9 · GPT-6.3 Astra | 用大锤破坏由 18,410 个相连部件构成的高楼。作者明确标注引擎实时运行。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/greywake-tower-sledgehammer-demolition/) |

## 场景与镜头

建议实测　沿固定路线走过室内外或跨区边界，检查穿模、镜头遮挡和加载停顿。

| 项目与来源 | 引擎与模型 | 观察重点 | 其他入口 |
| --- | --- | --- | --- |
| [未来城市步行与驾驶](https://x.com/xikhar/status/2131710174582960467) · 2026-12-12 | Unreal · GPT-6.3 Astra | fal 和 Blender 辅助制作。城市早期预览，可看步行、上车和夜景。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/twelve-hour-unreal-city-early-preview/) |
| [旧金山驾驶](https://x.com/JayyJung/status/2133678836269162986) · 2026-12-18 | Godot · GPT-6.3 Astra | 基于现有项目，把公开地形、街道和建筑数据转成城市分块。适合看连续驾驶经过不同地标。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/playable-san-francisco-godot/) |
| [Meridian Valley](https://x.com/Alex_Vainshtein/status/2133899430436753844) · 2026-12-18 | UE 5.9 · GPT-6.3 Astra | 多人策略项目的场景样片。河谷、城镇、桥梁构成地图，完整多人玩法仍在开发。 | 见原帖 |
| [Backyard · 庭院漫步](https://x.com/RezAIT00/status/2136837820169773061) · 2026-12-26 | UE 5.8 · Claude Opus 5.6 | 穿过住宅、花园和杂货店。适合对照源码看室内外光照、碰撞和步行尺度。作者称约 15 小时。 仓库提示安装包未签名，建议先看源码。 | [源码及下载](https://github.com/RezAIT00/backyard) |

## AI 与群体行为

建议实测　让单位绕开障碍并重新集结，观察寻路和交战时的响应。

| 项目与来源 | 引擎与模型 | 观察重点 | 其他入口 |
| --- | --- | --- | --- |
| [超自然恐怖 RTS](https://x.com/WindowCrowGames/status/2135568705140486602) · 2026-12-23 | Godot · GPT-6.3 Astra | Godot 与 Blender 组合。作者注明仍处于早期交战测试，适合看单位和战斗反馈。 | 见原帖 |
| [大规模战场策略原型](https://x.com/DannyLimanseta/status/2131792447772709242) · 2026-12-13 | Unreal · GPT-6.3 Astra | 观察编队移动和交战时的信息呈现。作者将它称作几小时内做出的原型。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/total-war-style-strategy-prototype/) |
| [Total Codex](https://x.com/xingbugengming/status/2131595275332690014) · 2026-12-12 | Unreal · GPT-6.3 Astra | 已有项目迭代，作者明确标为虚幻实机。展示战场和角色动作，未展示城池运营。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/total-codex-unreal/) |

## 任务与叙事

建议实测　完成一次任务、退出再进入，核对剧情触发与进度。

| 项目与来源 | 引擎与模型 | 观察重点 | 其他入口 |
| --- | --- | --- | --- |
| [Evenfall · 第一夜](https://x.com/RezAIT00/status/2136076932391333959) · 2026-12-24 | UE 5.9 · Claude Opus 5.6 + GPT-6.3 Astra | 单人奇幻动作 RPG，含首领战、四系技能和支线。仓库把玩法录像与 40 秒过场分开列出。Windows 版约 3.2 GB，需要两个压缩包。 | [下载及源码](https://github.com/RezAIT00/evenfall) · [玩法录像 MP4](https://github.com/RezAIT00/evenfall/releases/download/v1.0.0/Evenfall_Gameplay.mp4) |
| [海隙 · Tidefall](https://x.com/AISuperDomain/status/2133179750399320086) · 2026-12-16 | Godot 4.7 · GPT-6.3 Astra | 中文配音的单人海洋科幻冒险。自由探索按 5 体验滑翔，按 6 进入轨道驾驶。仓库提供 Windows 和 macOS 发行包，自动生成的源码包只有介绍和图片。 | [下载页](https://github.com/win4r/Tidefall) · [完整视频](https://youtu.be/RCy5Gw_kjdE) |
| [CRITTERZ](https://x.com/OpenAI/status/2135014459173445999) · 2026-12-21 | Unreal · GPT-Ada | 在电影团队提供的资产基础上搭建可探索岛屿，含角色对话和挑战路线。 官方研究预览，两个项目共用一条发布帖，均有 Mac 和 Windows 包。 | [官方下载及演示](https://openai.com/index/next-generation-game-development/) |
| [多模型实时玩法原型](https://x.com/p_rabtsevich/status/2135870307613168029) · 2026-12-24 | Godot · Claude Opus 5.6 + Fable 5.2 + Astra 6.3 | 作者自创世界、故事与角色，结合 Tripo 和 Meshy，明确标为实时玩法。回复称暂未公开试玩。 | 见原帖 |
| [记录的地平线 · RPG 原型](https://x.com/Arm4x/status/2131809418475966744) · 2026-12-13 | UE 5.9 · GPT-6.3 Astra | 参考动画和资料搭建主城、周边地区及任务过场，留意探索和剧情之间的切换。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/log-horizon-unreal-game/) |
| [互动剧场](https://x.com/cemnahit/status/2132923594866901303) · 2026-12-16 | Unreal · GPT-6.3 Astra | 结合 ElevenLabs、NVIDIA 和 fal，探索虚拟角色如何实时回应玩家。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/facade-inspired-ai-interactive-drama/) |

## 运行与导出

建议实测　记录引擎版本与依赖，从工程启动原型，再对比目标平台的构建。

| 项目与来源 | 引擎与模型 | 观察重点 | 其他入口 |
| --- | --- | --- | --- |
| [Breakwater · 海上中继站](https://x.com/RezAIT00/status/2131490871396663501) · 2026-12-12 | Godot 4.5.1 · GPT-6.3 Astra | 同一张地图支持恢复通信、限时重启、航母战和无尽生存。网页四种模式齐全，Windows v1.0 只有第一种。预告使用脚本镜头。 | [网页试玩](https://rezait00.github.io/breakwater/) · [源码及下载](https://github.com/RezAIT00/breakwater) |
| [Cratershock](https://x.com/GosuCoder/status/2135208910369792393) · 2026-12-22 | Godot · Claude Opus 5.6 | 自写联网与体素地形系统。作者在原帖提供 Buildcade 测试资格信息，未确认目前是否仍开放。 | 见原帖 |
| [Dernier Relais](https://x.com/AllanLomie/status/2133465725465510296) · 2026-12-17 | 待核对 · Unreal + Three.js · GPT-6.3 Astra | 以喀麦隆村落为灵感的 FPS。作者同时列出浏览器界面、Three.js、fal 和 UE，各段渲染归属未细分。 | [视频收录页](https://agentplugins.pro/ai-games/gpt-6-3-astra/dernier-relais-cameroon-fps-demo/) |
