// Inlined by build-catalog.mjs. The index must work from disk without a server.
const {tracks, topics, skills, posts, clips, workRows, experiments, collections, alternatives} =
  JSON.parse(document.getElementById('catalog').textContent);
const $ = selector => document.querySelector(selector);
const fields = Object.fromEntries([...document.querySelectorAll('#filters input,#filters select')].map(e => [e.id, e]));
const {track, topic, skill, priority, state, q} = fields;
const tabs = [...document.querySelectorAll('[data-mode]')];
const setup = $('#setup');
const content = $('#content');

function element(tag, style, ...children) {
  const node = document.createElement(tag);
  if (style) node.className = style;
  node.append(...children);
  return node;
}
function link(text, href, style) {
  const a = element('a', style, text);
  a.href = href;
  if (href.startsWith('交互试验.html') || href.split('#')[0].endsWith('-同屏复核.html')) {
    const target = new URL(a.href);
    target.searchParams.set('back', (port ? '?port=' + port : '') + location.hash);
    a.href = target;
  }
  if (!href.startsWith('#')) {
    a.target = '_blank';
    a.rel = 'noopener';
  }
  return a;
}
const actions = nodes => nodes.length ? element('div', 'actions', ...nodes) : '—';
const unique = items => [...new Set(items)];
const label = key => tracks[topics[key][0]] + ' / ' + topics[key][1];
const source = id => 'https://x.com/' + posts[id][0] + '/status/' + id;
const works = new Map(workRows.map(w => [w.slug, w]));
const byId = new Map();
for (const clip of clips) for (const id of clip.sources) {
  if (!byId.has(id)) byId.set(id, []);
  byId.get(id).push(clip);
}
const postFiles = id => byId.get(id) || [];
const postInfo = id => {
  const [account, title, , , linked, site, trial] = posts[id];
  const r = experiments[id];
  return [source(id), '@' + account, title, site, trial, ...linked.map(s => [s, works.get(s).title]),
    r && [r.title, r.key, r.previousScore && '八项精修', r.use, r.how, r.method, r.marks, r.result, r.gap, r.checkResult, r.next, r.skills]];
};

// Keep text, tags and state on the same record. A review only counts for its tested areas.
function item(data, keys, tags, states, terms) {
  return {data, keys, tags, states, text:[...tags, ...terms].join(' ').normalize('NFKC').toLowerCase()};
}
const directions = Object.keys(topics);
const library = {
  trials: directions.flatMap(key => Object.entries(experiments)
    .filter(([id]) => posts[id][2] === key)
    .map(([id, r]) => item({id, ...r}, [key], posts[id][3], [r.review ? 'review' : 'noReview', r.previousScore && 'refined'],
      [...postInfo(id), r.footage, ...postFiles(id).map(v => v.file)]))),
  demos: workRows.map(w => item(w, w.keys, w.tags, [w.state],
    [w.slug, w.title, w.state, w.exhibit, ...w.sources.flatMap(postInfo),
      ...w.sources.flatMap(postFiles).map(v => v.file), w.review.source, w.review.method, w.review.use,
      w.review.action, w.review.result, w.review.next, ...w.review.skills])),
  posts: Object.entries(posts).map(([id, [, , key, tags, , site, trial]]) =>
    item(id, [key], tags, [postFiles(id).length ? 'video' : 'link', site && 'online',
      trial ? 'trial' : site && 'untested', topics[key][6] === id && 'verified', experiments[id] && 'prototype'],
    [...postInfo(id), ...postFiles(id).map(v => v.file)])),
  clips: clips.map(c => item(c, [posts[c.sources[0]][2]], unique(c.sources.flatMap(id => posts[id][3])),
    [c.sources.some(id => experiments[id]) && 'prototype'], [c.file, ...c.sources.flatMap(postInfo)]))
};

