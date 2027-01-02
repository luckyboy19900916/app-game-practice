// 外部项目按项目计数，同一发布帖可以介绍多个项目。双击首页和 HTTP 展厅共用本表。
const engineCases = (() => {
  const title = '游戏引擎实践';
  const areas = {
    "combat": {
      "name": "角色与战斗",
      "check": "近身、锁定、攻击、受击后恢复操作，记录动作与碰撞是否同步。"
    },
    "physics": {
      "name": "物理与载具",
      "check": "重复同一段驾驶或破坏动作，比较碰撞、惯性与重置结果。"
    },
    "world": {
      "name": "场景与镜头",
      "check": "沿固定路线走过室内外或跨区边界，检查穿模、镜头遮挡和加载停顿。"
    },
    "agents": {
      "name": "AI 与群体行为",
      "check": "让单位绕开障碍并重新集结，观察寻路和交战时的响应。"
    },
    "story": {
      "name": "任务与叙事",
      "check": "完成一次任务、退出再进入，核对剧情触发与进度。"
    },
    "build": {
      "name": "运行与导出",
      "check": "记录引擎版本与依赖，从工程启动原型，再对比目标平台的构建。"
    }
  };
  const projects = [
    {
      "title": "Circuit Ruins · 机甲突围",
      "area": "combat",
      "engine": "虚幻",
      "stack": "UE 5.9",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-21",
      "post": "https://x.com/chongdashu/status/2134896929712848901",
      "video": "X 视频",
      "access": "网页试玩",
      "source": false,
      "links": {
        "网页试玩": "https://circuitruins.com/",
        "早期预告": "https://x.com/chongdashu/status/2134255715170898255"
      },
      "note": "先徒步逃离敌方机甲，再进入自己的驾驶舱反击。帖子是第三章集锦，发帖时网页只开放前两关。官网要求桌面 Chrome 支持 WebGPU。"
    },
    {
      "title": "Evenfall · 第一夜",
      "area": "story",
      "engine": "虚幻",
      "stack": "UE 5.9",
      "model": "Claude Opus 5.6 + GPT-6.3 Astra",
      "date": "2026-12-24",
      "post": "https://x.com/RezAIT00/status/2136076932391333959",
      "video": "X 视频",
      "access": "下载入口",
      "source": true,
      "links": {
        "下载及源码": "https://github.com/RezAIT00/evenfall",
        "玩法录像 MP4": "https://github.com/RezAIT00/evenfall/releases/download/v1.0.0/Evenfall_Gameplay.mp4"
      },
      "note": "单人奇幻动作 RPG，含首领战、四系技能和支线。仓库把玩法录像与 40 秒过场分开列出。Windows 版约 3.2 GB，需要两个压缩包。"
    },
    {
      "title": "Breakwater · 海上中继站",
      "area": "build",
      "engine": "Godot",
      "stack": "Godot 4.5.1",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-12",
      "post": "https://x.com/RezAIT00/status/2131490871396663501",
      "video": "X 预告",
      "access": "网页试玩",
      "source": true,
      "links": {
        "网页试玩": "https://rezait00.github.io/breakwater/",
        "源码及下载": "https://github.com/RezAIT00/breakwater"
      },
      "note": "同一张地图支持恢复通信、限时重启、航母战和无尽生存。网页四种模式齐全，Windows v1.0 只有第一种。预告使用脚本镜头。"
    },
    {
      "title": "海隙 · Tidefall",
      "area": "story",
      "engine": "Godot",
      "stack": "Godot 4.7",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-16",
      "post": "https://x.com/AISuperDomain/status/2133179750399320086",
      "video": "X 介绍",
      "access": "下载入口",
      "source": false,
      "links": {
        "下载页": "https://github.com/win4r/Tidefall",
        "完整视频": "https://youtu.be/RCy5Gw_kjdE"
      },
      "note": "中文配音的单人海洋科幻冒险。自由探索按 5 体验滑翔，按 6 进入轨道驾驶。仓库提供 Windows 和 macOS 发行包，自动生成的源码包只有介绍和图片。"
    },
    {
      "title": "Brrrrt Dogfight · 空战",
      "area": "physics",
      "engine": "Godot",
      "stack": "Godot",
      "model": "Claude Opus 5.6",
      "date": "2026-12-22",
      "post": "https://x.com/ForkedPush/status/2135180160970145794",
      "video": "X 视频 · 1:01",
      "access": "网页试玩",
      "source": false,
      "links": {
        "网页试玩": "https://forkedpush.itch.io/brrrrt-dogfight"
      },
      "note": "用 A-10 模拟飞行。作者在回复中说网页画质较低，操控仍在调整。可以实际试试转弯和追踪目标。"
    },
    {
      "title": "Bite Size Town",
      "area": "physics",
      "engine": "虚幻",
      "stack": "UE 5.9",
      "model": "GPT-Ada",
      "date": "2026-12-21",
      "post": "https://x.com/OpenAI/status/2135014459173445999",
      "video": "官方合辑",
      "access": "下载入口",
      "source": false,
      "links": {
        "官方下载及演示": "https://openai.com/index/next-generation-game-development/"
      },
      "note": "从订书机开始，靠吞咬物件变大。重点观察不同尺寸下物体的破碎和碰撞。 官方研究预览，两个项目共用一条发布帖，均有 Mac 和 Windows 包。"
    },
    {
      "title": "CRITTERZ",
      "area": "story",
      "engine": "虚幻",
      "stack": "Unreal",
      "model": "GPT-Ada",
      "date": "2026-12-21",
      "post": "https://x.com/OpenAI/status/2135014459173445999",
      "video": "官方合辑",
      "access": "下载入口",
      "source": false,
      "links": {
        "官方下载及演示": "https://openai.com/index/next-generation-game-development/"
      },
      "note": "在电影团队提供的资产基础上搭建可探索岛屿，含角色对话和挑战路线。 官方研究预览，两个项目共用一条发布帖，均有 Mac 和 Windows 包。"
    },
    {
      "title": "Slopwater · 深海潜艇",
      "area": "physics",
      "engine": "虚幻",
      "stack": "UE 5.9",
      "model": "Claude Opus 5.6",
      "date": "2026-12-22",
      "post": "https://x.com/theo/status/2135100311656366451",
      "video": "网页预告 · 1:24",
      "access": "下载入口",
      "source": false,
      "links": {
        "虚幻版下载帖": "https://x.com/theo/status/2135107960305336396",
        "网页对照版": "https://games.tslop.org/slopwater-opus/"
      },
      "note": "小潜艇躲避深海巨兽。作者说明原帖预告录自网页版，UE 版通过另一条回复提供 Mac 和 Windows 下载。"
    },
    {
      "title": "水墨剑客",
      "area": "combat",
      "engine": "虚幻",
      "stack": "Unreal",
      "model": "Claude Opus 5.6",
      "date": "2026-12-23",
      "post": "https://x.com/chongdashu/status/2135728259220578581",
      "video": "X 视频",
      "access": "演示资料",
      "source": false,
      "links": {
        "着色器拆解": "https://x.com/chongdashu/status/2135999413910950323"
      },
      "note": "第三人称剑术原型。可以对照技术拆解，看水墨材质在角色移动和挥刀时怎么保留轮廓。"
    },
    {
      "title": "公路驾驶模拟",
      "area": "physics",
      "engine": "Godot",
      "stack": "Godot",
      "model": "Claude Opus 5.6",
      "date": "2026-12-27",
      "post": "https://x.com/bijanbowen/status/2136883177356767270",
      "video": "X 视频",
      "access": "演示资料",
      "source": false,
      "links": {
        "初版视频": "https://x.com/bijanbowen/status/2135491544832417853"
      },
      "note": "用 Blender 参照本地道路和车辆建模。第一版展示驾驶，更新版加入同场对手，可对照车辆相对速度和跟车视角。"
    },
    {
      "title": "Cratershock",
      "area": "build",
      "engine": "Godot",
      "stack": "Godot",
      "model": "Claude Opus 5.6",
      "date": "2026-12-22",
      "post": "https://x.com/GosuCoder/status/2135208910369792393",
      "video": "X 视频",
      "access": "演示资料",
      "source": false,
      "links": {},
      "note": "自写联网与体素地形系统。作者在原帖提供 Buildcade 测试资格信息，未确认目前是否仍开放。"
    },
    {
      "title": "超自然恐怖 RTS",
      "area": "agents",
      "engine": "Godot",
      "stack": "Godot",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-23",
      "post": "https://x.com/WindowCrowGames/status/2135568705140486602",
      "video": "X 视频",
      "access": "演示资料",
      "source": false,
      "links": {},
      "note": "Godot 与 Blender 组合。作者注明仍处于早期交战测试，适合看单位和战斗反馈。"
    },
    {
      "title": "多模型实时玩法原型",
      "area": "story",
      "engine": "Godot",
      "stack": "Godot",
      "model": "Claude Opus 5.6 + Fable 5.2 + Astra 6.3",
      "date": "2026-12-24",
      "post": "https://x.com/p_rabtsevich/status/2135870307613168029",
      "video": "X 视频",
      "access": "演示资料",
      "source": false,
      "links": {},
      "note": "作者自创世界、故事与角色，结合 Tripo 和 Meshy，明确标为实时玩法。回复称暂未公开试玩。"
    },
    {
      "title": "潜行制服动作",
      "area": "combat",
      "engine": "Godot",
      "stack": "Godot",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-18",
      "post": "https://x.com/StankyDewkie/status/2133605066120540482",
      "video": "X 原帖",
      "access": "演示资料",
      "source": false,
      "links": {
        "收录页": "https://www.tripo3d.ai/3d-ai-slop/x-2133605066120540482"
      },
      "note": "单项玩法测试。看两个角色贴近时碰撞检测、身体接触和制服动画的衔接。由 Tripo 收录页核对。"
    },
    {
      "title": "未来城市步行与驾驶",
      "area": "world",
      "engine": "虚幻",
      "stack": "Unreal",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-12",
      "post": "https://x.com/xikhar/status/2131710174582960467",
      "video": "X 视频 · 1:24",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/twelve-hour-unreal-city-early-preview/"
      },
      "note": "fal 和 Blender 辅助制作。城市早期预览，可看步行、上车和夜景。"
    },
    {
      "title": "Bayside Cut · 海岸竞速",
      "area": "physics",
      "engine": "虚幻",
      "stack": "UE 5.9 Beta",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-12",
      "post": "https://x.com/_MaxBlade/status/2131582084250567106",
      "video": "X 视频 · 0:59",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/bayside-cut-unreal-racing-game/"
      },
      "note": "直播制作的赛车项目。关注高速下赛道边缘、视角与行车路线。"
    },
    {
      "title": "荒野越野探索",
      "area": "physics",
      "engine": "待核对",
      "stack": "Godot（待确认）",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-13",
      "post": "https://x.com/DaveShapi/status/2132133602838131064",
      "video": "X 视频 · 1:40",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/offroad-exploration-expeditions-style/"
      },
      "note": "作者说自己推测安装了 Godot。值得看的是他把预铺赛道改为涉水、爬坡和泥坑的提示过程。"
    },
    {
      "title": "旧金山驾驶",
      "area": "world",
      "engine": "Godot",
      "stack": "Godot",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-18",
      "post": "https://x.com/JayyJung/status/2133678836269162986",
      "video": "X 视频 · 0:44",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/playable-san-francisco-godot/"
      },
      "note": "基于现有项目，把公开地形、街道和建筑数据转成城市分块。适合看连续驾驶经过不同地标。"
    },
    {
      "title": "Greywake Tower · 拆楼",
      "area": "physics",
      "engine": "虚幻",
      "stack": "UE 5.9",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-18",
      "post": "https://x.com/AndTomorrowPlay/status/2133694291268731022",
      "video": "X 视频 · 0:29",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/greywake-tower-sledgehammer-demolition/"
      },
      "note": "用大锤破坏由 18,410 个相连部件构成的高楼。作者明确标注引擎实时运行。"
    },
    {
      "title": "地铁站 FPS",
      "area": "combat",
      "engine": "Godot",
      "stack": "Godot",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-12",
      "post": "https://x.com/bijanbowen/status/2131609575136890897",
      "video": "X 视频 · 3:07",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/subway-fps-blender-godot/"
      },
      "note": "以一张参考图为起点，Blender 和 Godot 制作。三分钟素材适合观察镜头移动后场景是否连贯。"
    },
    {
      "title": "Dernier Relais",
      "area": "build",
      "engine": "待核对",
      "stack": "Unreal + Three.js",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-17",
      "post": "https://x.com/AllanLomie/status/2133465725465510296",
      "video": "X 视频 · 3:10",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/dernier-relais-cameroon-fps-demo/"
      },
      "note": "以喀麦隆村落为灵感的 FPS。作者同时列出浏览器界面、Three.js、fal 和 UE，各段渲染归属未细分。"
    },
    {
      "title": "Unaccounted For · 玩具兵",
      "area": "combat",
      "engine": "虚幻",
      "stack": "UE 5.9",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-21",
      "post": "https://x.com/MoisesAJunior/status/2134687614682689597",
      "video": "X 视频 · 0:50",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/unaccounted-for-plastic-soldier-fps/"
      },
      "note": "塑料小兵视角的战术射击。作者说已迭代 50 多小时、完成两关。短片只覆盖部分内容。"
    },
    {
      "title": "记录的地平线 · RPG 原型",
      "area": "story",
      "engine": "虚幻",
      "stack": "UE 5.9",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-13",
      "post": "https://x.com/Arm4x/status/2131809418475966744",
      "video": "X 视频 · 1:15",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/log-horizon-unreal-game/"
      },
      "note": "参考动画和资料搭建主城、周边地区及任务过场，留意探索和剧情之间的切换。"
    },
    {
      "title": "Meridian Valley",
      "area": "world",
      "engine": "虚幻",
      "stack": "UE 5.9",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-18",
      "post": "https://x.com/Alex_Vainshtein/status/2133899430436753844",
      "video": "X 视频 · 1:28",
      "access": "演示资料",
      "source": false,
      "links": {},
      "note": "多人策略项目的场景样片。河谷、城镇、桥梁构成地图，完整多人玩法仍在开发。"
    },
    {
      "title": "大规模战场策略原型",
      "area": "agents",
      "engine": "虚幻",
      "stack": "Unreal",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-13",
      "post": "https://x.com/DannyLimanseta/status/2131792447772709242",
      "video": "X 视频 · 0:55",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/total-war-style-strategy-prototype/"
      },
      "note": "观察编队移动和交战时的信息呈现。作者将它称作几小时内做出的原型。"
    },
    {
      "title": "Total Codex",
      "area": "agents",
      "engine": "虚幻",
      "stack": "Unreal",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-12",
      "post": "https://x.com/xingbugengming/status/2131595275332690014",
      "video": "X 视频 · 0:17",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/total-codex-unreal/"
      },
      "note": "已有项目迭代，作者明确标为虚幻实机。展示战场和角色动作，未展示城池运营。"
    },
    {
      "title": "互动剧场",
      "area": "story",
      "engine": "虚幻",
      "stack": "Unreal",
      "model": "GPT-6.3 Astra",
      "date": "2026-12-16",
      "post": "https://x.com/cemnahit/status/2132923594866901303",
      "video": "X 视频 · 1:15",
      "access": "演示资料",
      "source": false,
      "links": {
        "视频收录页": "https://agentplugins.pro/ai-games/gpt-6-3-astra/facade-inspired-ai-interactive-drama/"
      },
      "note": "结合 ElevenLabs、NVIDIA 和 fal，探索虚拟角色如何实时回应玩家。"
    },
    {
      "title": "Backyard · 庭院漫步",
      "area": "world",
      "engine": "虚幻",
      "stack": "UE 5.8",
      "model": "Claude Opus 5.6",
      "date": "2026-12-26",
      "post": "https://x.com/RezAIT00/status/2136837820169773061",
      "video": "X 视频",
      "access": "下载入口",
      "source": true,
      "links": {
        "源码及下载": "https://github.com/RezAIT00/backyard"
      },
      "note": "穿过住宅、花园和杂货店。适合对照源码看室内外光照、碰撞和步行尺度。作者称约 15 小时。 仓库提示安装包未签名，建议先看源码。"
    }
  ];

  function select(query = '', area = '', engine = '', access = '') {
    const words = query.trim().toLowerCase().split(/\s+/);
    return projects.filter(p => {
      if (area && p.area !== area || engine && p.engine !== engine) return false;
      if (access === '含源码' ? !p.source : access && access !== p.access) return false;
      const text = [title, areas[p.area].name, p.title, p.engine, p.stack, p.model, p.note,
        p.post, p.access, p.source ? '含源码' : '', p.engine === '虚幻' ? 'Unreal UE 虚幻引擎' : ''
      ].join(' ').toLowerCase();
      return words.every(word => text.includes(word));
    });
  }

  function appendDirectory(directory, query = '') {
    const rows = select(query);
    if (!rows.length) return 0;
    const groups = Object.entries(areas).filter(([key]) => rows.some(p => p.area === key));
    const href = key => './engines.html?' + new URLSearchParams({area:key, q:query});
    const section = document.createElement('section');
    section.className = 'track';
    section.dataset.track = 'engines';
    section.setAttribute('aria-label', title);
    section.innerHTML = `
      <h2><a href="${href('')}">${title}<small>${groups.length} 个方向</small><span>${rows.length} 项参考 →</span></a></h2>
      <div class="engine-topics">${groups.map(([key, {name}]) => {
        const group = rows.filter(p => p.area === key);
        const counts = ['虚幻','Godot','待核对'].map(engine => {
          const n = group.filter(p => p.engine === engine).length;
          return n ? engine + ' ' + n : '';
        }).filter(Boolean).join(' · ');
        return `<a class="topic-link file-topic" href="${href(key)}">
          <span class="topic-name"><span>${name}<small>${counts}</small></span></span>
          <span>${group.length} 项</span></a>`;
      }).join('')}</div>`;
    directory.append(section);
    return groups.length;
  }
  return {title, areas, projects, select, appendDirectory};
})();
if (typeof module !== 'undefined') module.exports = engineCases;
