# 网页交付

[B 组四件复审](../docs/M5-BATCH-5.md) · [A 组三件验收](../docs/M5-BATCH-4.md) · [写生簿试点](../docs/M6-PILOT.md) · [第三批三件验收](../docs/M5-BATCH-3.md) · [第二批四件验收](../docs/M5-BATCH-2.md) · [首批三件验收](../docs/M5-BATCH-1.md) · [上轮五件验收](../docs/M5-REVIEW.md) · [本地展厅](index.html) · [版本指纹](manifest.json) · [证据与验收](../docs/WORKS.md#release-pond)

在根目录启动 `./serve.sh` 后访问 `/releases/`。Windows 也可以在仓库根目录用 `python -m http.server 8788 --bind 127.0.0.1`，访问[本地交付](http://127.0.0.1:8788/releases/)。便利店、像素林使用 ES 模块，需从本机服务打开，保留同仓的 demos 和 shared 目录。GitHub 的文件页只显示源码。

| 项目 | 推荐入口 | 基线与范围 |
|---|---|---|
| 走进秋天 | [R2](autumn-r2/index.html) | [原版](../demos/autumn-walk/index.html)。转屏后重新按中心直走，伙伴会跟上。 |
| 小狐狸，看这里 | [R2](fox-r2/index.html) | [原版](../demos/fox-face/index.html)。六个触点与提示共用坐标，拖离可取消。 |
| 暮色样式台 | [R2](tokens-r2/index.html) | [原版](../experiments/README.md#tokens)。明暗对照，核对六个组件的实际描边，下载 CSS。 |
| 方格小账 | [R2](ledger-r2/index.html) | [原版](../experiments/README.md#ledger)。两页追加同一顾客的流水，按指定记录撤销。 |
| 顺延日程 | [R2](agenda-r2/index.html) | [原版](../experiments/README.md#agenda)。两个标签抢最后一个空档，未排入的一页可缩短后重试。 |
| 会议室时间轴 | [R2](day-r2/index.html) | [原版](../experiments/README.md#day)。点图选房，精确到分钟，试同段、重叠和相接。 |
| 雨后暗房 | [R5](sonner-r5/index.html) · [R4a](sonner-r4a/index.html) | 切换双槽操作，比较同一校样下的取消与恢复。保留 Sonner v2.0.8 状态核心和 React 的 MIT 声明。界面自制。 |
| 零点中继 | [R2](relay-r2/index.html) | [原版](../experiments/README.md#relay)。旧档先试读。带上晶芯，恢复供电，再乘升降机离开。 |
| 林间一笔 | [R2](terra-r2/index.html) | [原版](../experiments/README.md#terra)。画一条路、种树、挖湖。保存这片林地，重开后沿小径散步。 |
| 落地前一刻 | [R2](leap-r2/index.html) | [原版](../experiments/README.md#leap)。同一次按键，哪条跑道能摘星？切换节拍，观察落地前的输入。 |
| 琉璃潮汐 | [R2](tide-r2/index.html) | [原版](../experiments/README.md#game)。在两种海面重放同组发球。看落球何时分裂，或亲自接手。 |
| 星印工坊 | [R2](vector-r2/index.html) | [原编辑器](../experiments/README.md#vector)。存工程、编辑曲线，导出透明背景。 |
| 雨夜便利店 | [R2](rain-r2/index.html) | [原场景](../demos/rain-store/)。共用原场景、字体、音效与 Three.js，改造点单与反馈。 |
| 风中像素林 | [R2](forest-r2/index.html) | [原场景](../demos/wind-pixel-forest/)。复用像素图、相机与声音，改造风场和渲染预算。 |
| 夜池 · 循波 | [R3](pond-r3/index.html) · [R2](pond-r2/index.html) | [OpenPixel 的 night-pond](https://github.com/ma1902056219-coder/openpixel/tree/7f2763f2e9f51a5416eede5780249891ef49c0ef/works/night-pond)，MIT。对照喂鱼与引导。 |
| 本机写生簿 | [R3](looseleaf-r3/index.html) · [R2](looseleaf-r2/index.html) | [Looseleaf Postcard](https://kevintngo.github.io/looseleaf/#/components/sketchpad) 固定版本 4bdb647，保留原笔材及作者字体和 [MIT](looseleaf-r2/LICENSE)。新增本地续画。 |
| 夜航书会 | [R2](affect-r2/index.html) · [R1a](affect-r1a/index.html) | [affectUI 免费组件](https://github.com/flohoeller/affectui/tree/c4ca5e1f70da04c2f360736ca4cae92480dca983)，MIT。原三项基础上可加排至九项并导出。 |
| 晚风到岸 | [R4](ticket-r4/index.html) · [R3](ticket-r3/index.html) | [原票面](../experiments/README.md#ticket) → 手拨船程，MIT。 |
| 绒尾攀架 | [R3](coil-r3/index.html) · [R2b](coil-r2b/index.html) | [原回窝路线](../experiments/README.md#coil) → 新增修书路线，MIT。 |
| 一瞥词笺 | [R2a 候选](glance-r2a/index.html) · [R2](glance-r2/index.html) · [R1a](glance-r1a/index.html) | 基于[一瞥识字](../experiments/README.md#glance)。查阅与间隔复答需复验，网页模拟锁屏。 |
| 栖月屿 | [R2](isle-r2/index.html) · [XXVIII](chestnut-xxviii/index.html) | 完整六灯路线，歇脚时可切换画质。运行 `node releases/isle-r2/build.cjs` 重建 R2。原版 [源码](chestnut-xxviii/source/)与 [Three.js 许可](chestnut-xxviii/source/vendor/LICENSE)。运行 `node releases/chestnut-xxviii/source/build.cjs` 生成 Isle.html、Room.html，前者可归一换行与交付页比对。 |

网页共 21 个项目、30 个版本，其中 20 个项目达到 M5。展厅另列原生作品[猫咪排座 · 暖垫](../native-engine-checkpoints/cat-u2/index.html)。21 件新版均默认静音。秋林和狐狸依赖原目录内的 `demos` 静态资源，请保留仓库结构并从本机服务打开。小账、日程和会议室共用 `releases/counter`，会议室还用到 `experiments`。请从同一 HTTP 地址使用，直接打开文件或禁用 IndexedDB 只提供只读预览。R2 使用独立练习数据，不覆盖原型的记录。第二批四件依赖同仓的 `releases/studio` 和 `experiments`，请保留文件结构。林间一笔需要 WebGL 2。建议从同一回环地址打开零点中继，使用档案箱导出备份。

[写生簿候选包说明](looseleaf-pilot/README.md)提供版本核验、备份和回退步骤。写生簿在同一浏览器、同一站点保存。原来通过独立启动器留存的画作，需要运行 `node releases/looseleaf-r3/launcher/server.cjs` 后在原浏览器访问 [原本机地址](http://127.0.0.1:48327/postcard/)。更换端口或用户配置会进入不同存储空间。请另存 SVG 备份。未收录启动批处理或任何个人画作。

页面附带的声明按对应作品适用。目录内版本按交付字节固定，升级时新增版本目录，更新指纹及评估，旧版用作回归对照。
