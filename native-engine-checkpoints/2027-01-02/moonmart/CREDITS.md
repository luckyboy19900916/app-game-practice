# Moon After Rain · 制作说明

本机实验项目。使用 Unreal Engine 5.9 及随引擎提供的第一人称蓝图模板、角色与输入。引擎许可和第三方声明见发行包中的 NOTICES.txt 和 Engine 目录内所附文件。

Unreal® Engine, Copyright 1998 – 2026, Epic Games, Inc. All rights reserved. Unreal® is a trademark or registered trademark of Epic Games, Inc. in the United States of America and elsewhere.

## 街角手冲

本轮自制的陶杯、铜壶、奶缸、手摇磨、托盘、餐具、拉花、路面修补、窗扇和鲜奶展示均由工程中的 Tools/*XXVI.mjs 生成。热气、雨后路面、釉面与木纹由材质节点生成。滴水声来自 Logic/dripXXVI.py，沿用项目原有的环境声和提示音。参考案例只作美术与玩法分析，没有加入游戏资产、源码或贴图。

## 美术与音效

第十一轮的雨伞行人和柯基由本项目建模，源文件保存在 Art/WalkerXI 和 Art/DogXI。步态、牵绳和问候动作用材质驱动。项圈响声由 Logic/tag.cjs 合成。

Moon Mart、月汐汽水、街口楼群、沿街商铺、标识、商品贴图、动态收银显示、公交站与 N7 夜班车为本项目制作。自行车、出租车和驾驶员使用 Blender 建模。Three.js 用于离线几何构建，许可证见源码 vendor/LICENSE。雨声、门与冷柜、收银提示、脚步、刹车与发车声均使用程序合成，未添加背景音乐。

白鹭七号为本项目在 Blender 中制作的原创渡轮，滨江步道、栈桥、江水材质和跨江桥由建模脚本及虚幻材质构建。铜铃、轮机和汽笛采用程序合成。

## 表面扫描素材

[Poly Haven](https://polyhaven.com/license) 以 CC0 提供以下贴图。本场景使用 2K 漫反射、DirectX 法线和粗糙度，并在 UE 材质中调整湿度、颜色和灯光响应。

- [Asphalt 02](https://polyhaven.com/a/asphalt_02)
- [Wood Table 001](https://polyhaven.com/a/wood_table_001) 用于第四轮柜台。
- [Concrete Pavement](https://polyhaven.com/a/concrete_pavement)
- [Dark Brick Wall](https://polyhaven.com/a/dark_brick_wall)
- [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004)

## 参考

[Backyard](https://github.com/RezAIT00/backyard) 的街道、杂货店和第一人称步行尺度用作视觉评审参考。未导入其游戏素材、关卡或源码。