const choices = {
  directory:{paired:'新增对照', multiple:'多项原型', pending:'站外待补', verified:'站外已验证', noDemo:'无上架作品'},
  trials:{refined:'八项精修', review:'有同屏复核', noReview:'缺同屏复核'},
  demos:{展厅:'展厅', 已下架:'已下架', 仅源码:'仅源码', reviewed:'本仓已复评', sample:'实践样板'},
  posts:{prototype:'有本仓试验', online:'有站外入口', trial:'站外有操作实测', verified:'站外整项已验证',
    untested:'入口待验证', video:'有本机视频', link:'无本机视频'},
  clips:{prototype:'有本仓试验'}
};
const hints = {
  directory:'点方向进入对应案例，点数字展开明细。上架作品可跨方向，复评只统计实际验证过该项能力的作品。站外验证单独统计。',
  trials:'同屏复核对齐原片与实操录屏。选一个时间点就能接手操作，分数只代表原片对照的实测范围。',
  demos:'从本机展厅启动上架作品。下架和仅源码的作品保留实现说明和复评。跨方向的关联只在实测范围内计入复评。',
  posts:'站外达标需同一案例完整验证该项目标。本站实操、原型分数和获得视频均不改变站外状态。',
  clips:'每段原片按文件校验值去重。一条帖子可有多个片段，同一片段也可能被多条帖子引用。'
};
const names = {directory:'个方向', trials:'项原型', demos:'件作品', posts:'条 X 参考', clips:'段原片'};
let mode;
const requested = Number(new URLSearchParams(location.search).get('port'));
const port = Number.isInteger(requested) && requested > 0 && requested <= 65535 ? requested : null;
for (const [key, name] of Object.entries(tracks)) track.add(new Option(name, key));
for (const tag of skills) skill.add(new Option(tag, tag));

function route(view, overrides={}) {
  const values = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.value]));
  if (view !== mode) values.state = '';
  Object.assign(values, overrides);
  const params = new URLSearchParams(Object.entries(values).filter(([, value]) => value));
  return '#' + view + (params.size ? '?' + params : '');
}
function restore() {
  const previous = mode;
  const previousTopic = topic.value;
  const [page, search] = location.hash.slice(1).split('?');
  const params = new URLSearchParams(search);
  mode = Object.hasOwn(choices, page) ? page : 'directory';
  // Keep old bookmarks on the same ten directions after they gained a second prototype.
  if (mode === 'directory' && params.get('state') === 'single') params.set('state', 'paired');
  const [group, area] = page.split('/');
  if (topics[area]?.[0] === group) {
    mode = 'trials';
    params.set('track', group);
    params.set('topic', area);
  }
  track.value = params.get('track') || '';
  if (track.selectedIndex < 0) track.selectedIndex = 0;
  topic.replaceChildren(new Option('全部方向', ''));
  for (const [key, [parent, name]] of Object.entries(topics))
    if (!track.value || track.value === parent) topic.add(new Option(name, key));
  state.replaceChildren(new Option('全部状态', ''));
  for (const [value, name] of Object.entries(choices[mode])) state.add(new Option(name, value));
  for (const field of [topic, skill, priority, state]) {
    field.value = params.get(field.id) || '';
    if (field.selectedIndex < 0) field.selectedIndex = 0;
  }
  q.value = params.get('q') || '';
  $('#server').textContent = port ? '展厅 · ' + port : '展厅端口';
  $('#setup input').value = port || '';
  if (previous !== mode) $('#more').setAttribute('aria-expanded', 'false');
  if (previousTopic !== topic.value) $('#scope').open = false;
  render();
  if (previous === 'directory' && mode !== 'directory') {
    // Drop the old table row's scroll position when switching to its results.
    $('output').focus({preventScroll:true});
    window.scrollTo(0, 0);
  } else if (previous && mode === 'directory' && previous !== mode && previousTopic) {
    const row = content.querySelector('[data-topic="' + previousTopic + '"]');
    row?.focus({preventScroll:true});
    row?.scrollIntoView({block:'nearest'});
  }
}

