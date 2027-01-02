// node scripts/build-x-index.mjs [--check]
// X-INDEX.csv 为逐帖数据源。GitHub 仓库附表单独维护，保留在 X-INDEX.md 末尾。
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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

const external = r => r.站外入口 ? ' · [' + (r.站外操作.startsWith('操作') ? '站外已试' : '入口待验') + '](' + r.站外入口 + ')' : '';
const title = r => r.参考要点.replaceAll('|', '／');
const post = r => '[' + title(r) + ' · @' + r.user + '](' + r['X 原帖'] + ')';
const level = r => graded.includes(r) ? '[' + r.复刻等级 + '](X-REVIEW.md#r-' + r.id + ')' : '—';
const rank = r => r.优先序 ? '[#' + r.优先序 + '](X-PRIORITY.md#p-' + r.id + ')' : '—';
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
  [pickNav,reviewNav,sheet,'[34 个 GitHub 仓库](#github-仓库)'].join(' · '), '',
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
  '- `node --experimental-vm-modules --test demos/coastal-cairn-splat/tests/*.test.mjs` 通过 11/12 项。[非法参数回退测试](../demos/coastal-cairn-splat/tests/splat-core.test.mjs#L147) 期望 smooth，实际为 pixel。涉及点云匣的记录保留差异，未改测试。', '',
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
  '优先做前三项。Picorn 检查可导出的结果，TreeGen 检查场景可否重建，Gatecrash 检查失败与重开的状态。三项都有原站操作和本仓实践记录，能先校准两端如何比较。','',
  '从 575 条中排除链接待核、仅归档、缺乏具体目标的线索，合并相近练习。优先考虑画面、角色、交接手感、可复用控件及能补齐对照的任务。选取 20 条已有实践和 10 条未评级参考，覆盖六大类。','',
  '## 如何读分数','',
  '分项依次为复用范围、预期增益、对照条件、实施可行性。各 1–5 分，等权相加。同分先做能为后续任务提供验证方法的案例。入口状态来自已有记录，站外已试仅限记录过的动作。分数是对入选任务的优先级判断，不代表复刻质量，未入选的线索不打分。','',
  '| 分项 | 1 分 | 3 分 | 5 分 |','|---|---|---|---|',
  '| 复用 | 仅限单一作品 | 同类可复用 | 可跨项目或产品复用 |',
  '| 增益 | 外观微调 | 补一个功能 | 补关键能力或明确缺陷 |',
  '| 对照 | 仅有转述 | 有可定位的参考或方法 | 可重做指定原站动作或多条件对照 |',
  '| 可行 | 关键依赖不明 | 需接入工具、补素材或重建场景 | 已有可运行、可回归的路径 |','',
  '先确认版本、访问条件及素材许可，使用原创或已授权资产。对照时保留同尺寸输入、输出与失败样本。缺原站时只评可见片段。列入队列不代表已完成验收。',''
];
const phases = ['先建立对照样例','补足关键体验','扩充制作工具与跨项目能力'];
for (let i=0;i<3;i++) {
  priority.push('## 第 '+(i+1)+' 批 · '+phases[i],'',
    '| 顺位 | 任务与原帖 | 分项与总分 | 入选理由 | 首轮验收动作 |','|---:|---|---|---|---|');
  for (const r of picks.slice(i*10,i*10+10)) {
    const current = graded.includes(r) ? level(r) : '未评级';
    const link = '[索引](X-INDEX.md#x-'+r.id+')' + external(r);
    priority.push('| '+anchor('p-'+r.id)+r.优先序+' | **'+r.优先任务+'**<br>'+post(r)+'<br>'+r.分类编码+' · '+current+' · '+link+
      ' | '+r['复用/增益/对照/可行']+'<br>**'+r.优先分+' / 20** | '+r.入选理由+' | '+r.验收动作+' |');
  }
  priority.push('');
}
save('X-PRIORITY.md',priority);
console.log('案例、方向、评估、优先任务', rows.length, topics.size, graded.length, picks.length);
