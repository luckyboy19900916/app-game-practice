// 展厅卡片只维护展示顺序和专属文案。名称、上架状态和分类以 catalog.mjs 为准。
import { works } from './catalog.mjs';

const cards = [
  {
    "slug": "red-leaf-spring",
    "code": "X01",
    "subtitle": "会自己站起来的纸书",
    "stack": "Three.js · 纸艺世界来自 Papertrails（MIT）",
    "summary": "一片红叶想找春天。点一点屏幕，跟着它走过秋天的村子、点亮夜里的路灯、在雪丛里找朋友，最后看它长成一棵大树。",
    "controls": "点哪里走哪里，也可以按住拖着走 · 方向键 / WASD · M 键静音",
    "metrics": "模拟手机（390×844）与桌面（1280×800）完整走完四章，没有报错；真手机还没试。",
    "testCmd": "node demos/red-leaf-spring/verify.mjs"
  },
  {
    "slug": "snow-river",
    "code": "X05",
    "subtitle": "小熊猫钓上来一个塞子",
    "stack": "Three.js · 受 @gofelixpy 的作品启发，程序自写",
    "summary": "雪夜的江上，小熊猫在船头钓鱼。它钓上来的是江底的塞子——江水流光，螃蟹爬出来，蚌壳里藏着珍珠。",
    "controls": "点红浮标拔塞子 · 点水面起涟漪 · 拖动转着看 · M 键静音",
    "metrics": "模拟手机（390×780）上点、拖走通，没有报错；真手机还没试。",
    "testCmd": "node demos/snow-river/verify.mjs"
  },
  {
    "slug": "autumn-walk",
    "code": "X06",
    "subtitle": "帮秋天找回颜色",
    "stack": "Three.js · 受 @rewind02 的可步行油画启发，程序自写",
    "summary": "秋天的颜色丢了，林子只剩铅笔灰。找到红狐狸、黄小鸭、绿青蛙，颜色就一圈圈染回来。",
    "controls": "按住屏幕往前走，左右拐弯 · 方向键 / WASD · M 键静音",
    "metrics": "模拟手机（390×780）上按住屏幕走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/autumn-walk/verify.mjs"
  },
  {
    "slug": "water-koto",
    "code": "X03",
    "subtitle": "点点水面，哄月亮睡觉",
    "stack": "Three.js · 受 @KanaWorks_AI 的水琴启发，程序自写",
    "summary": "月亮睡不着。点点水面，涟漪荡过去叫醒荷花，六朵荷花一起唱《茉莉花》，月亮打个哈欠，盖上云被子睡着了。",
    "controls": "点水面叫醒荷花、弹出音符，手指划过是一串音 · 1–6 键 · M 键静音",
    "metrics": "模拟手机（390×780）上走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/water-koto/verify.mjs"
  },
  {
    "slug": "record-town",
    "code": "X07",
    "subtitle": "种几座房子，写一首歌",
    "stack": "Three.js · 受 @Rainandust 的 Nocturne 启发，程序自写",
    "summary": "唱片上站着一圈小房子，转到唱针底下就唱一个音，楼越高音越高。把空地盖满，就是自己写的一首歌，还能连小镇一起送给朋友。",
    "controls": "点空地盖房子，点房子加高一层 · 拖动拨唱片 · M 键静音",
    "metrics": "模拟手机（390×780）上试过盖房、加高、拨唱片和送给朋友，没有报错；真手机还没试。",
    "testCmd": "node demos/record-town/verify.mjs"
  },
  {
    "slug": "rain-store",
    "code": "X08",
    "subtitle": "下雨了，小动物来躲雨",
    "stack": "Three.js · 受 @BilalGreyrat 的便利店启发，程序自写",
    "summary": "雨夜里，小动物一个个来便利店躲雨，孩子看图给它们递上热包子、热牛奶。最后把招牌点亮，帮小鸭子等来妈妈，雨停了，天亮了，出彩虹了。",
    "controls": "点卡片递吃的，点招牌点亮它 · 拖动转着看 · M 键静音",
    "metrics": "模拟手机（390×780）上走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/rain-store/verify.mjs"
  },
  {
    "slug": "last-train",
    "code": "X09",
    "subtitle": "送小兔子去外婆家",
    "stack": "Three.js · 受 @diegocabezas01 的城市剖面启发，程序自写",
    "summary": "把城市切开来看：陪小兔子坐扶梯、买票、叫醒打瞌睡的小老鼠，赶上末班车。地铁从山里钻出来，沿着孩子点亮的星星飞上天，去月亮旁边的外婆家。",
    "controls": "跟着光圈点 · 拖动转着看 · M 键静音",
    "metrics": "模拟手机（390×780）上走完全程两遍，没有报错；真手机还没试。",
    "testCmd": "node demos/last-train/verify.mjs"
  },
  {
    "slug": "neon-arcade",
    "code": "X10",
    "subtitle": "抓个娃娃，送给淋雨的小动物",
    "stack": "Three.js · 受 @teddyaisi 的雨夜东京街机启发，程序自写",
    "summary": "下雨的夜里，街角的游戏厅还亮着。淋湿的小动物跑来躲雨，孩子亲手开抓娃娃机，抓出它们想要的娃娃。最后纸箱里的小猫想要的，是一个家。",
    "controls": "点娃娃对准 · 按“抓”放下爪子 · M 键静音",
    "metrics": "模拟手机竖屏和横屏各走完两遍，没有报错；真手机还没试。",
    "testCmd": "node demos/neon-arcade/verify.mjs"
  },
  {
    "slug": "moon-boat",
    "code": "X11",
    "subtitle": "送月亮回天上",
    "stack": "Three.js · 受 JungleSilicon 的像素点云启发，程序自写",
    "summary": "月亮打瞌睡掉进了星河，变成一条小船。孩子用手指带着小巫师划船，一路点灯、叫醒小动物，河上的光点连起来是一首《小星星》，最后穿过星门，月亮回家。",
    "controls": "按住前面的河水 · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/moon-boat/verify.mjs"
  },
  {
    "slug": "ice-lantern",
    "code": "X12",
    "subtitle": "送小雁去找妈妈",
    "stack": "Three.js · 受 @Ravine_Studios 的 The North Shore 启发，程序自写",
    "summary": "大雁南飞，一只小雁掉了队。孩子用手指带着小女孩滑冰，绕一圈叫醒一个朋友：冰底下的鱼、冻住的星星、雪堆里的小狐狸；最后在冰上画一颗最大的心，雁妈妈看见了。",
    "controls": "按住冰面滑过去 · 按在圈里会自己绕 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/ice-lantern/verify.mjs"
  },
  {
    "slug": "snow-globe",
    "code": "X13",
    "subtitle": "水晶球里的四季",
    "stack": "Three.js · 受 @threejs 转发的雪景水晶球启发，程序自写",
    "summary": "水晶球里住着小兔子和它的雪人。摇一次换一个季节：春天雪人化了，孩子帮小兔子把胡萝卜鼻子种下去，夏天浇水，秋天拔萝卜，再摇回冬天，雪人又回来了。",
    "controls": "左右摇（手机可以真的晃） · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/snow-globe/verify.mjs"
  },
  {
    "slug": "mars-playground",
    "code": "X14",
    "subtitle": "谁来陪我玩",
    "stack": "Three.js · 受 @apekshik 的太空游乐场启发，程序自写",
    "summary": "小宇航员一个人在火星上荡秋千。孩子推推空秋千、挖开沙堆、送出小熊，把三个躲着的外星小朋友一个个请出来一起玩。",
    "controls": "跟着光圈点 · 拖着转 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/mars-playground/verify.mjs"
  },
  {
    "slug": "moss-ball",
    "code": "X15",
    "subtitle": "走一圈，要一个秋天",
    "stack": "Three.js · 受 @cfenghub 的枫叶苔球启发，程序自写",
    "summary": "一颗吊着的苔藓球，是小蜗牛的整个世界。它慢慢走了一圈，遇见瓢虫、大雨和萤火虫；冬天过去，走过的路都开了花。",
    "controls": "跟着光圈点 · 拖着转 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/moss-ball/verify.mjs"
  },
  {
    "slug": "honey-path",
    "code": "X16",
    "subtitle": "从一数到五",
    "stack": "Three.js · 受 @Zedumoff 的厚涂森林启发，程序自写",
    "summary": "小熊一跳，五桶蜂蜜全滚进了松林。孩子帮它一桶一桶找回来，每找到一桶就多一个朋友，最后从一数到五。",
    "controls": "跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/honey-path/verify.mjs"
  },
  {
    "slug": "stone-giant",
    "code": "X17",
    "subtitle": "谁来给它上发条",
    "stack": "Three.js · 受 @threejs 展示的作品启发，程序自写",
    "summary": "密林里睡着一个石头巨人，脑门里的大钟停了。孩子找回三个躲起来的小齿轮，上好发条，巨人睁开眼，从画框里伸手送出一朵花。",
    "controls": "找齿轮 · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/stone-giant/verify.mjs"
  },
  {
    "slug": "hush-castle",
    "code": "X18",
    "subtitle": "别让小怪兽吵醒他",
    "stack": "Three.js · 受 @sunset_evm 的微缩塔防启发，程序自写",
    "summary": "月光下的小山谷，一支吵闹的小怪兽乐队走向城堡。孩子在路边摆上会唱摇篮曲的小塔，把它们一个个哄睡，盖好被子，再帮小王子关灯。",
    "controls": "点圆圈放小塔 · 盖被子 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/hush-castle/verify.mjs"
  },
  {
    "slug": "hippo-run",
    "code": "X19",
    "subtitle": "小河马追着跑",
    "stack": "Three.js · 受 @jony_palino 的河马跑步动画启发，程序自写",
    "summary": "太阳要下山了，小河马还没跟它说晚安。它踩着水追过红树林，捎上小鸭子和小青蛙，跑到海边，正好赶上太阳眨眼说“明天见”。",
    "controls": "点小河马跳 · 点朋友带上 · 点三下冲刺 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/hippo-run/verify.mjs"
  },
  {
    "slug": "paper-fan",
    "code": "X20",
    "subtitle": "指尖一拨，小镇就醒",
    "stack": "Three.js · 受 @Rainandust 的唱片机水乡启发，程序自写",
    "summary": "八音盒上立着折扇和江南水乡。拧三下发条，它唱起《茉莉花》；转一转盒子，小船上的阿宝就往前划，点亮路灯、钻过石桥、摘一枝梅花，去敲外婆家的门。",
    "controls": "点钥匙拧发条 · 往左拨转盒子 · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/paper-fan/verify.mjs"
  },
  {
    "slug": "cloud-shrine",
    "code": "X21",
    "subtitle": "小狐狸在等萤火虫回家",
    "stack": "Three.js · 受 @noireservoir 的 Niwa 浮岛启发，程序自写",
    "summary": "云海上漂着一座像素小岛。太阳下山，帮小狐狸点亮石灯笼；天黑了摇响神社的铃铛，萤火虫就从云里飞回池塘，排成一颗心；再给迷路的那只照个路，它落在小狐狸的鼻子上。",
    "controls": "跟着光圈点 · 手指左右拖转岛 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/cloud-shrine/verify.mjs"
  },
  {
    "slug": "cat-nap",
    "code": "X22",
    "subtitle": "谁都想睡在太阳底下",
    "stack": "Three.js · 受 @IndieGameJoe 分享的猫咪排座玩法启发，程序自写",
    "summary": "天窗漏下一块方方的太阳，五只形状不同的猫都想挤进去睡午觉。帮它们一只一只躺进发光的格子里，正好挤满；太阳挪走了，大家一起跟着挪一挪，打着呼噜睡着了。",
    "controls": "点猫或把猫拖进发光的格子 · 跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，点和拖都试过，没有报错；真手机还没试。",
    "testCmd": "node demos/cat-nap/verify.mjs"
  },
  {
    "slug": "last-bus",
    "code": "X23",
    "subtitle": "小兔在雪里等妈妈回家",
    "stack": "Three.js · 受 @AnasAbdin 的八色像素画启发，程序自写",
    "summary": "雪夜的公交站，只用八种颜色画成。小兔提着灯笼等末班车：点亮灯笼、接住雪花，举起灯笼让司机看见。车开走了，妈妈就站在那里；两个一起踩着雪回家，留下一大一小两串脚印。",
    "controls": "跟着光圈点 · 手指左右拖转画面 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/last-bus/verify.mjs"
  },
  {
    "slug": "ember-town",
    "code": "X24",
    "subtitle": "小火龙给每家送火种",
    "stack": "Three.js · 受 @danjan_design 的 Ember Forge 小镇启发，程序自写",
    "summary": "火山脚下的像素小镇，岩浆河从房子中间流过。太阳下山了，家家的火都熄了，小火龙提着灯笼去岩浆河借一点火，一家一家送过去；钟楼一响，全镇的窗户都亮了。最后，她把剩下的一点火还给小岛上的火盆。",
    "controls": "跟着光圈点 · 手指左右拖转画面 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/ember-town/verify.mjs"
  },
  {
    "slug": "old-screen",
    "code": "X25",
    "subtitle": "浇浇水，小芽就长高",
    "stack": "Three.js · 受 @eddietree 的复古像素林中场景启发，程序自写",
    "summary": "草丛里躺着一台长了青苔的旧电脑，屏幕里有一盆小芽。小雨给电脑旁的空地浇水，地上长出花，屏幕里的小芽也跟着长高；按一下绿按钮，屏幕里出了太阳，里里外外的花一起开，还飞出一只小蝴蝶。",
    "controls": "跟着光圈点 · 手指左右拖转画面 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/old-screen/verify.mjs"
  },
  {
    "slug": "snow-pine",
    "code": "X26",
    "subtitle": "下雪天，小松树来了客人",
    "stack": "Three.js · 受 @madebywild 的水彩树启发，程序自写",
    "summary": "纸上的蓝色水彩画：雪地里一棵孤单的小松树。小红鸟飞来做客，帮它抖掉雪、挂上红果子；小兔子顺着脚印来了；树顶放上星星，转一转，小松树就唱起《平安夜》。",
    "controls": "跟着光圈点 · 手指左右拖转树 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/snow-pine/verify.mjs"
  },
  {
    "slug": "puddle-hop",
    "code": "X27",
    "subtitle": "跳进水洼，去灯笼街玩",
    "stack": "Canvas 像素 · 用 OpenPixel 水洼倒影的 MIT 画法",
    "summary": "下雨的夜里，穿黄雨衣的小女孩在水洼里看见另一条街：挂满灯笼，天上游着鲸鱼，还有个女孩在招手。跳进去，画面整个翻过来；两个人听鲸鱼唱歌、放一盏天灯，再跳回家，雨已经停了。",
    "controls": "跟着光圈点 · 点水洼泛波纹 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/puddle-hop/verify.mjs"
  },
  {
    "slug": "pinwheel-wind",
    "code": "X28",
    "subtitle": "小刺猬举着风车等风",
    "stack": "Canvas 像素 · 受 SpriteCook 风中像素树教程启发，画面程序自画",
    "summary": "今天一点风也没有，小刺猬的风车不转。吹口气、问问大橡树和松树，再点远处的白桦，风就顺着小路吹过来：树冠一簇一簇地摇，风车呼呼转，八音盒跟着转速唱《蓝色多瑙河》。天黑了，小刺猬缩成小球睡着。",
    "controls": "跟着光圈点 · 点哪棵树它就摇 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/pinwheel-wind/verify.mjs"
  },
  {
    "slug": "beech-nest",
    "code": "X29",
    "subtitle": "阳光里，小鸟在等妈妈",
    "stack": "Three.js · 受 @threejs 分享的榉林作品启发，程序自写",
    "summary": "躺在榉树林里往上看，光柱穿过树叶。三只小鸟在窝里等妈妈：点鸟窝叫妈妈，点太阳请云让开，光里飞来的鸟妈妈转着圈回家，一只一只喂饱小鸟；天黑了，她张开翅膀盖住小鸟，萤火虫亮起来。",
    "controls": "跟着光圈点 · 点小鸟会叽叽叫 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/beech-nest/verify.mjs"
  },
  {
    "slug": "picnic-list",
    "code": "X30",
    "subtitle": "小兔把要带的东西一样样打勾",
    "stack": "网页 · 用 Looseleaf 的 MIT 手绘引擎（Kevin Ngo）",
    "summary": "星期五晚上，小兔在手绘本子上计划野餐：给冰淇淋和气球打勾，从贴纸里请来两个朋友，请雨明天别来，点月亮睡觉。星期六点“出发！”，整页本子飞走，野餐垫铺满桌面，大家一起吃东西、放气球。",
    "controls": "跟着光圈点 · 点小动物会叫 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/picnic-list/verify.mjs"
  },
  {
    "slug": "sea-giant",
    "code": "X31",
    "subtitle": "下雨的夜里，去点亮他的心",
    "stack": "Three.js · 受 @chongdashu 的 Tidebreaker 启发，程序自写",
    "summary": "暴风雨把海上大个子心里的光浇灭了。提着灯的小孩跳过一根根木桩，把灯里的光分给他；大个子醒来，把小孩托到胸前，用心里的光给迷路的小船照路。乌云散开，月亮出来，他睡着了，心里的光一直亮着。",
    "controls": "跟着光圈点 · 左右拖一点转着看 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/sea-giant/verify.mjs"
  },
  {
    "slug": "star-tunnel",
    "code": "X32",
    "subtitle": "小熊开着飞船，穿过大圆环回家",
    "stack": "Three.js · 受 @yugen_matuni 的 Keraunos 启发，程序自写",
    "summary": "小熊在太空站玩了一整天，开着白色小飞船穿过一圈圈绿色大圆环回家。路上请圆门像花一样打开，收好三颗星星糖，带上一个迷路的小机器人，再打开大灯，把坏了灯的一段隧道一圈圈照亮。出了隧道，小行星上的小房子就是家，妈妈从窗户里探出头来。",
    "controls": "跟着光圈点 · 左右拖一点转着看 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/star-tunnel/verify.mjs"
  },
  {
    "slug": "snow-angels",
    "code": "X33",
    "subtitle": "两个小伙伴，在路灯下的雪地里",
    "stack": "Canvas 像素 · 受 @dmitri_builds 的雪天使像素动画启发，程序自写",
    "summary": "下雪的晚上，红红和蓝蓝躺在路灯下金黄的雪地里。帮她们一个一个划雪天使，再点亮路灯，让落下来的雪变成金色。两个人拉着手站起来，回头一看，雪地上留下了两对翅膀；旁边的雪人也挥挥树枝手。",
    "controls": "跟着光圈点 · 点小伙伴和雪人会动一动 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/snow-angels/verify.mjs"
  },
  {
    "slug": "singing-fruit",
    "code": "X34",
    "subtitle": "洞里的水面上，谁在唱歌",
    "stack": "Three.js · 受 @threejs 转发的红光洞窟启发，改成不吓人的果子，程序自写",
    "summary": "山洞里的水面上，垂着一串睡着的大果子。小小的豆豆在水里喊一声，帮它一颗一颗叫醒大果子，每醒一颗，歌里就多一个声部。点点水面，歌声传到山洞深处，远处的果子也亮了。最后细茎垂下来，把豆豆接回果串上它的位置：一串果子，一个也不少。",
    "controls": "跟着光圈点 · 点果子和豆豆会动一动 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/singing-fruit/verify.mjs"
  },
  {
    "slug": "sky-fish",
    "code": "X35",
    "subtitle": "谁还没有睡着呀",
    "stack": "Three.js · 受 @crtvTeknologist 的浮空城市小场景启发，程序自写",
    "summary": "夜里，一座小城浮在半空。灯一盏一盏关了，天上游来一条会发光的大鱼，它在找还没睡着的小朋友。帮它点亮铁塔，找到还亮着的窗：是小米。小米坐上大鱼，绕着小城飞一大圈，尾巴撒下星星；最后大鱼送她回家睡觉。",
    "controls": "跟着光圈点 · 点大鱼、铁塔、小塔会动一动 · 手指拖动转小城 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/sky-fish/verify.mjs"
  },
  {
    "slug": "blossom-tram",
    "code": "X36",
    "subtitle": "车顶上睡着一只小狐狸",
    "stack": "Three.js · 受 @pradeepXkapoor 的高斯泼溅小场景启发，程序自写",
    "summary": "很久以前，一辆红色小电车开上山停在这里，旁边长出一棵大花树，整座小山浮在半空。摇摇铃铛、摇摇花树，花瓣落在车顶小狐狸的鼻子上，它打个喷嚏醒了。带它去看小溪流下水阶、小鱼跳出水面；天黑了打开车灯，车窗一格一格亮起来，小狐狸在亮窗下睡着了。",
    "controls": "跟着光圈点 · 点小狐狸、铃铛、花树会动一动 · 手指拖动转小山 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/blossom-tram/verify.mjs"
  },
  {
    "slug": "turtle-house",
    "code": "X37",
    "subtitle": "背上有一扇圆圆的木门",
    "stack": "Three.js · 受 @pradeepXkapoor 的高斯泼溅小场景启发，程序自写",
    "summary": "竹林边趴着一只很老很老的乌龟，背上驮着一座红色小房子，房顶长出一棵红叶树。叫醒它，敲敲壳上的圆木门，小老鼠探出头来说早上好；摇落红叶，叶子在池塘里变成小船；天黑了点亮灯笼，跟小老鼠说晚安。",
    "controls": "跟着光圈点 · 点老乌龟会眨眼 · 手指拖动转小岛 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/turtle-house/verify.mjs"
  },
  {
    "slug": "dusk-plane",
    "code": "X38",
    "subtitle": "雨停了，小桃在巷口等爸爸",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 @threejs 转发的雨后小巷启发",
    "summary": "雨刚停的傍晚，穿黄雨衣的小桃在巷口等爸爸下班。点亮路灯，跳进水洼，叫醒墙头的小猫；天上飞过一架飞机，小桃挥手，飞机眨眨灯；巷子尽头亮起一盏小灯，是爸爸骑车回来了。",
    "controls": "跟着光圈点 · 点水洼、小桃、小猫都有反应 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/dusk-plane/verify.mjs"
  },
  {
    "slug": "deer-pond",
    "code": "X39",
    "subtitle": "小鹿每天清早都来这里",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 @pradeepXkapoor 的高斯泼溅小场景启发",
    "summary": "清早的松树林起了雾，高高的大圆盘接了一夜雨，变成小池塘。小鹿来找两条小鱼，一红一橙。踩踩水，叫出小鱼，点亮雾里的太阳，把叶子放进池塘，小鱼合力把叶子小船推到小鹿鼻尖，小鹿低头碰碰它们。",
    "controls": "跟着光圈点 · 点水面会起波纹 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/deer-pond/verify.mjs"
  },
  {
    "slug": "cocoa-window",
    "code": "X40",
    "subtitle": "小熊和一扇亮着的窗",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 @okno_studio 的雪夜窗景启发",
    "summary": "雪落了一整晚，小熊守着一杯热可可，望着对面唯一亮着的小窗。热气爬上玻璃，小熊在雾上画出一颗心；街灯亮了，小兔从对面的窗探出身子招手。小熊敲敲玻璃，小兔也敲了两下，大心里多了一颗小黄心。",
    "controls": "跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/cocoa-window/verify.mjs"
  },
  {
    "slug": "red-dot",
    "code": "X41",
    "subtitle": "它想找个地方住下来",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 @notjazii 的动效短片启发",
    "summary": "米白纸上住着一个小红点，它想找个地方安家。点一点，纸翻开，后面藏着雪山和湖；小红点飞上天变成太阳，纸船顺着红光漂来，花里飞出一只蝴蝶，翅膀上刚好少了一个点。太阳把小红点送过去，小红点找到家啦。",
    "controls": "跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/red-dot/verify.mjs"
  },
  {
    "slug": "fox-face",
    "code": "X42",
    "subtitle": "点一点，叫醒它",
    "stack": "WebGL 网格变形 · 插画由 OpenAI 图像模型按文字生成 · 参照 Mesh Avatar Studio 的做法",
    "summary": "天快黑了，小狐狸坐在树桩上打瞌睡。叫醒它，它的眼睛跟着你的手指转；月亮出来了它抬头看，喂它一颗红浆果，挠挠耳朵，看萤火虫绕着它转圈圈，最后打个大哈欠睡着了。一张插画铺在网格上，眨眼、转头、抖耳朵都是实时变形。",
    "controls": "跟着光圈点 · 手指移动它会跟着看 · 点它的脸会眨眼 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/fox-face/verify.mjs"
  },
  {
    "slug": "walk-home",
    "code": "X43",
    "subtitle": "外婆家到我家，一路走回去",
    "stack": "Canvas 2D · 插画由 OpenAI 图像模型按文字生成 · 受 Getting There 互动绘本启发",
    "summary": "傍晚，小禾和小狗豆包从外婆家走回家。豆包带路穿过竹林，踩着三块踏石过小溪，吹散山坡上的蒲公英，走到村口敲敲门，妈妈张开手臂迎出来。四章四幅整页插画，每章一个动作。",
    "controls": "跟着光圈点 · M 键静音",
    "metrics": "模拟手机竖屏和横屏都走完全程，没有报错；真手机还没试。",
    "testCmd": "node demos/walk-home/verify.mjs"
  },
  {
    "slug": "wind-pixel-forest",
    "code": "D14",
    "subtitle": "Directional Gust Pixel Woodland",
    "stack": "Canvas 2D 整数像素渲染 · 有向阵风物理 · Web Audio",
    "summary": "纯手工像素美术与有向阵风物理场结合的林间空地：阵风自西/东掠过时，远景林冠、桦树、橡树、云杉与前景灌木按风场相位差逐层摇曳，落叶随涡旋漂移。",
    "controls": "点画面左右两侧或拖动起风 · 方向键切换风向 · R 重置风场",
    "metrics": "`verify-d14.mjs` 与 `verify-d14-app.mjs` 全部通过；Live Chrome 桌面/移动流畅渲染；0 控制台报错。",
    "testCmd": "node demos/wind-pixel-forest/verify-d14.mjs && node demos/wind-pixel-forest/verify-d14-app.mjs"
  },
  {
    "slug": "tide-headland",
    "code": "D08 / D13",
    "subtitle": "Quiet-Weather Painterly Triptych",
    "stack": "厚涂三联画混合 · 静谧天气叠加 · Web Audio",
    "summary": "面向海岬的静谧天气观察窗：在薄雾、暮色、细雨三幅厚涂海景间无级过渡，支持 `#still` 静帧模式与横向擦拭对比，配合轻柔海风与雨声。",
    "controls": "左右拖拽或点击切换薄雾 / 暮色 / 细雨 · 支持可逆静帧模式",
    "metrics": "`test-logic.mjs` 全部通过；5 视口 Live Chrome 实测 0 报错。",
    "testCmd": "node demos/tide-headland/test-logic.mjs"
  }
];

export const exhibits = cards.map(card => {
  const path = './demos/' + card.slug + '/';
  return {...card, title:works[card.slug][0], href:path+'index.html',
    readme:path+'README.md', thumb:path+'preview.jpg'};
});
