// node scripts/build-x-index.mjs [--check]
// X-INDEX.csv 为逐帖数据源。GitHub 仓库附表单独维护，保留在 X-INDEX.md 末尾。
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { works } from '../catalog.mjs';
import prototypes from '../experiments/cases.js';

process.chdir(fileURLToPath(new URL('../docs/', import.meta.url)));
const read = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const check = process.argv.includes('--check');
const save = (file, lines) => {
  const text = lines.join('\n').trimEnd() + '\n';
  if (check) assert(read(file) === text, file + ' 需要重新生成');
  else writeFileSync(file, text);
};

// 每行一条，全部字段用双引号包围，内部双引号写两次。
function fields(line) {
  const matches = [...line.matchAll(/"((?:[^"]|"")*)"(?=,|$)/g)];
  assert.equal(matches.map(m => m[0]).join(','), line, 'CSV 格式异常');
  return matches.map(m => m[1].replaceAll('""', '"'));
}
const [keys, ...raw] = read('X-INDEX.csv').replace(/^\uFEFF/, '').trimEnd().split('\n').map(fields);
const rows = raw.map(values => {
  assert.equal(values.length, keys.length);
  const row = Object.fromEntries(keys.map((key, i) => [key, values[i]]));
  const post = row['X 原帖'].match(/^https:\/\/x\.com\/(\w+)\/status\/(\d+)$/);
  assert(post, row['X 原帖']);
  return { ...row, user: post[1], id: post[2] };
});
const groups = Map.groupBy(rows, r => r.分类编码[0]);
const topics = Map.groupBy(rows, r => r.分类编码);
const graded = rows.filter(r => r.复刻等级 !== '未评级');
const picks = rows.filter(r => r.优先序).sort((a,b) => a.优先序 - b.优先序);
const levels = ['L0','L1','L2','L3','L4','L5','L6'];
const byLevel = (list, level) => list.filter(r => r.复刻等级 === level).length;
const assessed = list => list.filter(r => r.复刻等级 !== '未评级').length;
const countPicks = list => list.filter(r => r.优先序).length;
const ids = new Set(rows.map(r => r.id));
const github = read('X-INDEX.md').split('\n## GitHub 仓库\n')[1];
assert(github);
for (const [,id] of github.matchAll(/#x-(\d+)/g)) assert(ids.has(id), id);
assert.equal(ids.size, rows.length, '重复帖子 ID');
assert.equal(new Set(graded.map(r => r.评级依据)).size, graded.length);
assert.equal(new Set(graded.map(r => r.下一步验收)).size, graded.length);
assert.equal(new Set(picks.map(r => r.一级分类)).size, 6);
assert.equal(assessed(picks), 20);
assert.deepEqual([rows.length, groups.size, topics.size, graded.length, picks.length], [575,6,46,105,30]);
assert.deepEqual([...groups].map(([,list]) => new Set(list.map(r => r.二级分类)).size), [8,8,7,10,7,6]);
for (const list of groups.values()) assert.equal(new Set(list.map(r => r.一级分类)).size, 1);
for (const list of topics.values()) assert.equal(new Set(list.map(r => r.二级分类)).size, 1);
const anchors = read('../experiments/README.md');
for (const r of rows) {
  assert.equal(graded.includes(r), ['原型关联','Demo关联','Demo+原型'].includes(r.本仓实施), r.id);
  if (!graded.includes(r)) continue;
  assert(levels.includes(r.复刻等级) && r.评级依据 && r.下一步验收 && r.实践证据, r.id);
  for (const [,path,fragment] of r.实践证据.matchAll(/\]\(([^)#]+)(?:#([^)]+))?\)/g)) {
    const doc = path === '../experiments/README.md' ? anchors : read(path);
    if (!fragment) continue;
    if (doc === anchors) {
      assert(doc.includes('id="' + fragment + '"'), fragment);
      assert(prototypes[fragment].post.endsWith('/' + r.id), r.id);
    } else if (/^L\d+$/.test(fragment)) assert(doc.split('\n').length >= +fragment.slice(1));
    else assert(doc.toLowerCase().includes('### ' + fragment.replaceAll('-', ' ')), fragment);
  }
}
picks.forEach((r,i) => {
  assert.equal(+r.优先序, i+1);
  assert.equal(r.链接核验, '已核对');
  assert(!r.资料标记.includes('仅归档') && r.优先任务 && r.入选理由 && r.验收动作);
  const votes = r['复用/增益/对照/可行'].split('/').map(Number);
  assert(votes.length === 4 && votes.every(v => Number.isInteger(v) && v >= 1 && v <= 5));
  assert.equal(votes.reduce((a,b) => a+b), +r.优先分);
  if (i) assert(+picks[i-1].优先分 >= +r.优先分);
});

const rank = r => r.优先序 ? '[#' + r.优先序 + '](X-PRIORITY.md#p-' + r.id + ')' : '—';
// M 衡量具体版本。每条链接都回到同一份作品登记表。
const register = JSON.parse(read('works.json'));
const supplemental = new Map([['2131553197080576035', 'https://x.com/TokenGremlin/status/2131553197080576035']]);
const entries = new Map(register.map(w => [w.id, w]));
assert.equal(entries.size, register.length, '作品 ID 重复');
const perPost = Map.groupBy(register.flatMap(w => w.refs.map(id => ({id,w}))), item => item.id);
for (const [prefix, data] of [['demo-',works],['proto-',prototypes]]) {
  assert.deepEqual(register.filter(w => w.id.startsWith(prefix)).map(w => w.id).sort(),
    Object.keys(data).map(k => prefix+k).sort(), '作品登记有遗漏或多余项');
}
for (const w of register) {
  assert(Number.isInteger(w.m) && w.m >= 0 && w.m <= 6 && w.evidence && w.gap && w.action, w.id);
  assert(existsSync('../'+w.entry.split('#')[0]), w.entry);
  assert.equal(new Set(w.refs).size, w.refs.length);
  for (const ref of w.refs) assert(ids.has(ref) || supplemental.has(ref), w.id);
  if (w.id.startsWith('proto-')) assert(prototypes[w.id.slice(6)].post.endsWith('/'+w.refs[0]));
}
const workLinks = id => (perPost.get(id) || []).filter(({w}) => main.includes(w)).map(({w}) =>
  '['+w.name+' M'+w.m+'](WORKS.md#'+w.id+')<br>').join('');
const bands = ['构想，只有需求或设计','技术验证，能定位代码或实验','可交互原型，局部操作有证据，关键环节待补','完整体验，约定的单个任务或一局可走完，有结果或恢复记录','稳定作品，固定交付、有回归和两人对照支持该范围内的改进','精品，另有独立画面、声音、操作和性能验收','产品级，另有发布、升级恢复、兼容性及持续维护记录'];
const groupsM = Map.groupBy(register,w => w.group);
const main = register.filter(w => !['其他版本','研究与共享'].includes(w.group));
const summary = (label,list) => '| '+label+' | '+list.length+' | '+bands.map((_,i) => list.filter(w => w.m===i).length).join(' | ')+' |';
const ledger = ['# 作品盘点 · M0–M6','',
  '[B 组复审](M5-BATCH-5.md) · [A 组验收](M5-BATCH-4.md) · [写生簿试点](M6-PILOT.md) · [第二批 67 选 10](M3-ROUND-2.md) · [15 件 M5 横评与 M6 候选](M5-QUALITY.md) · [第三批三件验收](M5-BATCH-3.md) · [第二批四件验收](M5-BATCH-2.md) · [首批三件验收](M5-BATCH-1.md) · [上轮五件验收](M5-REVIEW.md) · [首轮 77 选 10](M3-NEXT.md) · [交付入口](../releases/) · [原生工程](../native-engine-checkpoints/) · [TOP 30](X-PRIORITY.md) · [数据源](works.json) · [治理记录](MAINTENANCE.md)','',
  '按可独立检查的实现计数。同题的 Web、原生和独立改版可以各占一行。**'+main.length+' 个主要实现**不等于同样多的原创题材。研究、共享组件和同一路线的其他版本另列，[44 份历史页面](TRIO.md)与猫咪早期试验不重复累计。','',
  '从[秋天、狐狸、大个子与样式台](M5-BATCH-5.md)、[小账、日程和会议室](M5-BATCH-4.md)、[第三批三件](M5-BATCH-3.md)、[第二批四件](M5-BATCH-2.md)、[首批三件](M5-BATCH-1.md)或[上轮五件与两项候选](#release-pond)开始。M 只描述本版本在约定任务内做到哪一步。[L](X-REVIEW.md)衡量原帖目标的复现程度。原型即使通关，改过规则仍须单独核对。作品是否在展厅上架也独立于评级。','',
  '| 口径 | 条目 | M0 | M1 | M2 | M3 | M4 | M5 | M6 |','|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...[...groupsM].map(([g,a]) => summary('['+g+'](#'+a[0].id+')',a)),summary('**主要实现合计（不含研究与其他版本）**',main),'',
  ...bands.map((b,i) => '- **M'+i+'** '+b+'。'),'',
  '## 如何读证据','',
  '- 本次按代码、既有操作记录与交付物评定。Demo 的模拟输入、原型的片段实测和原生版历史验收不能互换。具体问题与下次验收按版本列出。下架或源码版按历史可证明的范围评分。',
  '- 十六项升级前的 M3 和五项旧 M4 已移入其他版本。历史双评分只对应当时的固定子作、免费组件或本机旧版。新版本逐件独立复审，不继承旧分。',
  '- 本轮复跑项目检查，走进秋天、小狐狸和样式台三件 R2 另做画面、声音、操作及性能复审。大个子 V5 通过技术复审，待初见体验。未重新逐作通关或做真人盲评。缺直接帖号的实现保留来源空缺。向阳风谷的补充帖待核，不计入原 575 条。',''];
const byId = new Map(rows.map(r => [r.id,r]));
for (const [group,list] of groupsM) {
  ledger.push('## '+group,'','| 实现与证据入口 | 成熟度 | 已核实范围 | 缺口 | 下次验收 | 参考与优先序 |','|---|---|---|---|---|---|');
  for (const w of list) {
    const refs = w.refs.map(id => {
      const r = byId.get(id);
      if (!r) return '[补充帖 · 待核]('+supplemental.get(id)+')';
      return '['+r.分类编码+' · '+r.参考要点.replaceAll('|','／')+'](X-INDEX.md#x-'+id+')'+(r.优先序?' '+rank(r):'');
    });
    const row = ['<a id="'+w.id+'"></a>['+w.name+'](../'+w.entry+')<br>'+w.version,'**M'+w.m+'**',w.evidence,w.gap,w.action,refs.join('<br>')||'—'];
    ledger.push('| '+row.map(t => t.replaceAll('|','／')).join(' | ')+' |');
  }
  ledger.push('');
}
save('WORKS.md',ledger);

const external = r => r.站外入口 ? ' · [' + (r.站外操作.startsWith('操作') ? '站外已试' : '入口待验') + '](' + r.站外入口 + ')' : '';
const title = r => r.参考要点.replaceAll('|', '／');
const post = r => '[' + title(r) + ' · @' + r.user + '](' + r['X 原帖'] + ')';
const level = r => graded.includes(r) ? '[' + r.复刻等级 + '](X-REVIEW.md#r-' + r.id + ')' : '—';

const reviewNav = '[105 条评级](X-REVIEW.md)';
const pickNav = '[优先复刻 30 条](X-PRIORITY.md)';
const indexNav = '[全部 575 条](X-INDEX.md)';
const sheet = '[完整 CSV](X-INDEX.csv)';
const anchor = id => '<a id="' + id + '"></a>';
const headings = {
  A:'按用户完成的任务归类，包含界面、产品流程、系统能力与陪伴。',
  B:'以玩家要做的决策、反馈和胜负条件为主，含绘本、声音与叙事。',
  C:'关注输入如何改变运动，包含操作中断、角色动作与镜头。',
  D:'关注画面如何形成，从造型、布景到材质、照明、像素和天气。',
  E:'关注创作步骤、工具协作和产出比较。只在标题里提及模型的作品仍按表现分类。',
  F:'关注引擎实现、实时图形、世界构建与状态同步。玩法明确的演示仍归入游戏。'
};
const index = [
  '# X 案例索引 · 6 大类与 46 个方向', '',
  [pickNav,reviewNav,sheet,'[作品与版本](WORKS.md)','[34 个 GitHub 仓库](#github-仓库)'].join(' · '), '',
  '按帖子 ID 去重，共 575 条。每帖只设一个主要学习目标，复用同一作品的帖子仍分开评估。点击等级可查证据，点击排名可看验收动作。“—”表示未列入本轮 105 条评估。', '',
  '| 一级分类 | 方向 | 原帖 | 已评 | L3 | L4 | 优先 |',
  '|---|---:|---:|---:|---:|---:|---:|'
];
for (const [k,list] of groups) {
  index.push(`| [${k} · ${list[0].一级分类}](#class-${k.toLowerCase()}) | ${new Set(list.map(r => r.分类编码)).size} | ${list.length} | ${assessed(list)} | ${byLevel(list,'L3')} | ${byLevel(list,'L4')} | ${countPicks(list)} |`);
}
index.push(`| **合计** | 46 | 575 | 105 | ${byLevel(rows,'L3')} | ${byLevel(rows,'L4')} | 30 |`, '',
  '原有 362 条主案例、3 条关联帖、27 条引擎项目主帖、4 条引擎补充帖及 179 条跨仓新增均已归类。60 条被多个仓库引用。28 个引擎项目中有两个共用一帖。', '',
  '2027-01-02 的链接检查中，564 条由 X 公开嵌入接口返回同一 ID，11 条待核。链接可用不代表授权。仅归档项不进入复刻队列，资料不足的条目标记为暂分类。', '',
  'CSV 保留原开发方向、同一资料行出现的 GitHub 仓库、已知站外入口与引用次数。[展厅与视频](X-BY-USE.md)沿用原有 20 个检索方向和 344 条参考，便于复查已有实验。', '',
  '## 二级分类速查', '');
for (const [k,list] of groups) {
  const sections = [...topics].filter(([code]) => code.startsWith(k));
  index.push(`**${list[0].一级分类}**　` + sections.map(([code,a]) =>
    `[${a[0].二级分类}（${a.length}）](#topic-${code.toLowerCase()})`).join(' · '), '');
}
for (const [k,list] of groups) {
  index.push(anchor('class-'+k.toLowerCase()), '', '## '+k+' · '+list[0].一级分类, '', headings[k], '');
  for (const [code,a] of topics) {
    if (!code.startsWith(k)) continue;
    index.push(anchor('topic-'+code.toLowerCase()), '', '### '+code+' · '+a[0].二级分类, '',
      `${a.length} 条 · 已评 ${assessed(a)} 条 · 优先 ${countPicks(a)} 条 · [返回分类](#二级分类速查)`, '',
      '| 参考要点与原帖 | 资料类型 | 引用仓库数 | 核验 | 等级 | 优先 |','|---|---|---:|---|---|---:|');
    for (const r of a) {
      const mark = r.资料标记.includes('暂分类') ? ' · 暂分类' : '';
      index.push(`| ${anchor('x-'+r.id)}${post(r)} | ${r.资料类型}${mark} | ${r.引用仓库数} | ${r.链接核验} | ${level(r)} | ${rank(r)} |`);
    }
    index.push('');
  }
}
index.push('## GitHub 仓库',github);
save('X-INDEX.md',index);

const review = [
  '# 105 条实现关联逐项复评', '',
  [indexNav,pickNav,sheet,'[原型对照记录](../experiments/README.md)','[站外操作记录](X-AI-CASES.md)'].join(' · '), '',
  '本表冻结原 105 条 L 评估的范围。新增交付、引擎和衍生版本查[作品成熟度](WORKS.md)。下列“未找到”指旧批次。', '',
  '评估单位是原帖中的目标。64 条只关联 Demo，40 条只关联原型，1 条两者都有。其余 470 条未纳入评级，其中 257 条未找到本仓关联，213 条尚未评估实施情况。', '',
  '按现有证据能支持的最高等级判断。视觉参考考察具体画法，工具看制作步骤，交互看操作能否走完。视频可以验证动作目标，无法单独证明线上服务或真机表现。复用上游实现会注明范围。', '',
  '| 等级 | 条数 | 证据要求 |','|---|---:|---|'
];
const rubric = [
  '已收录。仅有来源和基础说明。',
  '已研究。已提炼目标或技法，现有作品仅有灵感或方法关联。',
  '已核对原始资料。能定位原片、样稿或源码中的具体行为，仍不能证明本仓实现了目标技术。',
  '局部复现。可指出对应的代码、操作或效果，核心环节仍有缺口。',
  '核心体验复现。可从输入走到目标结果，并验证恢复、重试、分支或输出。范围限本行所述任务。',
  '高质量复现。同版本、正常尺寸、相同输入与设备条件下有完整对照，并独立验收画面、手感和性能。',
  '超越基准。满足 L5 后，在预先指定指标上有独立可复核的改进，并能复用。'
];
levels.forEach((l,i) => review.push('| '+l+' | '+byLevel(rows,l)+' | '+rubric[i]+' |'));
review.push('', '## 复核范围', '',
  '依据 [266aa04](https://github.com/luckyboy19900916/app-game-practice/tree/266aa04) 的作品说明、源码、历史复评、原片索引与站外实测记录。仅 15 条也有站外操作记录。未逐条重玩线上原作，未做新一轮同设备盲评。片段分数和自动化测试通过率不直接换算等级。', '',
  '- `node --test experiments/test.mjs` 通过 292 项。`node demos/folio-observatory/test-logic.mjs` 通过 9 项。这些检查关注控制逻辑。',
  '- `node --experimental-vm-modules --test demos/coastal-cairn-splat/tests/*.test.mjs` 现通过 12/12 项。[模式回退测试](../demos/coastal-cairn-splat/tests/splat-core.test.mjs)覆盖缺省像素、显式选择和非法值平滑回退。', '',
  '| 分类 | 关联 | L0 | L1 | L2 | L3 | L4 | L5 | L6 |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const [k,a] of groups) {
  review.push('| ['+a[0].一级分类+'](#review-'+k.toLowerCase()+') | '+assessed(a)+' | '+levels.map(l=>byLevel(a,l)).join(' | ')+' |');
}
for (const [k,a] of groups) {
  review.push('',anchor('review-'+k.toLowerCase()),'','## '+a[0].一级分类,'');
  for (const [code,list] of topics) {
    const items = list.filter(r=>graded.includes(r));
    if (!code.startsWith(k) || !items.length) continue;
    review.push('### '+code+' · '+list[0].二级分类, '',
      '| 原帖与实践证据 | 等级 | 已做到与尚缺 | 下一步验收 |','|---|---|---|---|');
    for (const r of items) {
      const flag = r.链接核验 === '已核对' ? '' : ' · '+r.链接核验;
      const extra = external(r);
      review.push('| '+anchor('r-'+r.id)+post(r)+flag+'<br>'+r.实践证据+extra+' | **'+r.复刻等级+'** | '+r.评级依据+' | '+r.下一步验收+' |');
    }
    review.push('');
  }
}
save('X-REVIEW.md',review);

const priority = [
  '# 优先复刻清单 · 30 个可验收任务','',
  [indexNav,reviewNav,sheet].join(' · '),'',
  '从[作品成熟度与版本](WORKS.md)反查缺口。先解决野餐清单误触和查阅误计，再用 Picorn 建立可重复的导出对照。新入选查阅、竖屏导览、猫咪排座和码头规则。阁楼阅读、宠物远足、滑板接轨与模型铁路回到索引，已有可用路径，本轮先补阻断操作或影响判断的缺口。','',
  '从 575 条中排除链接待核、仅归档、缺乏具体目标的线索，合并相近练习。优先考虑画面、角色、交接手感、可复用控件及能补齐对照的任务。选取 20 条已有实践和 10 条未评级参考，覆盖六大类。','',
  '## 如何读分数','',
  '分项依次为复用范围、预期增益、对照条件、实施可行性。各 1–5 分，等权相加。同分优先已复现的错误，其次考虑跨项目验证价值。完成过的目标只列残余任务。入口状态来自已有记录，站外已试仅限记录过的动作。分数是对入选任务的优先级判断，不代表复刻质量，未入选的线索不打分。','',
  '| 分项 | 1 分 | 3 分 | 5 分 |','|---|---|---|---|',
  '| 复用 | 仅限单一作品 | 同类可复用 | 可跨项目或产品复用 |',
  '| 增益 | 外观微调 | 补一个功能 | 补关键能力或明确缺陷 |',
  '| 对照 | 仅有转述 | 有可定位的参考或方法 | 可重做指定原站动作或多条件对照 |',
  '| 可行 | 关键依赖不明 | 需接入工具、补素材或重建场景 | 已有可运行、可回归的路径 |','',
  '先确认版本、访问条件及素材许可，使用原创或已授权资产。对照时保留同尺寸输入、输出与失败样本。缺原站时只评可见片段。列入队列不代表已完成验收。',''
];
const phases = ['修复操作问题与建立对照','补足关键体验','扩充制作工具与跨项目能力'];
for (let i=0;i<3;i++) {
  priority.push('## 第 '+(i+1)+' 批 · '+phases[i],'',
    '| 顺位 | 任务与原帖 | 分项与总分 | 入选理由 | 首轮验收动作 |','|---:|---|---|---|---|');
  for (const r of picks.slice(i*10,i*10+10)) {
    const current = graded.includes(r) ? level(r) : '未评级';
    const link = (workLinks(r.id) || '待建独立样例<br>') + '[索引](X-INDEX.md#x-'+r.id+')' + external(r);
    priority.push('| '+anchor('p-'+r.id)+r.优先序+' | **'+r.优先任务+'**<br>'+post(r)+'<br>'+r.分类编码+' · '+current+' · '+link+
      ' | '+r['复用/增益/对照/可行']+'<br>**'+r.优先分+' / 20** | '+r.入选理由+' | '+r.验收动作+' |');
  }
  priority.push('');
}
save('X-PRIORITY.md',priority);
console.log('案例、方向、评估、优先任务', rows.length, topics.size, graded.length, picks.length);