function table(style, title, labels, rows) {
  const head = element('tr');
  for (const name of labels) {
    const th = element('th', '', name);
    th.scope = 'col';
    head.append(th);
  }
  const body = element('tbody');
  for (const cells of rows) {
    const row = element('tr');
    cells.forEach((value, i) => {
      const cell = element('td', '', value);
      cell.dataset.label = labels[i];
      row.append(cell);
    });
    body.append(row);
  }
  const node = element('table', style, element('thead', '', head), body);
  node.setAttribute('aria-label', title);
  return node;
}
function showDirectory(groups) {
  const headings = ['开发方向', '站外', '原型', '上架', '复评', 'X', '原片'];
  content.className = 'cols';
  for (const [parent, name] of Object.entries(tracks)) {
    const rows = [];
    for (const {key, counts, first, demoCount} of groups) {
      const [group, area, , rank, , , proof] = topics[key];
      if (group !== parent) continue;
      const go = (view, filter='') => route(view, {track:parent, topic:key, state:filter});
      const heading = link(area, go(first));
      heading.dataset.topic = key;
      if (!counts.some(Boolean)) heading.append(element('small', '', '仅关联 ' + demoCount + ' 件 · 本方向未复评'));
      const status = element('span', 'badge' + (proof ? ' ok' : ''), rank + (proof ? ' 已验' : ' 待补'));
      const links = [['trials'], ['demos','展厅'], ['demos','reviewed'], ['posts'], ['clips']];
      rows.push([heading, status, ...counts.map((count, i) => {
        const node = count ? link(String(count), go(...links[i])) : element('span', 'empty', '0');
        node.dataset.label = headings[i + 2];
        node.setAttribute('aria-label', area + ' · ' + node.dataset.label + ' ' + count);
        return node;
      })]);
    }
    if (!rows.length) continue;
    const title = element('div', 'row', element('h2', '', name), element('small', '', rows.length + ' 个方向'));
    const section = element('section', 'panel ' + parent, title, table('overview', name, headings, rows));
    section.tabIndex = -1;
    content.append(section);
  }
  if (content.children.length === 2) {
    for (const section of content.children) {
      const other = section.nextElementSibling || section.previousElementSibling;
      const jump = element('button', 'switch-track', other.querySelector('h2').textContent + (section.nextElementSibling ? ' ↓' : ' ↑'));
      jump.onclick = () => {
        other.focus({preventScroll:true});
        other.scrollIntoView();
      };
      section.querySelector('.row').append(jump);
    }
  }
}

function fileLinks(id) {
  const files = postFiles(id);
  return files.map((c, i) => link('原片' + (files.length > 1 ? ' ' + (i+1) : ''), c.path));
}
function sourceLinks(id) {
  const [account, , , , , live, trial] = posts[id];
  const links = [link('@' + account, source(id))];
  if (live) links.push(link(trial ? '站外操作实测' : '站外入口待验证', live));
  return links;
}
function related(ids) {
  const slugs = unique(ids.flatMap(id => posts[id][4]));
  const links = slugs.map(slug => link(works.get(slug).title, works.get(slug).doc));
  for (const id of ids) {
    const r = experiments[id];
    if (!r) continue;
    links.push(link(r.title, r.entry), link('动作接手', r.compare));
    if (r.review) links.push(link('同屏复核', r.review));
  }
  return actions(links);
}

