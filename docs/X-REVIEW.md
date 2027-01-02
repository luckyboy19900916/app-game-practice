# 105 条实现关联逐项复评

[全部 575 条](X-INDEX.md) · [优先复刻 30 条](X-PRIORITY.md) · [完整 CSV](X-INDEX.csv) · [原型对照记录](../experiments/README.md) · [站外操作记录](X-AI-CASES.md)

本表冻结原 105 条 L 评估的范围。新增交付、引擎和衍生版本查[作品成熟度](WORKS.md)。下列“未找到”指旧批次。

评估单位是原帖中的目标。64 条只关联 Demo，40 条只关联原型，1 条两者都有。其余 470 条未纳入评级，其中 257 条未找到本仓关联，213 条尚未评估实施情况。

按现有证据能支持的最高等级判断。视觉参考考察具体画法，工具看制作步骤，交互看操作能否走完。视频可以验证动作目标，无法单独证明线上服务或真机表现。复用上游实现会注明范围。

| 等级 | 条数 | 证据要求 |
|---|---:|---|
| L0 | 0 | 已收录。仅有来源和基础说明。 |
| L1 | 7 | 已研究。已提炼目标或技法，现有作品仅有灵感或方法关联。 |
| L2 | 2 | 已核对原始资料。能定位原片、样稿或源码中的具体行为，仍不能证明本仓实现了目标技术。 |
| L3 | 72 | 局部复现。可指出对应的代码、操作或效果，核心环节仍有缺口。 |
| L4 | 24 | 核心体验复现。可从输入走到目标结果，并验证恢复、重试、分支或输出。范围限本行所述任务。 |
| L5 | 0 | 高质量复现。同版本、正常尺寸、相同输入与设备条件下有完整对照，并独立验收画面、手感和性能。 |
| L6 | 0 | 超越基准。满足 L5 后，在预先指定指标上有独立可复核的改进，并能复用。 |

## 复核范围

