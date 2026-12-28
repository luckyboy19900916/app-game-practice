# 本仓实践与评估

[Demo 总表](DEMO-LIST.md) · [按开发方向查找](X-BY-USE.md) · [X 站外验证与待补](GAPS.md) · [作品验收条件](PLAN.md#目标)

2026-12-26 · 54 件作品，含 43 件展厅作品、9 件已下架和 2 件仅源码。每件只计一次。

[实践样板](#实践样板)与[下架作品复评](#下架作品复评)基于 [8adea54](https://github.com/luckyboy19900916/app-game-practice/tree/8adea54773de037acb1c20aed301ae00415be7b7)，其中 2 件同时属于两组。[逐项实践](#逐项实践)补充其余 43 件，基于 [92f4f10](https://github.com/luckyboy19900916/app-game-practice/tree/92f4f10bbe1e45eee1fea196d358370a24d7ff72)。

先看想复用的做法，再按记录复跑。结果包含误触、重试、停点和画面差距。作品能走到结尾，仍需另查画面、手感和真机表现。

本仓只记录实际测到的动作。模拟触控、逻辑测试、画面对照和真机试玩分开看。站外达标只依据同一 X 案例的操作记录。关联的 agent-skills 提供复用方法，链接不代表调用或验收通过。

## 本仓实践覆盖

本仓实测覆盖 20 / 20 个二级分类。共 41 项原型，20 个分类可以对照两种以上的做法。点击方向看对应作品，点击原型看实测动作与差距。

「作品复评」只统计实际评过该项能力的作品，一件作品可覆盖多个方向。「本仓原型」按 X 原帖的主分类统计，每个原型只计一次。

| 一级分类 | 二级分类 | 作品复评 | 本仓原型 | 可接手动作 | 原型评估 |
| --- | --- | ---: | ---: | ---: | --- |
| App 开发 | [UI 视觉设计](X-BY-USE.md#ui-视觉设计) | 1 | 2 | 19 | [四隅日常](../experiments/README.md#mosaic) · [暮色样式台](../experiments/README.md#tokens) |
| App 开发 | [页面与导航](X-BY-USE.md#页面与导航) | 0 | 2 | 19 | [沿途叫车](../experiments/README.md#trip) · [巡音唱片](../experiments/README.md#album) |
| App 开发 | [交互动效](X-BY-USE.md#交互动效) | 5 | 2 | 16 | [晚风到岸](../experiments/README.md#ticket) · [泊在晚霞里](../experiments/README.md#park) |
| App 开发 | [创意交互](X-BY-USE.md#创意交互) | 7 | 2 | 18 | [星印工坊](../experiments/README.md#vector) · [林间一笔](../experiments/README.md#terra) |
| App 开发 | [情绪与氛围](X-BY-USE.md#情绪与氛围) | 7 | 2 | 18 | [炉边夜读](../experiments/README.md#loft) · [溪岸四时](../experiments/README.md#brook) |
| App 开发 | [AI 与角色陪伴](X-BY-USE.md#ai-与角色陪伴) | 2 | 2 | 20 | [芽芽远足](../experiments/README.md#sprig) · [夜航听灯](../experiments/README.md#ember) |
| App 开发 | [数据与信息展示](X-BY-USE.md#数据与信息展示) | 1 | 2 | 18 | [会议室时间轴](../experiments/README.md#day) · [折线实验室](../experiments/README.md#trace) |
| App 开发 | [系统与设备能力](X-BY-USE.md#系统与设备能力) | 1 | 2 | 17 | [庭院灯语](../experiments/README.md#hearth) · [一瞥识字](../experiments/README.md#glance) |
| App 开发 | [完整产品流程](X-BY-USE.md#完整产品流程) | 1 | 2 | 20 | [方格小账](../experiments/README.md#ledger) · [顺延日程](../experiments/README.md#agenda) |
| 游戏开发 | [核心玩法](X-BY-USE.md#核心玩法) | 10 | 3 | 20 | [琉璃潮汐](../experiments/README.md#game) · [引灯深林](../experiments/README.md#glade) · [熄灯入弯](../experiments/README.md#grid) |
| 游戏开发 | [操作与手感](X-BY-USE.md#操作与手感) | 10 | 2 | 18 | [落地前一刻](../experiments/README.md#leap) · [巷口六球](../experiments/README.md#bat) |
| 游戏开发 | [角色与动画](X-BY-USE.md#角色与动画) | 7 | 2 | 18 | [绒尾攀架](../experiments/README.md#coil) · [风轮快递](../experiments/README.md#skate) |
| 游戏开发 | [场景与世界](X-BY-USE.md#场景与世界) | 9 | 2 | 18 | [雨巷灯市](../experiments/README.md#rain) · [雾杉邮轨](../experiments/README.md#trestle) |
| 游戏开发 | [光影与特效](X-BY-USE.md#光影与特效) | 4 | 2 | 16 | [余波街区](../experiments/README.md#pulse) · [潮埠灯谱](../experiments/README.md#prism) |
| 游戏开发 | [镜头与运镜](X-BY-USE.md#镜头与运镜) | 5 | 2 | 20 | [回潮引路](../experiments/README.md#reach) · [星桥放鸢](../experiments/README.md#span) |
| 游戏开发 | [关卡与成长](X-BY-USE.md#关卡与成长) | 1 | 2 | 16 | [折光灯港](../experiments/README.md#beacon) · [回声渡站](../experiments/README.md#echo) |
| 游戏开发 | [游戏 UI](X-BY-USE.md#游戏-ui) | 1 | 2 | 20 | [赤砂守望](../experiments/README.md#dune) · [风盐行囊](../experiments/README.md#satchel) |
| 游戏开发 | [互动叙事与绘本](X-BY-USE.md#互动叙事与绘本) | 39 | 2 | 18 | [风把信送到](../experiments/README.md#postcard) · [星落观测站](../experiments/README.md#lastlight) |
| 游戏开发 | [音效与音乐](X-BY-USE.md#音效与音乐) | 0 | 2 | 19 | [雪夜铃屋](../experiments/README.md#bell) · [榉木琴房](../experiments/README.md#actionkeys) |
| 游戏开发 | [游戏工程](X-BY-USE.md#游戏工程) | 1 | 2 | 18 | [零点中继](../experiments/README.md#relay) · [双港调度](../experiments/README.md#isles) |

<a id="只有一项原型的方向"></a>

## 同一方向的两种做法

这十个方向原先各有一个原型。现在两列都能直接接手操作。本机目录选「新增对照」可查看原片、前后两版实操及触屏模拟。站外一列只记录原作者的入口与已有操作证据。

| 开发方向 | 原有原型 | 新增原型 | 新增案例的 X 原帖与站外入口 | 对照问题 |
| --- | --- | --- | --- | --- |
| App 开发 · [交互动效](X-BY-USE.md#交互动效) | [晚风到岸](../experiments/index.html?mark=7.6#ticket) | [泊在晚霞里 · 8.62 秒接手](../experiments/index.html?mark=8.62#park) | [Tap to Park 车位预览 · Opus 5.6](https://x.com/nicoovance/status/2136472649240818016) · [入口待验证](https://nico-park.pages.dev) | 倒车时镜头切到俯视，车位仍在发光。和票卡旋转对照，转场中怎样让人一直认得操作目标？ |
| App 开发 · [创意交互](X-BY-USE.md#创意交互) | [星印工坊](../experiments/index.html?mark=37#vector) | [林间一笔 · 18.24 秒接手](../experiments/index.html?mark=18.24#terra) | [TreeGen Studio 场景编辑器 · Astra 6.3 与 Fable 5.2](https://x.com/SamGCoder/status/2132991409074704815) · [站外曾实测](https://samg-coder.github.io/ProcThreeTree/?view=scene) | 在地形上连续刷两笔草，再试一次平面轮廓合并。点一次撤销，各自应回到哪一步？ |
| App 开发 · [情绪与氛围](X-BY-USE.md#情绪与氛围) | [炉边夜读](../experiments/index.html?mark=14#loft) | [溪岸四时 · 20.53 秒接手](../experiments/index.html?mark=20.53#brook) | [Pocket World 冬日篝火 · 未注明模型](https://x.com/cipherwrk/status/2124465696025547212) · [站外曾实测](https://pocket-world1.vercel.app/) | 看溪边村落的季节变化。对照阁楼换景，天气和机位同时变化时，哪些环境状态应当保留？ |
| App 开发 · [AI 与角色陪伴](X-BY-USE.md#ai-与角色陪伴) | [芽芽远足](../experiments/index.html?mark=62.1#sprig) | [夜航听灯 · 32.89 秒接手](../experiments/index.html?mark=32.89#ember) | [Anderswelt 角色语速与表情 · Astra 6.3 搭建](https://x.com/BenitodiLorenzo/status/2134761108313698448) · [站外曾实测](https://anderswelt-schamanenfeuer.equallyric132.chatgpt.site/) | 看角色说话时的嘴形和视线。和换装反馈对照，打断对话后怎样回到自然的待机姿势？ |
| 游戏开发 · [操作与手感](X-BY-USE.md#操作与手感) | [落地前一刻](../experiments/index.html?mark=6#leap) | [巷口六球 · 24 秒接手](../experiments/index.html?mark=24#bat) | [Desi Arcade 街头板球 · Opus 5.6](https://x.com/ParikshitK_/status/2136487817970950423) · [站外曾实测](https://pkhanna123.github.io/desi-arcade/) | 对照板球收圈和平台跳跃。输入早一拍或晚一拍时，玩家能从动作中看出原因吗？ |
| 游戏开发 · [角色与动画](X-BY-USE.md#角色与动画) | [绒尾攀架](../experiments/index.html?mark=2.7#coil) | [风轮快递 · 34.8 秒接手](../experiments/index.html?mark=34.8#skate) | [MicroDuck 滑板跳跃与空中特技 · Astra 6.3](https://x.com/asub927/status/2134876932911305030) · [站外曾实测](https://microduck.ribbedglove1024.chatgpt.site/) | 看滑板角色从腾空回到地面。对照前爪攀沿，落地前打断动作时如何保持接触点稳定？ |
| 游戏开发 · [场景与世界](X-BY-USE.md#场景与世界) | [雨巷灯市](../experiments/index.html?mark=6.05#rain) | [雾杉邮轨 · 18 秒接手](../experiments/index.html?mark=18#trestle) | [Trestle & Timber 季节与时段 · Astra 6.3](https://x.com/thejsnode/status/2134398098067640321) · [入口待验证](https://trestle-and-timber.angelrod.workers.dev/) | 看列车经过雪镇亮窗和站台。对照雨巷遮挡，运动中的前景怎样帮助判断远近和可走区域？ |
| 游戏开发 · [光影与特效](X-BY-USE.md#光影与特效) | [余波街区](../experiments/index.html?mark=8.55#pulse) | [潮埠灯谱 · 4.2 秒接手](../experiments/index.html?mark=4.2#prism) | [同机位十种光照氛围 · Three.js](https://x.com/BeyondTheBoxCN/status/2134717975403827332) · [入口待验证](https://blog.lumio.games/lighting/) | 看同一街角从暮色转入雨夜，再到街区里引爆毒雾。反光和烟雾遮住目标时，哪些轮廓还要看得清？ |
| 游戏开发 · [镜头与运镜](X-BY-USE.md#镜头与运镜) | [回潮引路](../experiments/index.html?mark=16.2#reach) | [星桥放鸢 · 7.23 秒接手](../experiments/index.html?mark=7.23#span) | [ÁMBAR 城市与灯船运镜 · GPT-6.3](https://x.com/xyzpixels/status/2134860610647298402) · [站外曾实测](https://t9t9.github.io/Ambar/?lang=en) | 看镜头跟着角色滑过高架与楼群。对照桥头跟随，近景遮挡时镜头应移开多远、何时回到角色？ |
| 游戏开发 · [互动叙事与绘本](X-BY-USE.md#互动叙事与绘本) | [风把信送到](../experiments/index.html?mark=12.5#postcard) | [星落观测站 · 10.8 秒接手](../experiments/index.html?mark=10.8#lastlight) | [Last Commit 选章与续读 · Astra 6.3 用于预告片](https://x.com/Shuyang9/status/2134713385057190123) · [站外曾实测](https://shuyangl.com/last-commit/en/) | 从校舍前升空，再回到目录。和邮戳回执对照，怎样让人认出已读章节和不同结局？原片是预告，选章与续读另见站外操作记录。 |

其中[八项精修](../experiments/README.md#eight-review)可对照原片、上轮实录与本轮实操。展厅搜索「八项精修」，或在本机视频目录的「原型」中选择同名状态。

## 从 X 参考到本仓试验

以下原型单独实测，不计入上方作品数量和站外达标数。用本地展厅打开对应方向，或从[试验页](../experiments/index.html)选择时间点接手。

| 方向 | 原型与评估 | 原片对照 | 实现与技能 | 已验证 | 改进方向 |
| --- | --- | --- | --- | --- | --- |
| App 开发 · UI 视觉设计 | [四隅日常](../experiments/README.md#mosaic) | [X](https://x.com/Ethanm876/status/2136153179528262021) · [9.67 秒接手](../experiments/index.html?mark=9.67#mosaic) | [独立手势、点阵读数、波面裁切与卡片弹簧](../experiments/mosaic.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　83 → 95 / 100　画面 42/45 · 运动 24/25 · 交互 29/30。两指同时把水位从 4 拖至 8、把图鉴从 01 翻至 02。松手没有再加水，撤回一杯保留页码。锁后看不到预览，解锁后封面顺序不变。 | 实测窄屏指腹点选与不同字号下的命中率，比较后排卡片露出宽度。 |
| App 开发 · UI 视觉设计 | [暮色样式台](../experiments/README.md#tokens) | [X](https://x.com/NekenaRayane/status/2132554970406723970) · [21.3 秒接手](../experiments/index.html?mark=21.3#tokens) | [颜色、间距与动效共用一组样式变量，组件状态与样式历史分开保存](../experiments/tokens.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　87 → 89 / 100　画面 39/45 · 运动 22/25 · 交互 28/30。桌面试过禁用、重选、撤销、下载与异页载入。模拟触屏完成选色、调节间距、明暗对照和检查导出项。 | 把解析后的实际色值放在描边变量旁，固定大字号切换时的选项位置。 |
| App 开发 · 页面与导航 | [沿途叫车](../experiments/README.md#trip) | [X](https://x.com/flowwitkingsley/status/2133331321695146208) · [31.6 秒接手](../experiments/index.html?mark=31.6#trip) | [行程状态、路面透视与到达倒计时](../experiments/trip.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 从 250 米到 130 米实测 6.0 秒，原片两处相隔 6.4 秒。等候延续倒计时，取消不入历史。 | 接入真实定位并核对失联、改道和司机取消时的恢复路径。 |
| App 开发 · 页面与导航 | [巡音唱片](../experiments/README.md#album) | [X](https://x.com/1998design/status/1952065168135082069) · [6 秒接手](../experiments/index.html?mark=6#album) | [共享封面、手势中断、底栏分层与滚动定位](../experiments/album.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　87 → 93 / 100　画面 42/45 · 运动 22/25 · 交互 29/30。依次展开六张封面。短拖回弹，侧拖归位。检索 blue 后进入、选曲和返回，四个结果仍在。 | 对照真机侧滑返回与触屏快速反向拖动。 |
| App 开发 · 交互动效 | [晚风到岸](../experiments/README.md#ticket) | [X](https://x.com/philipcdavis/status/1516445200213716996) · [7.6 秒接手](../experiments/index.html?mark=7.6#ticket) | [单张票面的阻尼动画与双指锚点切换](../experiments/ticket.js) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 在第 1、4、8、18、40 帧按住，位姿冻结。移开一指、取消、连续反向和减少动态效果均可收尾。 | 在实体手机上比较边缘返回手势、触控延迟和单指倾斜灵敏度。 |
| App 开发 · 交互动效 | [泊在晚霞里](../experiments/README.md#park) | [X](https://x.com/nicoovance/status/2136472649240818016) · [8.62 秒接手](../experiments/index.html?mark=8.62#park) | [车身、轮胎、挡位与预测轨迹共用时间轴。车灯按左右两盏和镜头的夹角分别变亮，水洼分段接收倒影。进度条按拖动方向预告下一镜，按下到松开之间操作改变就取消这次点击。](../experiments/park.js) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) · [reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) | 同屏评估　上轮 89 → 本轮 90 / 100　画面 40/45 · 运动 22.5/25 · 交互 27.5/30　独立评分 89、91 · 初版 85。桌面 8.65 秒倒入 A 位，暂停后拖回跟车视角，再回到俯视。17.45 秒已停稳，17.95 秒点驶出，18.43 秒为 D 挡。模拟触屏走完 A、B 两侧。补测 B 位调头中途反转，来回拖动进度条。 | 降低虚车车顶不透明度，保留前后灯差异，便于读出邻车间距。换逆光条件，观察车漆、灯芯和地面倒影能否同时看清。 |
| App 开发 · 创意交互 | [星印工坊](../experiments/README.md#vector) | [X](https://x.com/dt_sqr/status/2136122559183622653) · [37 秒接手](../experiments/index.html?mark=37#vector) | [图层编辑、轮廓布尔运算与透明导出](../experiments/vector.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 钢笔闭合、联合和减去顶层。桌面和触控模拟各导出 SVG、PNG，四份星心透明、圆身不透明。 | 补充贝塞尔曲线、文件导入及高密度节点的性能实测。 |
| App 开发 · 创意交互 | [林间一笔](../experiments/README.md#terra) | [X](https://x.com/SamGCoder/status/2132991409074704815) · [28.27 秒接手](../experiments/index.html?mark=28.27#terra) | [笔圈命中地表后更新地形、路面和植被。单株编号、树高和俯视图共享选择。相邻两笔按路面是否连通决定能否走过去，水面和擦掉的缺口都会断路。](../experiments/terra.js) · [reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　上轮 86 → 本轮 89.5 / 100　画面 39.5/45 · 运动 22.5/25 · 交互 27.5/30　独立评分 88、91 · 初版 81。桌面刷草后撤销、重做，再种三棵树，刷出林带，切到斜阳试玩。模拟触屏能取消一笔，移树入水会提示上岸。补测把蓝杉 #5 调到 11.9 米，删除再撤销，原高度和编号都恢复。 | 随观察距离淡化网格，在着色笔刷内降低线条对比度。换更长的弯路，比较绕水和沿陡坡行走的效果。 |
| App 开发 · 情绪与氛围 | [炉边夜读](../experiments/README.md#loft) | [X](https://x.com/davit__yan/status/2133989492792983679) · [14 秒接手](../experiments/index.html?mark=14#loft) | [几何投影、物体拾取与分区光照](../experiments/loft.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [game-audio-soundscape](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-audio-soundscape/SKILL.md) | 同屏评估　81 → 92 / 100　画面 41/45 · 运动 23/25 · 交互 28/30。桌面与触屏模拟点书选 10 秒，暂停后换到二层，回厅熄灯后恢复。切走、失焦、熄火、到时均关闭炉声。停看原片后接手不扣阅读时间。 | 复测不同设备的拖动顺滑度及真实扬声器下的环境声。 |
| App 开发 · 情绪与氛围 | [溪岸四时](../experiments/README.md#brook) | [X](https://x.com/cipherwrk/status/2124465696025547212) · [20.53 秒接手](../experiments/index.html?mark=20.53#brook) | [共用一座三维山谷，分别插值四季植被、天气、日照与观察机位](../experiments/brook.js) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) | 同屏评估　82 → 91 / 100　画面 42/45 · 运动 22/25 · 交互 27/30。桌面从小雨切到雷雨，保留天气换季，转到篝火，再看红衣人过桥。模拟触屏先从 18:06 拖到 21:27，再向上移出轨道，横拖 16 像素调到 21:31，换成雪天后机位还在火边。 | 把木桥移到取景中央，按控制栏高度留足码头的空间。让水面映出碎开的天光，再看人物是否仍好辨认。 |
| App 开发 · AI 与角色陪伴 | [芽芽远足](../experiments/README.md#sprig) | [X](https://x.com/ani1port/status/2133212770598588467) · [62.1 秒接手](../experiments/index.html?mark=62.1#sprig) | [分层角色动画、场景状态和双轮接地](../experiments/sprig.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md) | 同屏评估　83 → 92 / 100　画面 41/45 · 运动 23/25 · 交互 28/30。两次铃波使刺栗体力从 12 到 6 再到 0。草地带回 9 星，小车三次起跳收 37 星，到家累计 46。 | 比较不同手机屏幕上坡顶和落点的可见时间，复测方向切换后双轮接地。 |
| App 开发 · AI 与角色陪伴 | [夜航听灯](../experiments/README.md#ember) | [X](https://x.com/BenitodiLorenzo/status/2134761108313698448) · [32.89 秒接手](../experiments/index.html?mark=32.89#ember) | [两条预设对白各记当前问题、音节时钟和字数。音节驱动唇形与下颌，微笑牵动面颊和眼角。拖动松手后，眼睛先回正，头和肩颈随后跟上。](../experiments/ember.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) | 同屏评估　上轮 87 → 本轮 87.5 / 100　画面 40.5/45 · 运动 21/25 · 交互 26/30　独立评分 87、88 · 初版 82。桌面 20.50 秒按空格停在「我女儿。我出海」，21.23 秒续说，21.97 秒可见「时」字下方的短线。模拟触屏先后停下灯和船，再回到两段各自的续字。 | 让笑容回落时颊部和眼角比嘴角稍迟放松，呼吸带动衣领。停在同一句的不同位置，观察续字和侧脸变化。 |
| App 开发 · 数据与信息展示 | [会议室时间轴](../experiments/README.md#day) | [X](https://x.com/leoglisteningx/status/2136326944614727907) · [24.3 秒接手](../experiments/index.html?mark=24.3#day) | [手绘楼层、镜头移动与预约区间判断](../experiments/daylight.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) | 三层 14 间逐一点击。桌面和窄屏验证 09:34–09:49 短会，刷新后从楼层热力图点入查单并撤销。 | 导入真实楼层图，用两台设备同时提交同一时段，检查冲突与撤销。 |
| App 开发 · 数据与信息展示 | [折线实验室](../experiments/README.md#trace) | [X](https://x.com/gauravisnotme/status/2130748996767699362) · [47.5 秒接手](../experiments/index.html?mark=47.5#trace) | [同一组实验驱动时间游标、图表与列表，按记录编号保留选择](../experiments/trace.js) · [product-loop](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/product-loop/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　87 → 92 / 100　画面 42/45 · 运动 21/25 · 交互 29/30。桌面和模拟触屏都验证了 T09 对 T08、T10 对 T09、空筛选恢复。触屏按住 T02，移到 T04 再松手打开。 | 放慢推断原因的揭晓。为窄屏三个并入节点补可展开的短名。 |
| App 开发 · 系统与设备能力 | [庭院灯语](../experiments/README.md#hearth) | [X](https://x.com/philfreo/status/2133066072471351784) · [24.5 秒接手](../experiments/index.html?mark=24.5#hearth) | [共用三维坐标的剖层、标签拾取与房间面板](../experiments/hearth.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　81 → 93 / 100　画面 40/45 · 运动 24/25 · 交互 29/30。选客厅后从俯视转到正面，地面、房签与面板始终对应。窄屏工具条随底栏抬升。全屋关闭再撤销，恢复 5 盏灯和 2 台风扇。 | 用房间密集时的斜俯视对照遮挡与可读性。接入真设备前还要验证离线、回执和设备冲突。 |
| App 开发 · 系统与设备能力 | [一瞥识字](../experiments/README.md#glance) | [X](https://x.com/graceglabs/status/2134212505207795926) · [5.25 秒接手](../experiments/index.html?mark=5.25#glance) | [预览、放大卡和练习页共用词条编号，记录每个词揭到哪一步](../experiments/glance.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [product-loop](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/product-loop/SKILL.md) | 同屏评估　91 → 92 / 100　画面 40/45 · 运动 24/25 · 交互 28/30。桌面和模拟触屏核对屏内与外卡、提前分拣、撤回与重载。键盘完成六词、撤回最后一词、重开。 | 增加窄屏词卡主次对比，保留提前分拣时的点字提示和撤销入口。 |
| App 开发 · 完整产品流程 | [方格小账](../experiments/README.md#ledger) | [X](https://x.com/santizapatadev/status/2134072033814388851) · [26.8 秒接手](../experiments/index.html?mark=26.8#ledger) | [方格纸分栏、按分记账、表单校验与离线恢复](../experiments/ledger.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [product-loop](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/product-loop/SKILL.md) | 同屏评估　88 → 93 / 100　画面 42/45 · 运动 22/25 · 交互 29/30。桌面完成超额纠正与刷新复查，触屏模拟完成另建顾客、精确到分的入账、撤销和重开。 | 检查系统输入法弹出时金额与提示的可见性，验证多窗口同时编辑。 |
| App 开发 · 完整产品流程 | [顺延日程](../experiments/README.md#agenda) | [X](https://x.com/hexsprite/status/2133201227987259823) · [6.8 秒接手](../experiments/index.html?mark=6.8#agenda) | [先合并忙时，再按优先级逐项填入最早的连续空档，试排与提交共用算法](../experiments/agenda.js) · [app-design-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/app-design-pipeline/SKILL.md) · [product-loop](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/product-loop/SKILL.md) | 同屏评估　90 → 91 / 100　画面 42/45 · 运动 21/25 · 交互 28/30。桌面实测输入、编辑、重载与撤销。模拟触屏修改工时，拦住超时任务，改短后能提交。 | 让卡片从待办行移入时间轴，区分正在排程和没有空档，验证软键盘遮挡。 |
| 游戏开发 · 核心玩法 | [琉璃潮汐](../experiments/README.md#game) | [X](https://x.com/python_spaces/status/2136519393626722422) · [30.5 秒接手](../experiments/index.html?mark=30.5#game) | [固定步长碰撞、分裂条件与落球提示](../experiments/shards.js) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) | 居中演示清屏前 1,712 个运行帧，含 638 帧超过 15 球，提示文字均在球场外。另测暂停、后台冻结、失败与重开。 | 让新玩家独立触发首次分裂，记录对落球光圈的理解和剩余 105 块时的收尾体验。 |
| 游戏开发 · 核心玩法 | [引灯深林](../experiments/README.md#glade) | [X](https://x.com/danjan_design/status/2135016187318915499) · [2.4 秒接手](../experiments/index.html?mark=2.4#glade) | [冷暖分层、网面收缩和桥面通行判定](../experiments/glade.js) · [game-art-2d-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-art-2d-pipeline/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) | 同屏评估　86 → 94 / 100　画面 42/45 · 运动 23/25 · 交互 29/30。两端可分别击中。只松一端时通道仍被拦住，收网后可登台。射偏和撤回可重试。 | 在小屏上检查第一次接触的玩家能否在不读提示时辨别丝结和可到达的地方。 |
| 游戏开发 · 核心玩法 | [熄灯入弯](../experiments/README.md#grid) | [X](https://x.com/nitzanwilnai/status/2134471794023391685) · [38.3 秒接手](../experiments/index.html?mark=38.3#grid) | [车辆网格投影、独立走线和制动反馈](../experiments/grid.js) · [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) | 同屏评估　79 → 91 / 100　画面 39/45 · 运动 23/25 · 交互 29/30。桌面和触屏模拟均从第 14 位升到第 8 位。另一次桌面操作拿到第 1 位。提前发车会抢跑，不刹车在 375 米处侧撞退赛。 | 复测小屏快速追车时刹车距离的辨认和慢设备上的输入时序。 |
| 游戏开发 · 操作与手感 | [落地前一刻](../experiments/README.md#leap) | [X](https://x.com/DanielZambrini/status/2133641863370559870) · [6 秒接手](../experiments/index.html?mark=6#leap) | [固定毫秒步进、两道共用输入与实测时机回放](../experiments/leap.js) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md) | 同屏评估　91 → 95 / 100　画面 43/45 · 运动 23/25 · 交互 29/30。同一次提前 70 ms 的实测输入，清零缓冲会错过，恢复后又能摘星。提前 140 ms 时，100 ms 缓冲过期，改为 160 ms 后下道摘星。 | 在触控真机测量从按下到显示的延时，检查低帧率下的输入采样。 |
| 游戏开发 · 操作与手感 | [巷口六球](../experiments/README.md#bat) | [X](https://x.com/ParikshitK_/status/2136487817970950423) · [24.4 秒接手](../experiments/index.html?mark=24.4#bat) | [投手直臂过顶出球。按下锁定偏差，抢挥会从球上方扫空，擦边时板尖带球贴地滚出，正中时多停一拍。左窗扇回弹，卷纸飘向楼下伸出的手。右顶铜轴闪亮后竹杆弯下。长打越过六分牌就记分。](../experiments/bat.js) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) · [reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) | 同屏评估　上轮 88 → 本轮 90 / 100　画面 40/45 · 运动 22/25 · 交互 28/30　独立评分 88、92 · 初版 83。桌面前三球分别击中左窗、右侧屋顶和越顶，依次加 5、10 和 6 分。再试过早、擦边和过晚，打完六球共 28 分，失门一次。模拟触屏暂停恢复后打中左窗，再试晚击、漏接和擦边。 | 追球时让目标牌在球靠近时缩小淡出，给逆光球加外描边。换不同刷新率的手机，实测起板时间和触控延迟。 |
| 游戏开发 · 角色与动画 | [绒尾攀架](../experiments/README.md#coil) | [X](https://x.com/Jung_Que/status/2128350428756922674) · [2.7 秒接手](../experiments/index.html?mark=2.7#coil) | [双支点约束、分段脊背与拖尾、接触判断和跟随镜头](../experiments/coil.js) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) | 同屏评估　90 → 91 / 100　画面 41/45 · 运动 22/25 · 交互 28/30。同一台面，拖到侧面会收回，够到上沿才可换撑。取两卷金线后反向回窝。 | 逐帧对照换撑时后脚轨迹与尾尖的延迟，增加急停后的衔接姿态。 |
| 游戏开发 · 角色与动画 | [风轮快递](../experiments/README.md#skate) | [X](https://x.com/asub927/status/2134876932911305030) · [32.13 秒接手](../experiments/index.html?mark=32.13#skate) | [轨道用前后两轴对齐切线。选线时肩先转，板轴继续磨轨。用实际横移速度预判抵达墩脚的轮位，提前把红叉画在路面。](../experiments/skate.js) · [reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) | 同屏评估　上轮 88 → 本轮 85.5 / 100　画面 39.5/45 · 运动 21/25 · 交互 25/30　独立评分 85、86 · 初版 88。桌面 3.60 秒低空翻板失败，7.57 秒在金坡后侧翻，接住右轨。只按一次左移会撞墩，从 209 米重来后能送达。另用相同键盘和模拟触屏输入各试一次，两版连按左移都能接左轨。 | 翻板顶点让板离脚更远，压低跟拍俯角，保留角色剪影。换右手和左手试同一窄弯，看首次滑行会不会误判轮宽。 |
| 游戏开发 · 场景与世界 | [雨巷灯市](../experiments/README.md#rain) | [X](https://x.com/Howaboua/status/2134753528682066344) · [6.05 秒接手](../experiments/index.html?mark=6.05#rain) | [斜俯视投影、障碍寻路、雨丝光池与分层遮挡](../experiments/rain.js) · [game-art-2d-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-art-2d-pipeline/SKILL.md) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [web-game-perf-mobile-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/web-game-perf-mobile-opt/SKILL.md) | 同屏评估　86 → 88 / 100　画面 39/45 · 运动 21/25 · 交互 28/30。先去石池会提示缺少的灯。沿街点亮茶棚、伞铺、后巷后再回石池，才能放灯。 | 在深色与高亮屏幕上检查地砖、棚影和湿面的明度过渡。 |
| 游戏开发 · 场景与世界 | [雾杉邮轨](../experiments/README.md#trestle) | [X](https://x.com/thejsnode/status/2134398098067640321) · [18 秒接手](../experiments/index.html?mark=18#trestle) | [两条环线按弧长定位车轮。快车距站 10 米时平滑降到巡航速度，制动键和三角共用车门停车预测。林坡、树根和积雪共用一张起伏地表，切换雪夜时先升起街屋，再依次亮窗。](../experiments/trestle.js) · [reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) | 同屏评估　上轮 83 → 本轮 88.5 / 100　画面 39.5/45 · 运动 22/25 · 交互 27/30　独立评分 88、89 · 初版 76。桌面 24.20 秒才制动，过杆后倒车，28.90 秒投袋，30 秒签收。模拟触屏加速后，两版都在制动键亮黄 20 帧后按下。旧版过杆 1.8 米，邮袋留在车上。本轮过杆 0.5 米，能签收。 | 把触屏车门指针和制动区移近轨边，放大速度和距离刻度，减少上下扫视。换几种屏宽，让初次操作的人不读说明试一次制动。 |
| 游戏开发 · 光影与特效 | [余波街区](../experiments/README.md#pulse) | [X](https://x.com/AureliusBuilds/status/2134729930458148959) · [8.55 秒接手](../experiments/index.html?mark=8.55#pulse) | [固定步长战斗、范围命中与分层粒子](../experiments/pulse.js) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) | 同一场地验证四种命中状态。首局 13.1 秒清场，次局只引爆一次，10.1 秒落败。 | 在低端手机上对照密集粒子的帧耗与预警圈可读性。 |
| 游戏开发 · 光影与特效 | [潮埠灯谱](../experiments/README.md#prism) | [X](https://x.com/BeyondTheBoxCN/status/2134717975403827332) · [5.1 秒接手](../experiments/index.html?mark=5.1#prism) | [分层绘制窗光和树影，按物体落脚点和石面起伏反射，实时叠加海雾与降水](../experiments/prism.js) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　84 → 90 / 100　画面 39/45 · 运动 23/25 · 交互 28/30。误点倒影只起水纹。模拟触屏按船滑开可取消，浓雾下点船出现刻度提示，降雾后重试能升旗。再转灯、降湿度、切换夜景，橙旗仍在。 | 单独调水洼边缘的反光，让灯笼倒影在湿石旁仍可辨认。再按远近减淡雾中岸链的轮廓。 |
| 游戏开发 · 镜头与运镜 | [回潮引路](../experiments/README.md#reach) | [X](https://x.com/thomas_guilcher/status/2123191800701870122) · [16.2 秒接手](../experiments/index.html?mark=16.2#reach) | [独立视差绘景、方向前瞻、机关与检查点](../experiments/reach.js) · [game-art-2d-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-art-2d-pipeline/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) | 同屏评估　80 → 93 / 100　画面 41/45 · 运动 23/25 · 交互 29/30。开闸、取火、折返点灯。漏跳后回到桥头，第二次跳过断口。触屏模拟按住向右落水，回档后没有自行前行。松开再按，同时用第二个触点跳过。 | 在实体手机上验证断口预警能否留够反应时间，检查缩小后的脚底与岩石边界。 |
| 游戏开发 · 镜头与运镜 | [星桥放鸢](../experiments/README.md#span) | [X](https://x.com/xyzpixels/status/2134860610647298402) · [7.23 秒接手](../experiments/index.html?mark=7.23#span) | [离舱时镜头绕过车沿，跟着驿使斜穿桥拱。铜肋贴着右翼掠过，蓝色车棚在靴下放大，越过横索后能看见另一条索道上的暖灯车。转向时翼膜起伏，翼梢和围巾晚于肩膀回摆。青点预报与实飞共用升力、惯性和越索判定。](../experiments/span.js) · [reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　上轮 84 → 本轮 86.5 / 100　画面 39.5/45 · 运动 21.5/25 · 交互 25.5/30　独立评分 85、88 · 初版 68。桌面 9.47 秒向右滑、10.85 秒回中，14.45 秒已落桥。再次起飞后提前收翼，26.04 秒落空，27.11 秒回到拱前。模拟触屏先失败，重试从 14.25 秒右滑 49 像素，15.65 秒回中，第二次落桥。 | 让飞行中段更贴近车顶，在保证可见落点时增加近物掠过。换手、换屏宽，看首次起飞能否读懂预计落点。 |
| 游戏开发 · 关卡与成长 | [折光灯港](../experiments/README.md#beacon) | [X](https://x.com/chongdashu/status/2134692979327787337) · [17.88 秒接手](../experiments/index.html?mark=17.88#beacon) | [立体港口投影、光路求解与关卡存档](../experiments/beacon.js) · [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) | 八关三星，最少 2–6 步。撤销时平台与闸门复位，刷新后可续玩。 | 让首次接触的玩家尝试第四关，观察是否能自行读懂粉色分光镜。 |
| 游戏开发 · 关卡与成长 | [回声渡站](../experiments/README.md#echo) | [X](https://x.com/0x_mott/status/2118017334598124009) · [15.9 秒接手](../experiments/index.html?mark=15.9#echo) | [以固定时间步记录脚步，按同一时刻重新计算影子、巡检艇和桥的位置](../experiments/echo.js) · [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) | 同屏评估　88 → 92 / 100　画面 41/45 · 运动 23/25 · 交互 28/30。两套布局都通过三站，第三站在船道被截住后回看并重新登船，旧的两条回声保留。 | 靠近桥面时调整视角，减少头部与巡检艇在投影上的假碰撞。 |
| 游戏开发 · 游戏 UI | [赤砂守望](../experiments/README.md#dune) | [X](https://x.com/artificialgent/status/2131159677245517849) · [18.42 秒接手](../experiments/index.html?mark=18.42#dune) | [地图和触控坐标映射、波次模拟与射程反馈](../experiments/dune.js) · [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) | 同屏评估　82 → 88 / 100　画面 38/45 · 运动 22/25 · 交互 28/30。同样的塔和开销，只改一次技能落点。命中蝎王获三星，落空则被突破，生命从 6 降至 0。 | 检查窄屏提示线跨越泉眼时的可读性，让密集敌群的短血条错开。 |
| 游戏开发 · 游戏 UI | [风盐行囊](../experiments/README.md#satchel) | [X](https://x.com/StormIsleProduc/status/2126239667955851311) · [11.5 秒接手](../experiments/index.html?mark=11.5#satchel) | [行囊前四格直接作为快捷栏，施放冷却跟随物品编号](../experiments/satchel.js) · [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) | 同屏评估　90 → 89 / 100　画面 39/45 · 运动 21/25 · 交互 29/30。桌面与模拟触屏都试过交换、移空格、丢到窗口外、冷却跟随和送信。桌面重试保留排序并二次送达。 | 行囊打开时保留目标方向，拾取前加长角色向物品靠近的距离。 |
| 游戏开发 · 互动叙事与绘本 | [风把信送到](../experiments/README.md#postcard) | [X](https://x.com/cryptowluha/status/2128612954425942030) · [12.5 秒接手](../experiments/index.html?mark=12.5#postcard) | [逐字对白与逐笔批注、分层像素场景、分支书签与只读回看](../experiments/postcard.js) · [interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [sprite-animation-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/sprite-animation-pipeline/SKILL.md) | 同屏评估　83 → 90 / 100　画面 41/45 · 运动 20/25 · 交互 29/30。选下行送出纸飞机，翻面获得归岛船票。换个回答可点亮灯塔，两个结局各自保存在投递簿。 | 对照人物近景时的表情和退场距离，扩充上肢姿势与道具交接。 |
| 游戏开发 · 互动叙事与绘本 | [星落观测站](../experiments/README.md#lastlight) | [X](https://x.com/Shuyang9/status/2134713385057190123) · [10.8 秒接手](../experiments/index.html?mark=10.8#lastlight) | [序幕由镜头轨迹串起桥、灯柱和庭院。场景动作、手札和已读书签分别记录。铜针从手掌转到针槽，灯和风鸢各有动作，回看时可以重选。](../experiments/lastlight.js) · [interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [reference-video-to-threejs](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/reference-video-to-threejs/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) | 同屏评估　上轮 89 → 本轮 88.5 / 100　画面 40/45 · 运动 22.5/25 · 交互 26/30　独立评分 86、91 · 初版 86。桌面取针、翻手札、选纸鸢，27.80 秒嵌针亮盘，31.27 秒回到纸鸢回信。模拟触屏先留灯再放鸢。22.90 秒鲸尾亮起，23.70 秒目录显示两封都已收到，可分别回看。 | 开场把白鸽与风标移到天空负空间，人物晚半拍进入。换小屏做第一次阅读，观察取针后能否找到校星入口。 |
| 游戏开发 · 音效与音乐 | [雪夜铃屋](../experiments/README.md#bell) | [X](https://x.com/devloperhs/status/2134358495701143691) · [12.4 秒接手](../experiments/index.html?mark=12.4#bell) | [透视投影、深度遮挡、玻璃反光与 Web Audio 合成](../experiments/bell.js) · [game-audio-soundscape](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-audio-soundscape/SKILL.md) · [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) | 同屏评估　78 → 91 / 100　画面 41/45 · 运动 22/25 · 交互 28/30。转动鼓座，从不同方位寻找三枚铃，敲击后亮灯。静音时仍可通过光效判断命中。 | 对照真机敲击位置与出声时刻，检查外放和蓝牙设备的尾音。 |
| 游戏开发 · 音效与音乐 | [榉木琴房](../experiments/README.md#actionkeys) | [X](https://x.com/juanbeniteza/status/2133568659427590447) · [8.2 秒接手](../experiments/index.html?mark=8.2#actionkeys) | [88 键、连杆和铰接指架共用空间投影，按接触点记录按压和制音](../experiments/actionkeys.js) · [game-audio-soundscape](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-audio-soundscape/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) | 同屏评估　79 → 87 / 100　画面 39/45 · 运动 20/25 · 交互 28/30。桌面实测按住换角、滑键、静音、错按后重试。模拟触屏双指分别松键，三个校验阶段通过。 | 改进快速跨区时指架的预备姿势，细化白键表面的磨损和局部反光。 |
| 游戏开发 · 游戏工程 | [零点中继](../experiments/README.md#relay) | [X](https://x.com/IRONY_the_game/status/2132554396475203629) · [5.3 秒接手](../experiments/index.html?mark=5.3#relay) | [横向透视跟随、终端转场、分槽存储与版本转换](../experiments/relay.js) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) · [web-game-perf-mobile-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/web-game-perf-mobile-opt/SKILL.md) | 同屏评估　81 → 90 / 100　画面 39/45 · 运动 22/25 · 交互 29/30。桌面和触屏模拟均写入两槽、取消覆盖，刷新读回后乘梯通关。 | 对照实际升级安装前后的存档保留情况，验证小屏快捷操作。 |
| 游戏开发 · 游戏工程 | [双港调度](../experiments/README.md#isles) | [X](https://x.com/ctnicholasdev/status/2133212898059301289) · [7.3 秒接手](../experiments/index.html?mark=7.3#isles) | [轨段按列车占用，双标签通过同源频道共享调度，镜头分开控制](../experiments/isles.js) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) · [web-game-perf-mobile-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/web-game-perf-mobile-opt/SKILL.md) | 同屏评估　89 → 86 / 100　画面 37/45 · 运动 22/25 · 交互 27/30。竖屏重开先保留一局，再确认清空。两个同源标签同时确认修桥只收一次钱，刷新重连后仍能结算和拒绝重开。 | 给车站和对向车留出视野，延长卸货停顿。在刷新一端也提示重新入席。 |

## 实践样板

| 方向 | 样板 | 可以学什么 | 实测结果 | 关联技能 |
| --- | --- | --- | --- | --- |
| App 开发 · 交互动效 | [折页观察站](practices/folio-observatory.md) · 已下架 | 连续操作折页时保留弹簧速度，撤销时一起恢复顺序、展开状态和焦点。 | 三连点后展开，滑动只滚动，减少动态效果时直接收尾。移除再撤销后焦点回到原条目。9 项逻辑测试通过。 | [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) · [ui-draft-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/ui-draft-pipeline/SKILL.md) |
| App 开发 · UI 视觉设计 | [星期六去野餐](practices/picnic-list.md) · 展厅 | 用相邻选项做反例，检查引导式清单扩大点击范围后会不会替用户勾错行。 | 390 × 780 下，点气球也会勾上冰淇淋，进度从 2/4 变成 3/4。4 项资源自检均通过。 | [interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) |
| 游戏开发 · 核心玩法 | [苔桥守望](practices/mossbridge-watch.md) · 已下架 | 先模拟每种换塔方案再给败局建议，让玩家只改一个决策就能检验原因。 | 第 3 波失守。只把 2 号弓塔改为雾灯神龛，城门余 2/5，回放一致。170 个可换一塔翻盘的败局均给出有效建议。 | [game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md) |
| 游戏开发 · 光影与特效 | [汀岸晚班车 · C 研究版](practices/leafstorm-tram.md) · 仅源码 | 固定时间和随机种子，逐层开关电车与树冠，分别判断遮挡补底和画面还原。 | 第 4 秒构图接近原片，店窗透光偏弱，湿路金色反光较碎。视觉验收仍有差距。 | [atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) |

## 逐项实践

点击作品名，查看操作顺序、源码位置、观察结果和改进方向。模拟输入通过作品的实际事件处理逻辑，按步推进并读取状态或字幕。绘图和声音未在模拟中验收。资源与逻辑自检分开列出。

| 作品 | 复评方向 | 实现方法 | 本次观察 |
| --- | --- | --- | --- |
| [红叶找春天](practices/red-leaf-spring.md) | 场景与世界、互动叙事与绘本 | 用角色与雪丛的距离判断是否找到动物。每次移除已找到的目标，三个目标都找齐后才进入下一章。 | 自动行走 · 竖屏补用方向键 · 横屏自动走完四章。竖屏两次停在雪人附近。复测时角色约在 (80.29, 9.21)，距第三处雪丛 (79.3, 7.3) 约 2.16，超过 0.85 的触发半径。方向键辅助走近后找到小鹿，最终提示再听一遍。 |
| [独钓寒江雪](practices/snow-river.md) | 情绪与氛围、互动叙事与绘本 | 把浮标、塞子和水面绑定到同一段涨落过程。低水位既可主动塞回，也能在无人操作时自行复原。 | 按键模拟 · 水位复位 · 水位从 0 降至 −2.16，回到 0，状态恢复 calm，重新提示「拉一拉红浮标」。无人干预也可以开启下一轮。 |
| [走进秋天](practices/autumn-walk.md) | 核心玩法、操作与手感、互动叙事与绘本 | 前进方向接近等待中的伙伴时，逐步修正朝向。走近后先触发找回颜色，再把伙伴切到跟随队列。 | 长按模拟 · 跟随状态 · 横竖屏都找到三个伙伴，turn 到 3，三者均为 follow。松手后速度降至 0.001 以下。横屏照搬竖屏坐标时一直转向，未找到第一个伙伴。 |
| [水琴](practices/water-koto.md) | 创意交互、互动叙事与绘本 | 区分涟漪经过花朵和近处主动触发。用六朵花的唤醒状态启动合奏，结束后交还自由演奏。 | 按键模拟 · 唤醒与合奏 · 六朵花的 want 都变为真。出现「接着点，荷花唱歌给月亮听」后，即使不再按键也会进入晚安段落，最终 act 为 free。 |
| [唱片小镇](practices/record-town.md) | 创意交互、完整产品流程 | 用两圈格位保存房屋楼层，把 32 位和 16 位数字串拼成地址片段。建造和加层后原地更新网址，便于分享创作。 | 点按模拟 · 地址写入 · 第一圈第 25 位从 0 变 3 再变 4，第二圈未动。两次网址片段都等于当时的布局编码。只验证了写入。 |
| [雨夜便利店](practices/rain-store.md) | 核心玩法、互动叙事与绘本 | 用顾客当前想要的物品约束选择。选错时保留订单，答对才交货。最后将挑选商品改成连续点亮招牌。 | 按键模拟 · 错选重试 · 第一次只得到「不是这个哦，再看看」。换成包子后小熊才吃上，接着能服务另外三位，招牌亮起后小鸭等到妈妈。 |
| [末班地铁](practices/last-train.md) | 互动叙事与绘本 | 把进站、售票、刷票和乘车串成分段旅程。选票时等待正确答案，让错误目的地的反馈留在售票处。 | 按键模拟 · 错票重选 · 第一次提示「那是青蛙池塘」，没有出票。改选戴眼镜的外婆后才出现出票提示，叫醒乘客后抵达外婆家。 |
| [星光游戏厅](practices/neon-arcade.md) | 核心玩法、操作与手感、互动叙事与绘本 | 把瞄准、下爪和交付拆开。抓章鱼前主动设置一次滑落，失败后继续等同一件玩具，保留原来的顾客。 | 点按与按键模拟 · 滑落重试 · 三件玩具用了四次下爪。星星一次成功，章鱼第一次滑落，第二次抓到。恐龙交付后进入小猫段落。 |
| [月亮船](practices/moon-boat.md) | 操作与手感、互动叙事与绘本 | 让船沿航道参数前进，每个航段有独立终点。抵达后暂停自由驾驶，等当前岛上的事件完成再开航。 | 按键模拟 · 分段航行 · 在自由航行阶段共发出 55 次前进输入，最终航道参数 s 为 2.6。点灯和开星门的步骤没有被连续前进跳过，小巫师上船。 |
| [冰上的灯](practices/ice-lantern.md) | 操作与手感、互动叙事与绘本 | 将圆形和心形路线离散成一串可点亮的目标。逐点记下已覆盖的位置，按剩余数判断是否完成。 | 拖动模拟 · 路线覆盖 · 每圈剩余点数都归零。最后一颗心从 24 个待点亮位置减到 0，随即出现大雁看见灯、小雁找到妈妈的提示。 |
| [摇一摇](practices/snow-globe.md) | 创意交互、系统与设备能力、互动叙事与绘本 | 将摇动累积为能量，达到阈值再切换季节。键盘提供替代入口，播种、浇水和收获仍各自等待确认。 | 按键模拟 · 四季切换 · 本轮共发送 64 次方向键，四季轮换后再次出现雪人。验证的是键盘替代操作，未测手机运动传感器和权限。 |
| [火星游乐场](practices/mars-playground.md) | 互动叙事与绘本 | 让秋千摆动与剧情推进分别更新。小伙伴的登场由推空秋千、滑梯起跳和坐上木马等动作串起来。 | 模拟点按至结尾 · 空秋千和滑梯各等了三次点按。接着能送小熊、邀请朋友骑木马，最后字幕把三项设施汇到同一个场景。 |
| [小蜗牛的星球](practices/moss-ball.md) | 场景与世界、互动叙事与绘本 | 沿球面路线保存行走进度，把蘑菇生长、雨停和春天发芽放在不同停靠点。每段移动都从上次结束的位置出发。 | 模拟点按至结尾 · 蘑菇阶段依次出现长大和再大一点的提示。走过雨天和落叶段落后出现「绕了一整圈，回到家啦」，最后提示走过的路开花。 |
| [五桶蜂蜜](practices/honey-path.md) | 核心玩法、关卡与成长、互动叙事与绘本 | 围绕五只桶逐步改变操作。先找静止目标，再停住滚桶和摇树，最后按已经收集的桶逐一计数。 | 模拟点按至结尾 · 停滚桶和摇树各用了三次点按。堆叠阶段收到五次输入后才提示「五桶蜂蜜，一桶也不少」，五位朋友一起分享。 |
| [石头巨人睡着了](practices/stone-giant.md) | 核心玩法、互动叙事与绘本 | 每次从仍藏着的齿轮生成可选目标，找到后移出集合。全部找回才开放金钥匙，把寻找和启动分成两步。 | 模拟点按至结尾 · 找回三枚齿轮时巨人仍睡着。第三次转动钥匙后才出现醒来和送花的对白，两个阶段可以从字幕区分。 |
| [嘘，小王子睡着了](practices/hush-castle.md) | 核心玩法、互动叙事与绘本 | 分段增加怪兽的困意，跨过阈值触发一次哈欠。最后一只另设合唱条件，把三次放塔转为三塔协作。 | 模拟点按至结尾 · 前两座塔各让一只怪兽睡着，第三座出现「一座塔不够」。点齐三塔后才提示第三个也睡着了，关灯后故事结束。 |
| [太阳，等等我](practices/hippo-run.md) | 角色与动画、互动叙事与绘本 | 把普通跳和远跳共用同一段起落进度，远跳临时提高跑速并延长腾空时间。接伙伴和冲刺由独立提示触发。 | 模拟点按至结尾 · 两次跳跃后可以依次带上两个伙伴。三次加速提示结束才出现「跑到了大海边」，点星星后小河马打哈欠入睡。 |
| [转一转，江南](practices/paper-fan.md) | 创意交互、交互动效、互动叙事与绘本 | 每次上发条都从当前角度继续增加，分段控制船的行程。桥洞处另等一次低头操作，再放行去外婆家。 | 模拟点按至结尾 · 第三次上发条后出现行船提示。桥前提示低头，响应后才说「钻过去啦」。敲门送花后能从屏风唤出月亮。 |
| [云上的小神社](practices/cloud-shrine.md) | 情绪与氛围、互动叙事与绘本 | 用同一盏灯的状态协调场景亮度与灯体。将第一盏灯、萤火虫归队和为落单同伴照路串在一起。 | 模拟点按至结尾 · 点铃后出现归队提示，点虫群后字幕描述排成心形。放完纸灯仍需单独响应迷路的萤火虫，随后它落到狐狸鼻尖。 |
| [小猫挤一挤](practices/cat-nap.md) | 核心玩法、操作与手感、互动叙事与绘本 | 点按既可以靠近引导中心，也能落在待摆放猫咪的网格轮廓内。全部入位后按顺序挪动整组猫咪。 | 模拟点按至结尾 · 五个位置依次确认后才出现头晒不到太阳的提示。整体移动一次后得到「又都晒到太阳啦」。这条路径只测了引导点。 |
| [等末班车](practices/last-bus.md) | 情绪与氛围、互动叙事与绘本 | 每次跳跃都从角色当前位置过渡到下一落点，按落点留脚印。把等车时的互动和重逢后的共同移动分开。 | 模拟点按至结尾 · 举灯后先出现停车、开门，再出现妈妈。拥抱后还能触发回家段，末尾先后提到大脚印和小脚印。 |
| [借一点火](practices/ember-town.md) | 场景与世界、互动叙事与绘本 | 把建筑按传火路线排列。从上一栋传到下一栋，火种抵达后再点亮目的地，让一次输入带动多处变化。 | 模拟点按至结尾 · 给房子送火后出现逐户传递提示，点篝火后提示路灯跟着亮。钟响才宣告全镇亮起，最后仍可把火还回去。 |
| [旧电脑里的小芽](practices/old-screen.md) | 创意交互、互动叙事与绘本 | 把水壶倾斜、出水和生长分段安排。屏幕外每次浇灌都推动屏幕里的小芽，开花另由绿色按钮触发。 | 模拟点按至结尾 · 第三次浇水后字幕仍说没有开花。按绿按钮后才提示屏内外一起开花，蝴蝶飞出后可以继续到结尾。 |
| [小红鸟和松树](practices/snow-pine.md) | 角色与动画、互动叙事与绘本 | 用摇树强度同时控制树的晃动和从不同枝层撒出的雪粒。落雪、红鸟挂果和树顶装饰分阶段触发。 | 模拟点按至结尾 · 先得到「雪抖掉啦」，再出现衔果子和挂果提示。点击脚印后小兔加入，星星和转树完成后提示雪停。 |
| [水洼那边](practices/puddle-hop.md) | 操作与手感、互动叙事与绘本 | 把蹲下、腾空、溅水和穿过水面连成一次跳跃。切换街道后重新定位角色与水洼，返回时再走一次穿越。 | 模拟点按至结尾 · 第一次过水后字幕变为没有雨的灯笼街。放完天灯能再次响应水洼，返回时明确提示雨停，灯笼仍亮着。 |
| [风来了](practices/pinwheel-wind.md) | 情绪与氛围、互动叙事与绘本 | 按位置和对象分配风力。剧情把找风的目标从树木移到风车和花朵，最后逐步收住风势。 | 模拟点按至结尾 · 前两棵树之后仍要找风，点白桦树后才提示「风来了」。举高风车后字幕描述加速，入夜转慢，小刺猬睡着。 |
| [鸟妈妈回家](practices/beech-nest.md) | 场景与世界、互动叙事与绘本 | 用雏鸟编号定位每次喂食目标，让归巢、依次喂食和展翅遮盖共用一组鸟巢位置。 | 模拟点按至结尾 · 鸟妈妈带回三条虫。喂食连续出现三次「啊呜」，最后一次后才提示大家吃饱。天黑时可以继续到盖翅膀的段落。 |
| [海上的大个子](practices/sea-giant.md) | 角色与动画、互动叙事与绘本 | 把木桩和巨人的手都作为跳跃落点，登手时单独处理承托关系。通过送光、指路和归还角色完成往返。 | 模拟点按至结尾 · 四次木桩输入后才提示送光。登手和点船后出现「小船回来了」，拨开乌云后小孩自动被送回木桩并跳回来。 |
| [星星隧道](practices/star-tunnel.md) | 镜头与运镜、互动叙事与绘本 | 按隧道中的目标位置和速度上限控制巡航，把开门、收集和开灯放在不同的行程节点。 | 模拟点按至结尾 · 收集提示逐次推进到第三颗。接上机器人后还需单独开灯，接着提示隧道亮起、抵达出口，结尾交代三颗糖的去向。 |
| [雪地里长出了翅膀](practices/snow-angels.md) | 角色与动画、互动叙事与绘本 | 用重复的划雪进度同步手脚摆幅，起身阶段另行切换姿态，让玩家先参与动作再发现雪地上的图案。 | 模拟点按至结尾 · 两个角色各等到一次输入才开始划雪。开灯后仍需拉手，起身后才提示出现两对翅膀，点雪人后结束。 |
| [一串会唱歌的果子](practices/singing-fruit.md) | 创意交互、互动叙事与绘本 | 按编号单独唤醒三颗果子，随后把水中倒影设为一次独立输入，用最后的细茎把角色带回藤上。 | 模拟点按至结尾 · 第三颗响应后出现三颗合唱的字幕。水面操作后才提示山洞亮起，细茎落下，豆豆回到了藤上。声音未采集。 |
| [天上的大鱼](practices/sky-fish.md) | 场景与世界、互动叙事与绘本 | 用同一个接近进度控制大鱼游向目标和退回原位。把塔、窗户和云层设为不同距离的故事目标。 | 模拟点按至结尾 · 点塔后找到小米，第二次点鱼才让她上鱼背。云层输入后进入绕城段，最后能从窗户回到家中。 |
| [开进花树的电车](practices/blossom-tram.md) | 镜头与运镜、互动叙事与绘本 | 以车灯和狐狸身体的世界坐标作为交互目标。黄昏后分段点亮车窗，再切近景让玩家最后一次触摸狐狸。 | 模拟点按至结尾 · 摇树后狐狸醒来，点溪流后提示小鱼跃起。等到点灯后才出现车窗逐格亮起的字幕，近景下最后一次点按结束故事。 |
| [驮着家的老乌龟](practices/turtle-house.md) | 场景与世界、互动叙事与绘本 | 在门、树冠、灯笼等附属物上分别取交互点。用远近景切换交代房屋细节和乌龟去往池塘的路线。 | 模拟点按至结尾 · 树叶先落入池塘，乌龟到岸后提示叶子变成小船。移动后仍能响应房前灯笼和小老鼠，最后小老鼠回屋，乌龟闭上眼睛。 |
| [飞机眨眨眼](practices/dusk-plane.md) | 情绪与氛围、互动叙事与绘本 | 用飞行进度计算飞机经过画面的坐标。近处的路灯和水洼、远处的飞机与父亲分别承担一段等待中的回应。 | 模拟点按至结尾 · 飞机段收到点按后先出现挥手，接着得到「飞机眨眨灯」。巷尾的灯另需一次输入才揭示爸爸，点小桃后到家。 |
| [圆盘里的小池塘](practices/deer-pond.md) | 创意交互、互动叙事与绘本 | 只在剧情就绪时取得当前目标，把画面内坐标按视口的偏移和缩放换成触点。叶子落水前后对应不同目标。 | 模拟点按至结尾 · 落水前点的是圆盘边的叶子，落水后需要点池心的小船。随后出现小鱼推船和小鹿低头，最后提示水里冒泡。 |
| [对面也有一颗心](practices/cocoa-window.md) | 交互动效、互动叙事与绘本 | 用步骤和本段已经过的时间共同控制窗上画心。跨过提示边界时把剩余时间带到下一段，减少低帧率下额外的停顿。 | 模拟点按至结尾 · 两个弯分别收到点按，第二个弯之后才出现「一颗心，画好啦」。心尖处的敲击得到两下回应，最后大心里亮出小心。 |
| [小红点去哪儿](practices/red-dot.md) | 交互动效、互动叙事与绘本 | 只在等待输入的阶段切换动作，切换后重置计时。让红点在太阳、湖上红路和蝴蝶斑点之间接力转移注意力。 | 模拟点按至结尾 · 点天空后红点成为太阳，点红路后出现纸船。蝴蝶缺斑点时点太阳才送出红点，最后点蝴蝶进入夜景。 |
| [小狐狸，看这里](practices/fox-face.md) | AI 与角色陪伴、角色与动画、互动叙事与绘本 | 用局部网格形变表达狐狸的眼神和耳朵反馈，指针位置与故事触发分开处理。角色陪伴依靠预设动作，未接入对话模型。 | 模拟点按 · 横屏边缘复测 · 竖屏六个目标都能点到。横屏月亮中心约为 (654, −1.7)，首轮用空格继续。复测改点 (654, 12)，落入 64 px 命中范围，也能全程点按到结尾。 |
| [小狗陪我回家](practices/walk-home.md) | 角色与动画、互动叙事与绘本 | 把封面、等待和移动分成独立阶段，只有前两者接收前进指令。用石头上的逐次跳跃协调小禾和小狗的行程。 | 模拟点按至结尾 · 三次点石头分别得到一、二、三的起跳提示，上岸自动衔接。点蒲公英后转向家门，敲门后出现妈妈与到家的字幕。 |
| [风中像素林](practices/wind-pixel-forest.md) | 情绪与氛围、光影与特效 | 新风向加入正在运行的阵风队列，最多同时保留四阵风。暂停时停住模拟时间，重置时一起清掉风和落叶。 | 按键模拟与阵风测试 · 竖屏阶段从 east-entering 切到 west-entering。空格后时间停在 0.36 秒，R 后为 0，状态为 calm，阵风队列与落叶数量均归零。 |
| [候潮 · 岬角观察室](practices/tide-headland.md) | 情绪与氛围、交互动效 | 分开保存潮位和静止开关。进入静止时归零动画时钟，退出时恢复播放并重新确定帧间隔。 | 按键模拟与潮位测试 · 潮位依次为 50、100。第一次 F 后仍为 100，播放关闭，第二次恢复播放且潮位未变。1 和 R 后均为 0。 |
| [洛杉矶雨夜](practices/rain-in-la.md) | 镜头与运镜、光影与特效 | 用静物约束相机路径，给湿路面单独估计深度。把播放时间和手动观察角度分开，回正时恢复当前帧相机。 | 模拟相机操作与同帧对照 · 暂停期间时间保持 8.25 秒，视角参数变为 15.537，缩放到 1.174 倍。R 恢复为 8.25 和 1 倍。导出画面的车灯光束与轮胎水雾偏弱，地面反光更散。 |

## 下架作品复评

按技术用途选择实现。完整作品仍需另做视觉、真机和许可验收。

- [渡影](#duying-puddle) · 光影与特效、操作与手感
- [Saltmarsh 纸艺立体书](#saltmarsh-papercraft) · 场景与世界、镜头与运镜
- [苔桥守望](#mossbridge-watch) · 核心玩法、游戏 UI
- [雾里航路](#fog-harbour) · 核心玩法、操作与手感
- [穿谷巡检](#canyon-inspection) · 操作与手感、镜头与运镜
- [窗边的四个座位](#four-window-seats) · 核心玩法、操作与手感
- [林间一瞥](#woodland-glimpse) · AI 与角色陪伴、角色与动画
- [折页观察站](#folio-observatory) · 交互动效
- [原初点云匣](#coastal-cairn-splat) · 游戏工程、场景与世界

在仓库根目录运行 `./serve.sh`，按作品说明打开页面。以下检查命令在各作品目录内执行。

<a id="duying-puddle"></a>

### 渡影

让水面形状和点按判定共用轮廓，避免换到竖屏时水边出现点不到的区域。

- **操作**　运行几何测试，在水边内外取样并切换横竖屏。比较往返切换后的聚焦位置。
- **几何与状态测试**　60,687 次断言通过，覆盖竖屏比例补偿、边界内外采样及往返切换时的状态延续。
- **再验证**　在真机沿可见水边内外各点一圈，检查着色器边缘和命中区是否贴合。
- **复跑**　`node verify-d01.mjs`
- **入口**　[渡影](../demos/duying-puddle/README.md) · [puddle-geometry.js](../demos/duying-puddle/puddle-geometry.js)
- **关联技能**　[atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md)

<a id="saltmarsh-papercraft"></a>

### Saltmarsh 纸艺立体书

用距离控制纸鹭多处折痕，展开和重新触发设不同阈值，避免来回走动时连续响铃。

- **操作**　复跑纸鹭远近姿态和折叠阈值测试。越过触发点后回退，再次接近，并检查纸外点击。
- **折叠与镜头逻辑测试**　28 项通过。远近姿态分别为 3° 与 88°，退到 40° 以下再越过 80° 才会再次触发。纸外点击不移动。
- **再验证**　在真实 GPU 上从岸边和近景检查纸片穿插及遮挡，再听折痕声与动作是否同步。
- **复跑**　`node test-logic.mjs`
- **入口**　[Saltmarsh 纸艺立体书](../demos/saltmarsh-papercraft/README.md) · [d07-logic.mjs](../demos/saltmarsh-papercraft/d07-logic.mjs)
- **关联技能**　[atmospheric-micro-experience](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/atmospheric-micro-experience/SKILL.md) · [game-audio-soundscape](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-audio-soundscape/SKILL.md)

<a id="mossbridge-watch"></a>

### 苔桥守望

先模拟每种换塔方案再给败局建议，让玩家只改一个决策就能检验原因。

- **操作**　按样板摆塔，记下失守波次。只把 2 号弓塔替换成雾灯神龛，重开并核对回放。
- **模拟触控与穷举**　第 3 波失守。只把 2 号弓塔改为雾灯神龛，城门余 2/5，回放一致。170 个可换一塔翻盘的败局均给出有效建议。
- **再验证**　观察首次玩家能否读懂增伤提示并自己选出换法。
- **复跑**　`node solver.mjs`
- **入口**　[苔桥守望](../demos/mossbridge-watch/README.md) · [sim.mjs](../demos/mossbridge-watch/sim.mjs) · [详细样板](practices/mossbridge-watch.md)
- **关联技能**　[game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md)

<a id="fog-harbour"></a>

### 雾里航路

让潮位、检查点和可选航线共同决定下一步，按钮和海图只接受当前可达的目的地。

- **操作**　复跑内湾三段航线，对比等潮后走近路和涨潮时闯门的落点。
- **航线与触控逻辑测试**　18 项通过。内湾三段可达，等潮一次可走近路。涨潮闯门会退回已保存的锚点。
- **再验证**　让首次玩家仅看海图预测折返位置，检查提示能否解释失败原因。
- **复跑**　`node test-d02.mjs`
- **入口**　[雾里航路](../demos/fog-harbour/README.md) · [harbour-core.mjs](../demos/fog-harbour/harbour-core.mjs)
- **关联技能**　[game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md)

<a id="canyon-inspection"></a>

### 穿谷巡检

共用透视投影计算环口和命中范围，用同一段输入排查转向时看似穿环却判失败的问题。

- **操作**　先让飞行器不转向，再在重试时右转 45 步后滑行，对照第二道门的命中结果。
- **飞行与投影测试**　13 项通过。无输入时错过第 2 道门并冻结 120 个模拟步。即时转向模式重试，右转 45 步后滑行可通过。
- **再验证**　在同一手机比较两种跟拍模式的误判和纠偏时间，另测触屏延迟。
- **复跑**　`node test-d03.mjs`
- **入口**　[穿谷巡检](../demos/canyon-inspection/README.md) · [flight-sim.mjs](../demos/canyon-inspection/flight-sim.mjs)
- **关联技能**　[game-feel-juice-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-feel-juice-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md)

<a id="four-window-seats"></a>

### 窗边的四个座位

在制作关卡时先证明唯一解，再检查交换、移回候座和撤销是否保留全部角色。

- **操作**　枚举所有完整座位排列，以唯一解为起点清空再撤销，核对角色和空座。
- **排列穷举与撤销测试**　15 项通过。24 种完整排列中只有从左到右空座、苔、沙丘、回声满足全部线索。清空后撤销可恢复解。
- **再验证**　用真机分别拖动与点选，复查边界松手、误拖和撤销的可理解性。
- **复跑**　`node test-d09.mjs`，再运行 `node solver.mjs`
- **入口**　[窗边的四个座位](../demos/four-window-seats/README.md) · [puzzle-core.mjs](../demos/four-window-seats/puzzle-core.mjs)
- **关联技能**　[game-mechanics-balance-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-mechanics-balance-opt/SKILL.md) · [game-release-playtest](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/game-release-playtest/SKILL.md)

<a id="woodland-glimpse"></a>

### 林间一瞥

让眼睛与喙的位移大于头部边缘，把脚爪固定在树枝上，适合轻量注视反馈。

- **操作**　比较中性和极限姿态下的顶点位移，核对脚爪锚点和各三角形朝向。
- **角色网格逻辑测试**　18 项通过。625 个顶点在中性姿态无位移，极限姿态下脚爪保持锚定，测试网格未翻面。
- **再验证**　对照 WebGL 与 Canvas 回退画面。注视反馈未接入语音、对话或记忆。
- **复跑**　`node test-logic.mjs`
- **入口**　[林间一瞥](../demos/woodland-glimpse/README.md) · [d05-logic.mjs](../demos/woodland-glimpse/d05-logic.mjs)
- **关联技能**　[interactive-picture-book](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/interactive-picture-book/SKILL.md) · [screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md)

<a id="folio-observatory"></a>

### 折页观察站

连续操作折页时保留弹簧速度，撤销时一起恢复顺序、展开状态和焦点。

- **操作**　连续点同一折页三次，再滑动、移除并撤销。对比减少动态效果时的展开状态与键盘焦点。
- **模拟触控与逻辑测试**　三连点后展开，滑动只滚动，减少动态效果时直接收尾。移除再撤销后焦点回到原条目。9 项逻辑测试通过。
- **再验证**　在真机上用读屏复查移除提示与焦点顺序。
- **复跑**　`node test-logic.mjs`
- **入口**　[折页观察站](../demos/folio-observatory/README.md) · [d04-logic.mjs](../demos/folio-observatory/d04-logic.mjs) · [详细样板](practices/folio-observatory.md)
- **关联技能**　[screen-motion-qa](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/screen-motion-qa/SKILL.md) · [ui-draft-pipeline](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/ui-draft-pipeline/SKILL.md)

<a id="coastal-cairn-splat"></a>

### 原初点云匣

用合成点云隔离数据解码与深度排序问题，转动镜头时只更新索引。

- **操作**　复跑资产解析和深度排序，再用模拟查看器测试转动镜头与上下文恢复。
- **资产测试与模拟 WebGL**　16,300 个高斯体的资产与排序等 9 项测试通过。另有 3 项模拟查看器测试通过，包含上下文恢复。
- **再验证**　在真机编译着色器，测转动时的排序耗时和显存占用。模拟接口无法验证画质。
- **复跑**　`node tests/splat-core.test.mjs`，再运行 `node --experimental-vm-modules tests/viewer.test.mjs`
- **入口**　[原初点云匣](../demos/coastal-cairn-splat/README.md) · [splat-core.mjs](../demos/coastal-cairn-splat/splat-core.mjs)
- **关联技能**　[web-game-perf-mobile-opt](https://github.com/luckyboy19900916/agent-skills/blob/main/skills/web-game-perf-mobile-opt/SKILL.md)