function showTrial(r, selected) {
  const {id, title, key, moment, marks} = r;
  const shot = element('img');
  shot.alt = title + '，从 ' + moment + ' 秒接手';
  shot.loading = 'lazy';
  shot.src = r.preview;
  const meta = element('div', 'meta', label(posts[id][2]));
  if (r.score) meta.append(element('span', 'badge ok', '同屏 ' + (r.previousScore ? r.previousScore + ' → ' : '') + r.score + '/100'));
  const action = marks.find(([time]) => time === moment);
  const intro = element('div', '', meta, element('h2', '', title), element('p', '', action[2]));
  const head = element('div', 'trial-top', link(shot, r.compare, 'cover'), intro);
  const links = [link(moment + ' 秒接手', r.compare, 'primary')];
  if (r.review) links.push(link('同屏复核', r.review, 'secondary'));
  const trio = title + '-三版同屏.mp4';
  if (r.footage?.includes(trio)) links.push(link('三版同屏', trio));
  if (r.before) links.push(link('与优化前比', r.review + '#before=1'));
  links.push(link('从头试', r.entry), ...fileLinks(id), link('源码', r.code), link('X 原帖', source(id)));
  const steps = element('div', 'steps');
  for (const [time, name, hint] of marks) {
    const a = link(time + 's · ' + name, '交互试验.html?mark=' + time + '#' + key);
    a.title = hint;
    steps.append(a);
  }
  const details = element('details', '', element('summary', '', marks.length + ' 个接手动作 · 查看评估与改进方向'),
    steps, ...[['实现', r.method], ['实测', r.checkResult], ['评估', r.assessment || r.result],
      ['差距', r.gap], ['改进', r.next]].map(([label, text]) => element('p', '', element('strong', '', label + '　'), text)),
    link('原型记录全文（Markdown）', r.record));
  if (r.footage) {
    const films = r.footage.map(file => {
      const name = file.slice(title.length + 1, -4);
      const label = r.previousScore && {'实操':'优化前实操', '触屏模拟':'优化前触屏', '同屏对比':'上轮同屏'}[name];
      return link(label || name, file);
    });
    details.append(element('div', 'actions footage', element('strong', '', '本机录屏'), ...films));
  }
  const card = element('article', '', head, actions(links), details);
  card.dataset.key = key;
  content.append(card);
  const area = posts[id][2];
  if (topic.value === area && selected.length > 1 && alternatives[area]?.[0] === id) {
    const [other, time, question] = alternatives[area];
    const file = postFiles(other)[0];
    const preview = element('video');
    preview.controls = preview.muted = preview.playsInline = true;
    preview.preload = 'metadata';
    preview.setAttribute('aria-label', posts[other][1] + '，从 ' + time + ' 秒播放');
    preview.src = file.path + '#t=' + time;
    const paired = selected.filter(row => row.data.key !== key);
    content.append(element('aside', 'panel other', element('small', '', '对照两种做法 · ' + title),
      element('h3', '', posts[other][1]), element('p', '', question), preview,
      actions([link(title + ' · ' + time + ' 秒接手', '交互试验.html?mark=' + time + '#' + key),
        ...paired.map(({data}) => link(data.title + ' · ' + data.moment + ' 秒接手', data.compare)),
        link('看原片 ' + time + ' 秒处', preview.src), ...sourceLinks(other)])));
  }
}