依据 [266aa04](https://github.com/luckyboy19900916/app-game-practice/tree/266aa04) 的作品说明、源码、历史复评、原片索引与站外实测记录。仅 15 条也有站外操作记录。未逐条重玩线上原作，未做新一轮同设备盲评。片段分数和自动化测试通过率不直接换算等级。

- `node --test experiments/test.mjs` 通过 292 项。`node demos/folio-observatory/test-logic.mjs` 通过 9 项。这些检查关注控制逻辑。
- `node --experimental-vm-modules --test demos/coastal-cairn-splat/tests/*.test.mjs` 现通过 12/12 项。[模式回退测试](../demos/coastal-cairn-splat/tests/splat-core.test.mjs)覆盖缺省像素、显式选择和非法值平滑回退。

| 分类 | 关联 | L0 | L1 | L2 | L3 | L4 | L5 | L6 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [App 与产品设计](#review-a) | 16 | 0 | 0 | 0 | 8 | 8 | 0 | 0 |
| [游戏与玩法设计](#review-b) | 25 | 0 | 0 | 0 | 15 | 10 | 0 | 0 |
| [交互与动画](#review-c) | 18 | 0 | 1 | 1 | 12 | 4 | 0 | 0 |
| [美术与技术美术](#review-d) | 37 | 0 | 4 | 0 | 32 | 1 | 0 | 0 |
| [AI 与创作工作流](#review-e) | 2 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| [引擎与工程技术](#review-f) | 7 | 0 | 0 | 1 | 5 | 1 | 0 | 0 |

<a id="review-a"></a>

## App 与产品设计

### A1 · 视觉系统与排版

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2136153179528262021"></a>[affectUI 智能体组件与主题 · @Ethanm876](https://x.com/Ethanm876/status/2136153179528262021)<br>[四隅日常](../experiments/README.md#mosaic) · [站外已试](https://affectui.com) | **L3** | 水位与图鉴可双指独立操作，撤销不改变页码。原站只试过主题切换。 | 在同一套组件上验证主题、字号与禁用态联动 |
| <a id="r-2117169896379551936"></a>[Looseleaf 纸感 UI 组件 · @ricouii](https://x.com/ricouii/status/2117169896379551936)<br>[星期六去野餐](practices/picnic-list.md) · [作品说明](../demos/picnic-list/README.md) | **L3** | 已采用纸感组件，野餐清单实测存在相邻行误触。 | 逐行测试边界点击，修复后验证缩放与窄屏布局 |
| <a id="r-2132554970406723970"></a>[Nitro UI Kit 主题切换 · 未注明模型 · @NekenaRayane](https://x.com/NekenaRayane/status/2132554970406723970)<br>[暮色样式台](../experiments/README.md#tokens) · [站外已试](https://nitro-ui-kit.dev) | **L4** | 主题编辑、撤销、导出和异页载入已连通，原站有明暗切换记录。 | 比较系统跟随、刷新恢复及禁用状态的实际色值 |

### A2 · 导航与引导

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-1952065168135082069"></a>[专辑网格与详情缩放返回 · @1998design](https://x.com/1998design/status/1952065168135082069)<br>[巡音唱片](../experiments/README.md#album) | **L4** | 六张封面可展开，侧拖返回后四条检索结果保留。 | 在真机反向打断缩放，核对焦点和原滚动位置 |

### A3 · 数据可视化与检索

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2136326944614727907"></a>[会议室占用时间轴 · Opus 5.6 · @leoglisteningx](https://x.com/leoglisteningx/status/2136326944614727907)<br>[会议室时间轴](../experiments/README.md#day) · [入口待验](https://app.teable.ai/t/tplFUnI3my3t081at6h) | **L4** | 已覆盖三层十四间、时间冲突、换房、刷新查单和撤销。 | 两端同时预订同一时段，验证冲突和撤销 |
| <a id="r-2130748996767699362"></a>[Arc 基准数据下钻 · Neon 与 Opus 用于实验 · @gauravisnotme](https://x.com/gauravisnotme/status/2130748996767699362)<br>[折线实验室](../experiments/README.md#trace) · [站外已试](https://gauravjain14.github.io/inference-autoresearch/) | **L4** | 数据下钻、基线比较、空筛选恢复及触屏拖选都有记录。 | 加入密集点和缺失值，逐点核对浮层与表格 |

### A4 · 系统集成与设备

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2133066072471351784"></a>[三维住宅平面图接入 HomeKit · Opus 5.5 · @philfreo](https://x.com/philfreo/status/2133066072471351784)<br>[庭院灯语](../experiments/README.md#hearth) | **L3** | 房间旋转、灯具联动和撤销在模拟设备中成立，未接入 HomeKit。 | 用实机回执和设备离线场景核对平面图状态 |
| <a id="r-2134212505207795926"></a>[HanziPeek 锁屏查词 · 未注明模型 · @graceglabs](https://x.com/graceglabs/status/2134212505207795926)<br>[一瞥识字](../experiments/README.md#glance) | **L3** | 查词、分拣与重载可用，锁屏入口由页面模拟。 | 从原生小组件启动，核对词条、撤回与刷新 |

### A5 · 业务流程与效率

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2134072033814388851"></a>[Cuaderno del fiado 离线赊账簿 · @santizapatadev](https://x.com/santizapatadev/status/2134072033814388851)<br>[方格小账](../experiments/README.md#ledger) · [站外已试](https://cuaderno-del-fiado.vercel.app) | **L4** | 记账、纠正金额、精确到分、刷新重读及撤销形成闭环。 | 断网记两笔后重连，检查余额和重复提交 |
| <a id="r-2133201227987259823"></a>[Focuster 日历接入与首条任务 · Astra 6.3 重做，Opus 5.5 参与前版 · @hexsprite](https://x.com/hexsprite/status/2133201227987259823)<br>[顺延日程](../experiments/README.md#agenda) | **L3** | 已有任务顺延、冲突拦截与撤销，缺真实日历接入。 | 从日历导入首条任务，跨时区改期再撤销 |
| <a id="r-2133331321695146208"></a>[Onda 选址叫车到车辆抵达 · Opus 5.5 · @flowwitkingsley](https://x.com/flowwitkingsley/status/2133331321695146208)<br>[沿途叫车](../experiments/README.md#trip) | **L4** | 已贯通选址至结单，250 米至 130 米耗时 6 秒，取消不入历史。 | 加入司机取消与重派，验证地图和历史一致 |

### A6 · 氛围与情绪体验

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2132098641103831457"></a>[窗前热可可 · @okno_studio](https://x.com/okno_studio/status/2132098641103831457)<br>[对面也有一颗心](practices/cocoa-window.md) · [作品说明](../demos/cocoa-window/README.md) | **L3** | 窗前画心按时间分段推进，动作节奏已实现，暖色层次未对照。 | 比较窗上雾痕、室内暖光与画心消退节奏 |
| <a id="r-2133989492792983679"></a>[京都阁楼的暖光与环境声 · Gemini Helium · @davit__yan](https://x.com/davit__yan/status/2133989492792983679)<br>[炉边夜读](../experiments/README.md#loft) | **L4** | 换机位、阅读倒计时、熄灯与恢复可连做，失焦可停炉声。 | 对比不同设备切镜耗时和失焦后的声画恢复 |
| <a id="r-2124465696025547212"></a>[Pocket World 冬日篝火 · 未注明模型 · @cipherwrk](https://x.com/cipherwrk/status/2124465696025547212)<br>[溪岸四时](../experiments/README.md#brook) · [站外已试](https://pocket-world1.vercel.app/) | **L4** | 换季保留天气，可切到篝火并细调夜色，桌面和模拟触屏有记录。 | 比较同机位雪地反光、火光衰减和长时功耗 |

### A7 · 陪伴与对话

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2134761108313698448"></a>[Anderswelt 角色语速与表情 · Astra 6.3 搭建 · @BenitodiLorenzo](https://x.com/BenitodiLorenzo/status/2134761108313698448)<br>[夜航听灯](../experiments/README.md#ember) · [站外已试](https://anderswelt-schamanenfeuer.equallyric132.chatgpt.site/) | **L3** | 可换题、暂停和续说，字幕可接续，未见语速与面部表情的完整同步。 | 切换语速并中断恢复，逐句检查口型和表情 |
| <a id="r-2133212770598588467"></a>[Rive 虚拟宠物与自驾冒险 · Opus 5.5 · @ani1port](https://x.com/ani1port/status/2133212770598588467)<br>[芽芽远足](../experiments/README.md#sprig) | **L3** | 合击、驾车和两次返家结算可操作，缺少持续陪伴和原动画状态机验证。 | 跨会话切换装扮和驾驶，检查角色状态与动作过渡 |


<a id="review-b"></a>

## 游戏与玩法设计

### B1 · 核心循环与解谜

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2127512249484931541"></a>[猫咪排座玩法参考 · @IndieGameJoe](https://x.com/IndieGameJoe/status/2127512249484931541)<br>[小猫挤一挤](practices/cat-nap.md) · [作品说明](../demos/cat-nap/README.md) | **L3** | 五只猫按引导入位可整体移动，只测了指定路径。 | 加入错误摆放、任意顺序、撤销和重新排座 |
| <a id="r-2124884777501172045"></a>[雨夜便利店 · @BilalGreyrat](https://x.com/BilalGreyrat/status/2124884777501172045)<br>[雨夜便利店](practices/rain-store.md) · [作品说明](../demos/rain-store/README.md) · [候潮 · 岬角观察室](practices/tide-headland.md) · [作品说明](../demos/tide-headland/README.md) | **L3** | 已有描边平涂的街角店铺和交货流程，原帖以微缩街景为主。 | 按同一俯角核对灯窗、黑线与街角比例 |
| <a id="r-2130089981582700990"></a>[雨夜东京街机四模型实验 · @teddyaisi](https://x.com/teddyaisi/status/2130089981582700990)<br>[星光游戏厅](practices/neon-arcade.md) · [作品说明](../demos/neon-arcade/README.md) | **L3** | 抓取、滑落与再次交付已实现，未复现四模型对比实验。 | 用统一输入复跑抓取，记录失败和重试差异 |
| <a id="r-2136519393626722422"></a>[Gatecrash 弹球破砖 · Gemini Helium · @python_spaces](https://x.com/python_spaces/status/2136519393626722422)<br>[琉璃潮汐](../experiments/README.md#game) · [站外已试](https://afizs.github.io/ai-space/games/gatecrash) | **L4** | 可从单球到清场、丢球及重开，原站也有失败和清屏记录。 | 对齐初始球速和砖阵，对照反弹、丢球与重开 |
| <a id="r-2122266409896218956"></a>[OpenPixel 早期像素玩法合集 · @MarkMFFF](https://x.com/MarkMFFF/status/2122266409896218956)<br>[水洼那边](practices/puddle-hop.md) · [作品说明](../demos/puddle-hop/README.md) | **L3** | 采用上游像素工具，已实现跳进水洼切换街道的动作，范围只及合集一例。 | 检验跳入与返回的镜像位置、落点和场景恢复 |
| <a id="r-2135016187318915499"></a>[Sorrel 破坏蛛网支点 · @danjan_design](https://x.com/danjan_design/status/2135016187318915499)<br>[引灯深林](../experiments/README.md#glade) | **L4** | 能分别切断两端，单端仍阻挡，射偏可重试，解除后可登台。 | 改变命中顺序和角度，逐项核对断点与通路 |

### B2 · 操作手感与战斗

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2133641863370559870"></a>[跳跃缓冲的提前输入窗口 · @DanielZambrini](https://x.com/DanielZambrini/status/2133641863370559870)<br>[落地前一刻](../experiments/README.md#leap) | **L4** | 同一提前输入可切换缓冲并重放，已测 70 和 140 毫秒的分界行为。 | 在不同刷新率下实测边界与触摸到起跳的延迟 |
| <a id="r-2136487817970950423"></a>[Desi Arcade 街头板球 · Opus 5.6 · @ParikshitK_](https://x.com/ParikshitK_/status/2136487817970950423)<br>[巷口六球](../experiments/README.md#bat) · [站外已试](https://pkhanna123.github.io/desi-arcade/) | **L4** | 六球可完成，早击、擦边、越顶与不同得分均有记录。 | 固定球路，比较不同刷新率下命中窗口与计分 |
| <a id="r-2120109639803265059"></a>[Keraunos · @yugen_matuni](https://x.com/yugen_matuni/status/2120109639803265059)<br>[星星隧道](practices/star-tunnel.md) · [作品说明](../demos/star-tunnel/README.md) · [穿谷巡检](PRACTICE.md#穿谷巡检) · [作品说明](../demos/canyon-inspection/README.md) · [入口待验](https://keraunos.yugen-matsuni.chatgpt.site/) | **L3** | 已验转向、穿环投影和航行节点，未覆盖完整飞行动作与地标导航。 | 同一路线比较转向半径、地标露出和穿环判定 |
| <a id="r-2134876932911305030"></a>[MicroDuck 滑板跳跃与空中特技 · Astra 6.3 · @asub927](https://x.com/asub927/status/2134876932911305030)<br>[风轮快递](../experiments/README.md#skate) · [站外已试](https://microduck.ribbedglove1024.chatgpt.site/) | **L4** | 侧翻失败、上轨、撞墩和从检查点再试已贯通。 | 切换左右手操作，检查起跳帧和窄弯落点 |

### B3 · 塔防与策略模拟

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2122338014529503368"></a>[单 HTML 中土风塔防 · @sunset_evm](https://x.com/sunset_evm/status/2122338014529503368)<br>[嘘，小王子睡着了](practices/hush-castle.md) · [作品说明](../demos/hush-castle/README.md) · [苔桥守望](practices/mossbridge-watch.md) · [作品说明](../demos/mossbridge-watch/README.md) | **L3** | 已能布塔、失守、改塔翻盘并重放，未验证单 HTML 交付和原关卡。 | 固定波次比较布塔成本和输赢，核对离线入口 |
| <a id="r-2122947921708822860"></a>[单文件程序化微缩塔防 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2122947921708822860)<br>[嘘，小王子睡着了](practices/hush-castle.md) · [作品说明](../demos/hush-castle/README.md) · [苔桥守望](practices/mossbridge-watch.md) · [作品说明](../demos/mossbridge-watch/README.md) | **L3** | 守桥玩法能重放，尚未证明微缩地图能按原参考程序化生成。 | 同种子重建地形与路线，再换种子验证可达性 |
| <a id="r-2131159677245517849"></a>[塔防建造、升级与结算 · Opus 5.5 · @artificialgent](https://x.com/artificialgent/status/2131159677245517849)<br>[赤砂守望](../experiments/README.md#dune) | **L3** | 固定塔与成本后，不同技能落点分别导致三星和失守，完整建造升级链尚未验证。 | 从空地图验证建造、升级成本与窄屏结算信息 |

### B4 · 关卡与成长

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2118017334598124009"></a>[10 Seconds to Live 时间循环解谜 · 作者称 AI 制作，未注明版本 · @0x_mott](https://x.com/0x_mott/status/2118017334598124009)<br>[回声渡站](../experiments/README.md#echo) · [站外已试](https://10-seconds-to-live-kennethprintings-5733.vercel.app/) | **L4** | 旧路线可保留，撞艇后回看并从更早位置登船，循环协作成立。 | 核对原循环时长、回声叠加上限与失败重置 |
| <a id="r-2134692979327787337"></a>[Dockside at Dawn 码头谜题扩关 · Gemini Helium · @chongdashu](https://x.com/chongdashu/status/2134692979327787337)<br>[折光灯港](../experiments/README.md#beacon) | **L4** | 八关均能完成，平台和闸门随撤销复位，刷新可续玩。 | 对照谜题规则，用新玩家验证扩关后的难度曲线 |

### B5 · 游戏界面与反馈

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2126239667955851311"></a>[法术背包拖放排序 · 未注明模型 · @StormIsleProduc](https://x.com/StormIsleProduc/status/2126239667955851311)<br>[风盐行囊](../experiments/README.md#satchel) | **L4** | 已测交换、移空、窗外释放、冷却跟随及重试后排序。 | 在窄屏大背包下核对热键、冷却和拖放取消 |

### B6 · 互动叙事与绘本

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2128612954425942030"></a>[像素视觉小说的对白与换景 · Fable 5.2 · @cryptowluha](https://x.com/cryptowluha/status/2128612954425942030)<br>[风把信送到](../experiments/README.md#postcard) | **L4** | 两个回答通向不同信物与结局，回看可保留两条分支。 | 比对逐字对白、换景时点和长分支存档恢复 |
| <a id="r-2129486005183074763"></a>[Getting There 互动绘本游戏 · @8x8x8_x](https://x.com/8x8x8_x/status/2129486005183074763)<br>[小狗陪我回家](practices/walk-home.md) · [作品说明](../demos/walk-home/README.md) | **L3** | 以一次动作推进一段旅程，有过河、回家和敲门流程，未覆盖原作全章。 | 列出对应章节的输入、失败反馈和推进条件 |
| <a id="r-2127489547328233732"></a>[Getting There 绘本 · @Rubzem](https://x.com/Rubzem/status/2127489547328233732)<br>[小狗陪我回家](practices/walk-home.md) · [作品说明](../demos/walk-home/README.md) · [入口待验](https://tesana.com/game/getting-there/play) | **L3** | 三次点石可连续过河，已测到家字幕，缺此绘本版本的画面与分页对照。 | 核对原版各页停顿和每次触发的镜头变化 |
| <a id="r-2134713385057190123"></a>[Last Commit 选章与续读 · Astra 6.3 用于预告片 · @Shuyang9](https://x.com/Shuyang9/status/2134713385057190123)<br>[星落观测站](../experiments/README.md#lastlight) · [站外已试](https://shuyangl.com/last-commit/en/) | **L3** | 取针、校星及两封回信可回看，未验证原作完整选章续读。 | 关闭后从指定章节重进，核对道具与阅读位置 |
| <a id="r-2122682962647122403"></a>[Papertrails 纸艺世界 · @xikhar](https://x.com/xikhar/status/2122682962647122403)<br>[红叶找春天](practices/red-leaf-spring.md) · [作品说明](../demos/red-leaf-spring/README.md) · [Saltmarsh 纸艺立体书](PRACTICE.md#saltmarsh-纸艺立体书) · [作品说明](../demos/saltmarsh-papercraft/README.md) · [入口待验](https://xikhar.github.io/papertrails/) | **L3** | 已复用上游程序与资产，并有独立折痕实验，不能据此认定整套纸艺流程独立复现。 | 用自制纸模核对折痕、展开阈值和再触发 |

### B7 · 声音与节奏

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2134358495701143691"></a>[圣诞雪景球音乐盒 · Gemini Helium · @devloperhs](https://x.com/devloperhs/status/2134358495701143691)<br>[雪夜铃屋](../experiments/README.md#bell) | **L3** | 转动与敲铃有视觉反馈，静音可辨，未验证真机发声和混音。 | 用原创铃音测触发延迟、连击与尾音截断 |
| <a id="r-2133568659427590447"></a>[OpenPiano 钢琴演奏 · Opus 5.5 · @juanbeniteza](https://x.com/juanbeniteza/status/2133568659427590447)<br>[榉木琴房](../experiments/README.md#actionkeys) | **L3** | 按键、换角、滑键与双指独立松手成立，响应与琴键声学待验。 | 用独立单音测试多指释放和音画延迟 |

### B8 · 载具与运动

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2134471794023391685"></a>[Formula Start 起跑与首弯 · Astra 6.3 · @nitzangames](https://x.com/nitzangames/status/2134471794023391685)<br>[熄灯入弯](../experiments/README.md#grid) · [站外已试](https://nitzan.games/play/formula-start) | **L4** | 可抢跑、制动、超车或侧撞退赛，两类输入均完成首弯。 | 统一发车时机和刹车点，比对首弯位置与判罚 |
| <a id="r-2131075722253050226"></a>[The North Shore 雪地滑行 · @Ravine_Studios](https://x.com/Ravine_Studios/status/2131075722253050226)<br>[冰上的灯](practices/ice-lantern.md) · [作品说明](../demos/ice-lantern/README.md) | **L3** | 点亮轨迹和覆盖判断成立，雪上惯性与速度变化尚未验证。 | 复测直滑、急转和松手后的滑行距离 |


<a id="review-c"></a>

## 交互与动画

### C1 · 手势与物理反馈

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-1516445200213716996"></a>[底部面板展开中接手拖转 · @philipcdavis](https://x.com/philipcdavis/status/1516445200213716996)<br>[晚风到岸](../experiments/README.md#ticket) | **L4** | 不同帧接手可冻结面板，双指转单指与反向取消均能收尾。 | 用真机逐帧测手势交接位移与输入延迟 |

### C2 · 微动效与状态反馈

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2125922208421978615"></a>[微交互动效合集 · @guanmo_ai](https://x.com/guanmo_ai/status/2125922208421978615)<br>[折页观察站](practices/folio-observatory.md) · [作品说明](../demos/folio-observatory/README.md) | **L3** | 折页验证了焦点恢复与快速连点，只覆盖合集中的局部反馈。 | 依次测试按下、取消、撤销及再次触发 |
| <a id="r-2122615741568733237"></a>[Kinetics · @lxfater](https://x.com/lxfater/status/2122615741568733237)<br>[折页观察站](practices/folio-observatory.md) · [作品说明](../demos/folio-observatory/README.md) | **L1** | 关联的是动效检索库，已有折页实验没有逐项指明所依据的库内示例。 | 选定一个可运行示例，记录参数和对应交互 |

### C3 · 转场与连续操作

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2119831380276523207"></a>[卡片离场设计 · @Kubai087](https://x.com/Kubai087/status/2119831380276523207)<br>[折页观察站](practices/folio-observatory.md) · [作品说明](../demos/folio-observatory/README.md) | **L3** | 折页可反向展开并保持内容一致，缺卡片离场轨迹对照。 | 记录退出中途反向时的位置与速度连续性 |
| <a id="r-2136472649240818016"></a>[Tap to Park 车位预览 · Opus 5.6 · @nicoovance](https://x.com/nicoovance/status/2136472649240818016)<br>[泊在晚霞里](../experiments/README.md#park) · [入口待验](https://nico-park.pages.dev) | **L4** | 倒入 A 位、暂停回看、切机位和驶出可连续操作。 | 固定车位比较换挡时刻、镜头路径和逆光倒影 |

### C4 · 创意输入与编辑

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2111461426657423588"></a>[水琴 · @KanaWorks_AI](https://x.com/KanaWorks_AI/status/2111461426657423588)<br>[水琴](practices/water-koto.md) · [作品说明](../demos/water-koto/README.md) · [折页观察站](practices/folio-observatory.md) · [作品说明](../demos/folio-observatory/README.md) | **L3** | 已区分涟漪经过和主动触发，六花唤醒后可合奏。触点与音高映射尚未对照。 | 用相同触点序列测发声时延和同时触发顺序 |
| <a id="r-2128695691161784381"></a>[许愿式三维动效 · @Rainandust](https://x.com/Rainandust/status/2128695691161784381)<br>[转一转，江南](practices/paper-fan.md) · [作品说明](../demos/paper-fan/README.md) | **L3** | 已将圆盘、折扇和江南水乡做成可转动的八音盒，未覆盖落针到场景生长的全过程。 | 对照起转、展开和停转三段的速度及遮挡 |
| <a id="r-2136122559183622653"></a>[Picorn 触控图层编辑与 PNG 导出 · @dt_sqr](https://x.com/dt_sqr/status/2136122559183622653)<br>[星印工坊](../experiments/README.md#vector) · [站外已试](https://picorn.com/vector-editor) | **L4** | 闭合、布尔运算、撤销与透明导出已连通，原站验证过图层增删和 PNG。 | 用同一图形比较孔洞、边缘透明度与撤销结果 |
| <a id="r-2132991409074704815"></a>[TreeGen Studio 场景编辑器 · Astra 6.3 与 Fable 5.2 · @SamGCoder](https://x.com/SamGCoder/status/2132991409074704815)<br>[林间一笔](../experiments/README.md#terra) · [站外已试](https://samg-coder.github.io/ProcThreeTree/?view=scene) | **L4** | 刷草、种树、撤销重做、误入水面提示及试玩均有操作记录。 | 沿长弯道跨坡画路径，核对水边与撤销后树位 |

### C5 · 角色动作与表演

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2110456897077702969"></a>[河马跑步循环三模型对照 · @jony_palino](https://x.com/jony_palino/status/2110456897077702969)<br>[太阳，等等我](practices/hippo-run.md) · [作品说明](../demos/hippo-run/README.md) | **L3** | 河马跑跳和冲刺可推进，未对齐三种动画的步态与水花。 | 标记触地帧、腾空高度和溅水时点 |
| <a id="r-2128350428756922674"></a>[横向小猫与尾巴摆动 · @Jung_Que](https://x.com/Jung_Que/status/2128350428756922674)<br>[绒尾攀架](../experiments/README.md#coil) · [尾链实现](../experiments/coil.js#L371) | **L3** | 十一节点尾链有转向拖后和回弹，既有复评发现尾尖与后脚偶有重叠。 | 急停、转身和翻越时逐帧核对延迟与穿插 |
| <a id="r-2132137216394838165"></a>[Canvas 像素片段 · @dmitri_builds](https://x.com/dmitri_builds/status/2132137216394838165)<br>[雪地里长出了翅膀](practices/snow-angels.md) · [作品说明](../demos/snow-angels/README.md) | **L3** | 划雪时手脚同步，起身可切姿态，像素片段的节奏尚未对照。 | 比较手脚触雪帧、雪痕和起身轮廓 |

### C6 · 骨骼绑定与形变

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2127683513046769783"></a>[单图到实时面捕角色 · @pengx17](https://x.com/pengx17/status/2127683513046769783) · 待核 404<br>[小狐狸，看这里](practices/fox-face.md) · [作品说明](../demos/fox-face/README.md) | **L3** | 用 56×56 网格和局部权重驱动眼耳与头部，依靠指针，未接入摄像头。 | 用自制角色验证跟踪丢失、眨眼和转头复位 |

### C7 · 镜头调度与分镜

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2123191800701870122"></a>[2.5D 横向探索场景 · @thomas_guilcher](https://x.com/thomas_guilcher/status/2123191800701870122)<br>[原初点云匣](PRACTICE.md#原初点云匣) · [作品说明](../demos/coastal-cairn-splat/README.md) · [回潮引路](../experiments/README.md#reach) | **L3** | 有取火、跳跃、落水和回档原型，点云查看器已修复非法参数回退。 | 把跟随相机、前景遮挡和回档位置放在同一路线比较 |
| <a id="r-2127925348516176049"></a>[洛杉矶雨夜原片 · @eddietree](https://x.com/eddietree/status/2127925348516176049)<br>[洛杉矶雨夜](practices/rain-in-la.md) · [作品说明](../demos/rain-in-la/README.md) | **L3** | 三个时刻有同帧复核，模拟视角可复位，但灯雾和路面散射仍有差距。 | 用合法本地素材重新渲染并比较全段漂移 |
| <a id="r-2127926372995907764"></a>[洛杉矶雨夜转发 · @threejs](https://x.com/threejs/status/2127926372995907764)<br>[洛杉矶雨夜](practices/rain-in-la.md) · [作品说明](../demos/rain-in-la/README.md) | **L2** | 同一场景已有原片三帧分析，转发版本不重复计作一份独立实现。 | 核对剪辑、裁切和时间码，确认与原帖的对应范围 |
| <a id="r-2132083257214980548"></a>[暮色湿街与飞机 · @threejs](https://x.com/threejs/status/2132083257214980548)<br>[飞机眨眨眼](practices/dusk-plane.md) · [作品说明](../demos/dusk-plane/README.md) | **L3** | 飞机按进度过场，前后景可分别响应，缺镜头速度曲线对照。 | 以飞机经过灯杆为锚点比较视差和倒影 |
| <a id="r-2134860610647298402"></a>[ÁMBAR 城市与灯船运镜 · GPT-6.3 · @xyzpixels](https://x.com/xyzpixels/status/2134860610647298402)<br>[星桥放鸢](../experiments/README.md#span) · [站外已试](https://t9t9.github.io/Ambar/?lang=en) | **L3** | 可回中、收翼、落桥和重试，未完整核对城市与灯船镜头。 | 对齐起飞、转向和落桥的视野角与地平线 |


<a id="review-d"></a>

## 美术与技术美术

### D2 · 自然地形与植被

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2128478520854896650"></a>[榉林 · @threejs](https://x.com/threejs/status/2128478520854896650)<br>[鸟妈妈回家](practices/beech-nest.md) · [作品说明](../demos/beech-nest/README.md) · [入口待验](https://akella.github.io/codevember-2026/24/) | **L3** | 已有林冠、八万片叶子与基于天空遮挡的光柱，原作运行环境未打通。 | 固定太阳与视点，对照云层遮挡前后的透光强度 |
| <a id="r-2130302833106784451"></a>[林径厚涂场景 · @Zedumoff](https://x.com/Zedumoff/status/2130302833106784451)<br>[五桶蜂蜜](practices/honey-path.md) · [作品说明](../demos/honey-path/README.md) | **L3** | 后处理按线条方向涂抹，松林与木桶已入场，缺移动中的笔触验收。 | 逐帧比较路面笔触、树影和远处色阶 |
| <a id="r-2131163819645026652"></a>[林中机械遗迹 · @threejs](https://x.com/threejs/status/2131163819645026652)<br>[石头巨人睡着了](practices/stone-giant.md) · [作品说明](../demos/stone-giant/README.md) | **L3** | 齿轮收集与机械遗迹启动已实现，林地与遗迹构图未验。 | 在同一视角检查机械比例、苔藓覆盖和寻物可读性 |
| <a id="r-2135722845875650798"></a>[树枝与花篷运动 · 中段演示 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2135722845875650798)<br>[汀岸晚班车 · C 研究版](practices/leafstorm-tram.md) · [作品说明](../demos/leafstorm-tram/README.md) · [M6/M9](../demos/leafstorm-tram/archive/2026-12-27/README.md) | **L3** | 树冠花篷可单独开关，枝梢响应与原片运动仍缺逐帧核对。 | 测主枝、梢端和花篷的相位差及回弹 |
| <a id="r-2130965244034023885"></a>[雨后枫叶苔球 · @cfenghub](https://x.com/cfenghub/status/2130965244034023885)<br>[小蜗牛的星球](practices/moss-ball.md) · [作品说明](../demos/moss-ball/README.md) | **L3** | 球面行走、雨停和发芽已实现，枫叶湿润质感缺对照。 | 锁定球面位置，核对雨前后叶色、透光与高光 |
| <a id="r-2128447734046765060"></a>[Wild 水彩树 · @madebywild](https://x.com/madebywild/status/2128447734046765060)<br>[小红鸟和松树](practices/snow-pine.md) · [作品说明](../demos/snow-pine/README.md) · [入口待验](https://tree.by.wild.builders/) | **L3** | 摇树带动分层落雪，枝叶的水彩渗色与纸纹没有同帧证据。 | 检查树梢运动前后的边缘晕染与纸纹稳定性 |

### D3 · 建筑与城市空间

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2129638502782636141"></a>[雨夜城市与地铁剖面 · @diegocabezas01](https://x.com/diegocabezas01/status/2129638502782636141)<br>[末班地铁](practices/last-train.md) · [作品说明](../demos/last-train/README.md) | **L3** | 有进站、错选票和上车流程，城市剖面的可见层次待核。 | 同机位核对地面街道、楼梯与站台位置 |
| <a id="r-2129638501801144751"></a>[雨夜城市与地铁剖面 · @diegocabezas01](https://x.com/diegocabezas01/status/2129638501801144751)<br>[末班地铁](practices/last-train.md) · [作品说明](../demos/last-train/README.md) | **L3** | 地铁内外已按行程衔接，未比较此帖的雨夜光线与剖面切换。 | 记录进站前后灯光、遮挡及乘客比例 |
| <a id="r-2129442682531660010"></a>[Niwa 浮岛神社 · @noireservoir](https://x.com/noireservoir/status/2129442682531660010)<br>[云上的小神社](practices/cloud-shrine.md) · [作品说明](../demos/cloud-shrine/README.md) | **L3** | 浮岛点灯和萤火虫归队可操作，神社造型与天空关系未验。 | 对照岛体轮廓、灯光距离和前景遮挡 |

### D4 · 微缩与手工场景

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2131066913824309623"></a>[太空游乐场微缩景 · @apekshik](https://x.com/apekshik/status/2131066913824309623)<br>[火星游乐场](practices/mars-playground.md) · [作品说明](../demos/mars-playground/README.md) | **L3** | 秋千、滑梯、木马可分段响应，微缩游乐场的景深比例待验。 | 从相同俯角检查设施尺度和遮挡关系 |
| <a id="r-2128675595089494463"></a>[Nocturne 氛围小镇 · @Rainandust](https://x.com/Rainandust/status/2128675595089494463)<br>[唱片小镇](practices/record-town.md) · [作品说明](../demos/record-town/README.md) | **L3** | 小镇能按格位加层并用地址恢复，形成局部立体层次。 | 在同机位核对前后遮挡、灯光层次及重载构图 |
| <a id="r-2134398098067640321"></a>[Trestle & Timber 季节与时段 · Astra 6.3 · @thejsnode](https://x.com/thejsnode/status/2134398098067640321)<br>[雾杉邮轨](../experiments/README.md#trestle) · [入口待验](https://trestle-and-timber.angelrod.workers.dev/) | **L3** | 模型桌可换季、会车、制动和投递，时段与季节的完整组合待验。 | 同一列车位置切换四季和昼夜，排查光色跳变 |

### D5 · 材质与风格化着色

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2126838376523309238"></a>[程序化水粉／油画世界 · @NegativeVibrat1](https://x.com/NegativeVibrat1/status/2126838376523309238)<br>[候潮 · 岬角观察室](practices/tide-headland.md) · [作品说明](../demos/tide-headland/README.md) | **L1** | 潮位和静止控制已做，未找到这条水粉参考对应的笔触生成记录。 | 先拆出天空、岸线与水面各自的笔触规则 |
| <a id="r-2126498813661913532"></a>[程序化水粉／油画世界 · @elyradream](https://x.com/elyradream/status/2126498813661913532)<br>[候潮 · 岬角观察室](practices/tide-headland.md) · [作品说明](../demos/tide-headland/README.md) | **L1** | 共用海岬作品，潮汐动画无法证明此帖的油画表现得到复现。 | 锁定一段镜头，标出近远景笔触尺度与变化 |
| <a id="r-2126321608860037351"></a>[程序化水粉／油画世界 · @purelivn](https://x.com/purelivn/status/2126321608860037351) · 待核 404<br>[候潮 · 岬角观察室](practices/tide-headland.md) · [作品说明](../demos/tide-headland/README.md) | **L1** | 只留有风格关联，原帖待核，现有潮位测试无法确认视觉来源。 | 找可核验的出处并明确水粉材质目标 |
| <a id="r-2121216070375612527"></a>[程序化水粉／油画世界 · @rewind02](https://x.com/rewind02/status/2121216070375612527)<br>[候潮 · 岬角观察室](practices/tide-headland.md) · [作品说明](../demos/tide-headland/README.md) | **L1** | 海岬有动态潮水，未找到程序化油画生成方式与本帖的直接验证。 | 固定海面种子，验证笔触朝向与跨帧稳定性 |
| <a id="r-2121575140307706285"></a>[可步行油画 · @rewind02](https://x.com/rewind02/status/2121575140307706285)<br>[走进秋天](practices/autumn-walk.md) · [作品说明](../demos/autumn-walk/README.md) | **L3** | 行走、接近伙伴和恢复色彩已实现，移动中的油画质感待比。 | 固定步速巡游，核对笔触漂移与场景视差 |

### D6 · 光照与色彩

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2131325591328854525"></a>[红光洞窟 · @threejs](https://x.com/threejs/status/2131325591328854525)<br>[一串会唱歌的果子](practices/singing-fruit.md) · [作品说明](../demos/singing-fruit/README.md) | **L3** | 已有洞内发光果实和水中倒影交互，色彩还原未验证。 | 对照红光半径、水面倒影与暗部可读性 |
| <a id="r-2134753528682066344"></a>[暖光俯视场景 · @Howaboua](https://x.com/Howaboua/status/2134753528682066344)<br>[雨巷灯市](../experiments/README.md#rain) | **L3** | 雨巷可按距离和遮挡逐灯点亮，湿面与棚影的暖光过渡未在不同屏幕实测。 | 对比高亮屏和暗屏上的地砖、灯下与树影亮度 |
| <a id="r-2134717975403827332"></a>[同机位十种光照氛围 · Three.js · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2134717975403827332)<br>[潮埠灯谱](../experiments/README.md#prism) · [入口待验](https://blog.lumio.games/lighting/) | **L3** | 已实现湿度、雾、灯光和夜景切换，未逐一覆盖十种原光照。 | 固定相机和曝光，按十组预设留对照帧 |
| <a id="r-2130085195126898774"></a>[Ember Forge 昼夜灯光 · @danjan_design](https://x.com/danjan_design/status/2130085195126898774)<br>[借一点火](practices/ember-town.md) · [作品说明](../demos/ember-town/README.md) | **L3** | 沿建筑传火点灯可用，尚未覆盖完整昼夜照明变化。 | 同机位检查天空、窗灯、地面反射三者的过渡 |

### D7 · 粒子与动态特效

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2135722700223955387"></a>[干净底画与空间延迟风场 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2135722700223955387)<br>[汀岸晚班车 · C 研究版](practices/leafstorm-tram.md) · [作品说明](../demos/leafstorm-tram/README.md) · [M6/M9](../demos/leafstorm-tram/archive/2026-12-27/README.md) | **L3** | 移除电车能检查底画，风场有独立实验，空间传播时差未定量比对。 | 从左到右抽取三个树冠，测阵风峰值到达时差 |
| <a id="r-2135722560029692114"></a>[静画到黄昏落叶风暴 · 七层实时拆解 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2135722560029692114)<br>[汀岸晚班车 · C 研究版](practices/leafstorm-tram.md) · [作品说明](../demos/leafstorm-tram/README.md) · [M6/M9](../demos/leafstorm-tram/archive/2026-12-27/README.md) | **L3** | 有可重复定位的落叶分层实验，单帧不能证明整场风暴自然。 | 比较风起、峰值、平息三段的叶密度与轨迹 |
| <a id="r-2135722948824625416"></a>[三维落叶与岸边沉积 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2135722948824625416)<br>[汀岸晚班车 · C 研究版](practices/leafstorm-tram.md) · [作品说明](../demos/leafstorm-tram/README.md) · [M6/M9](../demos/leafstorm-tram/archive/2026-12-27/README.md) | **L3** | 已能隔离落叶层，触水有专项研究，岸边堆积的长期稳定性未验。 | 重复落叶入水，检查岸边穿透和沉积数量 |
| <a id="r-2134729930458148959"></a>[四种元素爆炸与血条反馈 · Gemini Helium · @AureliusBuilds](https://x.com/AureliusBuilds/status/2134729930458148959)<br>[余波街区](../experiments/README.md#pulse) | **L4** | 四种命中状态均有反馈，已分别操作到清场和失败。 | 固定命中事件比对爆点、扣血帧与色觉可辨性 |
| <a id="r-2130242796368077168"></a>[雪景水晶球 · @threejs](https://x.com/threejs/status/2130242796368077168)<br>[摇一摇](practices/snow-globe.md) · [作品说明](../demos/snow-globe/README.md) | **L3** | 摇动积能可换季，球内飘雪和折射观感尚无同机位复核。 | 固定摇动次数，检查雪粒沉降与玻璃边缘 |

### D8 · 水体与天气

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2135723253171708384"></a>[波面、浮力、程序声景与无字成片 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2135723253171708384)<br>[汀岸晚班车 · C 研究版](practices/leafstorm-tram.md) · [作品说明](../demos/leafstorm-tram/README.md) · [M6/M9](../demos/leafstorm-tram/archive/2026-12-27/README.md) | **L3** | 波面与漂浮物有分层研究，归档片无声，未覆盖程序声景。 | 分开检查浮力滞后与事件触发音效，使用自制声音 |
| <a id="r-2135723040721801239"></a>[电车遮挡、尾流及湿地反光 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2135723040721801239)<br>[汀岸晚班车 · C 研究版](practices/leafstorm-tram.md) · [作品说明](../demos/leafstorm-tram/README.md) · [M6/M9](../demos/leafstorm-tram/archive/2026-12-27/README.md) | **L3** | 同帧车位接近，湿路反光较碎，车尾经过后的连续性待验。 | 在车头进入、完全遮挡和驶离三帧检查光与尾流 |
| <a id="r-2130158232320799173"></a>[独钓寒江雪 · @gofelixpy](https://x.com/gofelixpy/status/2130158232320799173)<br>[独钓寒江雪](practices/snow-river.md) · [作品说明](../demos/snow-river/README.md) · [入口待验](https://felixpy.com/vitrine/scenes/three-snowy-river) | **L3** | 浮标与水位联动，低水位可自行恢复，雪雾与留白未比较。 | 核对降雪密度、岸线对比度及静水节奏 |
| <a id="r-2127925350768509061"></a>[洛杉矶雨夜技术说明 · @eddietree](https://x.com/eddietree/status/2127925350768509061)<br>[洛杉矶雨夜](practices/rain-in-la.md) · [作品说明](../demos/rain-in-la/README.md) | **L3** | 用静物约束路径并估计湿路深度，车灯与轮胎水雾仍偏弱。 | 对齐相机轨迹和三个采样点的反光宽度 |
| <a id="r-2122298720955830563"></a>[油画航海与昼夜变化 · @rewind02](https://x.com/rewind02/status/2122298720955830563)<br>[候潮 · 岬角观察室](practices/tide-headland.md) · [作品说明](../demos/tide-headland/README.md) | **L3** | 航海潮位与静止切换可控，昼夜过程与油画笔触仍未对照。 | 连续记录日落至夜间的天海亮度与航迹 |

### D9 · 像素与字符画

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2128938591954882827"></a>[八色像素氛围参考 · @AnasAbdin](https://x.com/AnasAbdin/status/2128938591954882827)<br>[等末班车](practices/last-bus.md) · [作品说明](../demos/last-bus/README.md) | **L3** | 已实现八色量化和色阶交界处的网点处理，未做整段输出计色。 | 逐帧核对色数、边缘网点与暗部可读性 |
| <a id="r-2124155890752442681"></a>[复古像素 3D 林中场景 · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2124155890752442681)<br>[旧电脑里的小芽](practices/old-screen.md) · [作品说明](../demos/old-screen/README.md) | **L3** | 旧电脑、草地与树丛已落地，采用低分辨率放大和景深处理。 | 核对转镜时像素网格和灌木遮挡层次 |
| <a id="r-2123920955353538711"></a>[复古像素林中场景 · @eddietree](https://x.com/eddietree/status/2123920955353538711)<br>[旧电脑里的小芽](practices/old-screen.md) · [作品说明](../demos/old-screen/README.md) | **L3** | 旧电脑屏内外会同步生长，原帖的林地层次和光斑仍缺对比。 | 比较斜光、青苔和背景树影随镜头的变化 |
| <a id="r-2121230694860890582"></a>[像素树的风 · @asynkimo](https://x.com/asynkimo/status/2121230694860890582)<br>[风中像素林](practices/wind-pixel-forest.md) · [作品说明](../demos/wind-pixel-forest/README.md) | **L3** | 可并存四阵风，暂停能冻结模拟时间，像素树响应待对照。 | 逐帧检查树干稳定性与树冠波峰传播 |
| <a id="r-2121584360247988409"></a>[像素树整像素风动画 · @vikingmute](https://x.com/vikingmute/status/2121584360247988409)<br>[风来了](practices/pinwheel-wind.md) · [作品说明](../demos/pinwheel-wind/README.md) · [风中像素林](practices/wind-pixel-forest.md) · [作品说明](../demos/wind-pixel-forest/README.md) | **L3** | 风力能分配到树与风车，尚缺整像素位移和抖动验证。 | 以整数倍放大核查轮廓是否出现亚像素闪动 |

### D10 · 插画与美术风格

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2131490904997515461"></a>[Astra 代码动效 · @notjazii](https://x.com/notjazii/status/2131490904997515461)<br>[小红点去哪儿](practices/red-dot.md) · [作品说明](../demos/red-dot/README.md) | **L3** | 已把红点串联成多种形态，未核对原帖的具体运动路径。 | 对齐三个关键姿态和变形持续时间 |


<a id="review-e"></a>

## AI 与创作工作流

### E2 · 三维生成与资产转换

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2120121332700705203"></a>[Keraunos 作者工序说明 · @yugen_matuni](https://x.com/yugen_matuni/status/2120121332700705203)<br>[星星隧道](practices/star-tunnel.md) · [作品说明](../demos/star-tunnel/README.md) | **L1** | 已有飞行作品，未发现按作者工序从机体分件到交互模型的复跑记录。 | 对自制飞行器记录建模、简化和运行时替换步骤 |

### E4 · 辅助编程与原型

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2109452512160039063"></a>[Tidebreaker 分阶段做游戏 · @chongdashu](https://x.com/chongdashu/status/2109452512160039063)<br>[海上的大个子](practices/sea-giant.md) · [作品说明](../demos/sea-giant/README.md) · [雾里航路](PRACTICE.md#雾里航路) · [作品说明](../demos/fog-harbour/README.md) · [入口待验](https://tidebreaker.vercel.app/) | **L1** | 巨人形象与海上场景被借鉴，现有航路测试无法验证分阶段制作流程。 | 为概念、资产、声景和交互分别保留一个可复测版本 |


<a id="review-f"></a>

## 引擎与工程技术

### F1 · 浏览器图形与 WebGL

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2132203912140562936"></a>[高斯泼溅四组样片 · @pradeepXkapoor](https://x.com/pradeepXkapoor/status/2132203912140562936)<br>[圆盘里的小池塘](practices/deer-pond.md) · [作品说明](../demos/deer-pond/README.md) · [开进花树的电车](practices/blossom-tram.md) · [作品说明](../demos/blossom-tram/README.md) · [驮着家的老乌龟](practices/turtle-house.md) · [作品说明](../demos/turtle-house/README.md) | **L2** | 已按样片拆出林中圆盘、花树电车和龟屋构图，但三件绘本不足以证明泼溅技术复现。 | 用同一几何样本验证深度排序和斜视遮挡 |
| <a id="r-2124144043366244744"></a>[像素 Splat 与 2.5D · @suemaruuuuuuX](https://x.com/suemaruuuuuuX/status/2124144043366244744)<br>[原初点云匣](PRACTICE.md#原初点云匣) · [作品说明](../demos/coastal-cairn-splat/README.md) | **L3** | 点云解码和排序已有可运行实现，模式回退已通过测试，横向探索未独立验收。 | 分别在像素和平滑模式实测转动和恢复 |
| <a id="r-2123198696867373386"></a>[像素风 3D 点云 · @JungleSilicon](https://x.com/JungleSilicon/status/2123198696867373386)<br>[月亮船](practices/moon-boat.md) · [作品说明](../demos/moon-boat/README.md) | **L3** | 月亮船用网点色块与三层上色近似点云外观，尚无同一路线的点云解码证据。 | 用同一自制场景比较色块与点云的深度遮挡 |
| <a id="r-2123340518125916209"></a>[像素风 3D Gaussian Splatting · @BeyondTheBoxCN](https://x.com/BeyondTheBoxCN/status/2123340518125916209)<br>[月亮船](practices/moon-boat.md) · [作品说明](../demos/moon-boat/README.md) · [原初点云匣](PRACTICE.md#原初点云匣) · [作品说明](../demos/coastal-cairn-splat/README.md) | **L3** | 关联查看器可处理高斯体，模式回退已修复，月舟的点云路线仍待证。 | 切换模式后验证斜视遮挡和上下文恢复 |

### F2 · Three.js

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2131518975896932835"></a>[Three.js 霓虹东京 · @crtvTeknologist](https://x.com/crtvTeknologist/status/2131518975896932835)<br>[天上的大鱼](practices/sky-fish.md) · [作品说明](../demos/sky-fish/README.md) | **L3** | 有多层城市目标和大鱼接近反馈，霓虹材质与反射待核。 | 锁定镜头比较招牌溢光、暗部和楼间视差 |

### F6 · 世界构建、存档与联网

| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |
|---|---|---|---|
| <a id="r-2133212898059301289"></a>[多人地图部署与在线对局 · Astra 6.3 · @ctnicholasdev](https://x.com/ctnicholasdev/status/2133212898059301289)<br>[双港调度](../experiments/README.md#isles) · [入口待验](https://lblcks.io/FdRosUC) | **L3** | 同机双标签能抢道、避免重复扣款和刷新重连，尚非跨设备联机。 | 在两台设备同时修桥，断线后核对账款与地图 |
| <a id="r-2132554396475203629"></a>[THE IRONY 场景内存档终端 · 未注明模型 · @IRONY_the_game](https://x.com/IRONY_the_game/status/2132554396475203629)<br>[零点中继](../experiments/README.md#relay) | **L4** | 两槽写入、取消覆盖、重载和乘梯通关均有桌面与模拟触屏记录。 | 中途退出重进，检查两槽位置、道具和开闸状态 |