function workRow(w, reviewed) {
  const links = [link('说明', w.doc), link('源码', w.review.file)];
  if (w.entry) {
    if (port) links.unshift(link('试玩 ↗', 'http://127.0.0.1:' + port + '/' + w.entry));
    else {
      const start = element('button', '', '设置端口试玩');
      start.onclick = () => setup.showModal();
      links.unshift(start);
    }
  }
  const files = unique(w.sources.flatMap(postFiles));
  for (const [i, file] of files.entries()) {
    const name = topics[posts[file.sources[0]][2]][1];
    const a = link('原片' + (files.length > 1 ? ' ' + (i+1) : '') + ' · ' + name, file.path);
    a.title = file.file;
    links.push(a);
  }
  const title = element('div', '', w.title, element('small', '', w.state), actions(links));
  if (w.exhibit) {
    const [code, subtitle, stack, summary, controls] = w.exhibit;
    title.append(element('details', '', element('summary', '', code + ' · ' + subtitle),
      element('p', '', summary), element('p', '', stack), element('p', '', controls)));
  }
  const r = w.review;
  const evaluation = reviewed ? element('div', '', link((r.sample ? '样板 · ' : '') + r.method, r.path),
    element('small', '', r.areas.map(key => topics[key][1]).join('、') + ' · ' + r.result),
    element('details', '', element('summary', '', '实际操作与改进方向'),
      element('p', '', element('strong', '', '操作　'), r.action),
      element('p', '', element('strong', '', '改进　'), r.next))) :
    element('div', '', '该方向尚未复评', element('small', '',
      link('查看已复评方向 · ' + r.areas.map(key => topics[key][1]).join('、'), r.path)));
  return [title, w.keys.map(label).join(' · '), evaluation, w.tags.join(' · '),
    actions(w.sources.map(id => link('@' + posts[id][0], source(id))))];
}
function postRow(id) {
  const [, title, key, tags, , , trial] = posts[id];
  const entry = element('div', '', actions(sourceLinks(id)));
  if (trial) entry.append(element('small', '', (topics[key][6] === id ? '站外整项已验证 · ' : '') + trial));
  return [title, label(key), tags.join(' · '), entry, postFiles(id).length ? actions(fileLinks(id)) : '未登记原片', related([id])];
}
function clipRow(c, tags) {
  const title = c.sources.map(id => {
    const sequence = postFiles(id);
    return posts[id][1] + (sequence.length > 1 ? ' · 原片 ' + (sequence.indexOf(c)+1) + '/' + sequence.length : '');
  }).join(' / ');
  return [element('div', '', link(title, c.path), element('small', 'file', c.file)),
    label(posts[c.sources[0]][2]), tags.join(' · '), actions(c.sources.flatMap(sourceLinks)), related(c.sources)];
}

const columns = {
  demos:['作品与入口', '开发方向', '本仓评估', '共用标签', '相关 X 原帖'],
  posts:['X 参考名称', '开发方向', '共用标签', '原帖与外部入口', '本机原片', '关联 Demo 与原型'],
  clips:['播放原片', '开发方向', '共用标签', '原帖与外部入口', '关联 Demo 与原型']
};
function updateMore() {
  const count = [priority, skill, state].filter(field => field.value).length;
  $('#more').textContent = ($('#more').getAttribute('aria-expanded') === 'true' ? '收起筛选' : '更多筛选') +
    (count ? ' ' + count : '');
}
$('#more').onclick = () => {
  const control = $('#more');
  control.setAttribute('aria-expanded', String(control.getAttribute('aria-expanded') !== 'true'));
  updateMore();
};
function render() {
  updateMore();
  const matchesText = topicMatcher(q.value);
  const scope = directions.filter(key => (!track.value || topics[key][0] === track.value) &&
    (!topic.value || key === topic.value) && (!priority.value || topics[key][3] === priority.value));
  const matches = {};
  for (const [view, items] of Object.entries(library)) {
    matches[view] = [];
    for (const row of items) {
      if (skill.value && !row.tags.includes(skill.value)) continue;
      const keys = row.keys.filter(key => scope.includes(key) && matchesText(key, row.text));
      if (keys.length) matches[view].push({...row, keys});
    }
  }
  const groups = [];
  for (const key of scope) {
    const inArea = row => row.keys.includes(key);
    const trials = matches.trials.filter(inArea);
    const demos = matches.demos.filter(inArea);
    const posts = matches.posts.filter(inArea);
    const videos = matches.clips.filter(inArea);
    if (!trials.length && !demos.length && !posts.length && !videos.length) continue;
    const counts = [trials.length, demos.filter(w => w.data.entry).length,
      demos.filter(w => w.data.review.areas.includes(key)).length, posts.length, videos.length];
    const totalTrials = library.trials.filter(inArea).length;
    const states = [topics[key][6] ? 'verified' : 'pending',
      alternatives[key] && 'paired', totalTrials > 1 && 'multiple',
      !library.demos.some(w => inArea(w) && w.data.entry) && 'noDemo'];
    const first = trials.length ? 'trials' : demos.length ? 'demos' : posts.length ? 'posts' : 'clips';
    groups.push({key, counts, states, first, demoCount:demos.length});
  }
  matches.directory = groups;
  const reviewed = row => row.data.review.areas.some(k => row.keys.includes(k));
  const selected = matches[mode].filter(row => {
    if (!state.value) return true;
    if (state.value === 'reviewed') return reviewed(row);
    if (state.value === 'sample') return reviewed(row) && row.data.review.sample;
    return row.states.includes(state.value);
  });
  for (const tab of tabs) {
    const view = tab.dataset.mode;
    tab.setAttribute('aria-pressed', String(mode === view));
    tab.querySelector('span').textContent = view === mode ? selected.length : matches[view].length;
  }
  const total = mode === 'directory' ? directions.length : library[mode].length;
  $('output').textContent = (topic.value ? label(topic.value) + '　' : '') +
    selected.length + ' / ' + total + ' ' + names[mode] + (mode==='directory' ? '　点方向或数字查看' : '');
  $('#back').hidden = mode === 'directory' && scope.length === directions.length && !state.value && !skill.value && !q.value;
  $('#scope').hidden = !topic.value;
  if (topic.value) {
    const [, , , rank, goal, evidence, proof] = topics[topic.value];
    $('#scope summary').textContent = '站外 ' + rank + (proof ? ' 已验证' : ' 待补') + ' · 查看目标与证据';
    $('#scope p').textContent = goal + '。' + evidence + '。';
  }
  $('.foot').textContent = hints[mode];
  content.replaceChildren();
  content.className = '';
  $('#empty').hidden = !!selected.length;
  if (!selected.length) return;
  if (mode === 'directory') showDirectory(selected);
  else if (mode === 'trials') {
    content.className = 'trials';
    for (const row of selected) showTrial(row.data, selected);
  } else {
    const rows = selected.map(row => mode === 'demos' ? workRow(row.data, reviewed(row))
      : mode === 'posts' ? postRow(row.data) : clipRow(row.data, row.tags));
    content.className = 'panel';
    content.append(table('list', names[mode], columns[mode], rows));
  }
}

for (const tab of tabs) {
  tab.append(element('span'));
  tab.onclick = () => { location.hash = route(tab.dataset.mode); };
}
for (const select of [track, topic, priority, skill, state]) select.onchange = () => {
  if (select === track) topic.value = '';
  location.hash = route(mode);
};
q.oninput = () => {
  const editing = new URLSearchParams(location.hash.split('?')[1]).has('q');
  history[editing ? 'replaceState' : 'pushState'](null, '', route(mode));
  render();
};
$('#filters').onsubmit = event => event.preventDefault();
$('#reset').onclick = $('#empty button').onclick = () => { location.hash = mode; };
window.addEventListener('hashchange', restore);
for (const [button, id] of [['movies','collections'], ['exports','downloads'], ['server','setup']]) {
  const dialog = $('#' + id);
  $('#' + button).onclick = () => dialog.showModal();
  dialog.querySelector('button').onclick = () => dialog.close();
}
$('#movies').hidden = !collections.length;
for (const [name, page, film] of collections) {
  const links = [];
  if (film) links.push(link('播放', film));
  if (page) links.push(link('评估', port ? page + '?port=' + port : page));
  for (const a of links) a.setAttribute('aria-label', a.textContent + ' · ' + name);
  $('#films').append(element('div', 'row', element('span', '', name), actions(links)));
}
$('#setup form').onsubmit = event => {
  event.preventDefault();
  const url = new URL(location.href);
  url.searchParams.set('port', $('#setup input').valueAsNumber);
  setup.close();
  location.href = url.href;
};
restore();
