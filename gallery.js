import { topics, works, posts, tracks, skills, parseClips, alternatives, topicMatcher } from './catalog.mjs';
import { reviews, reviewDate, reviewPath, skillUrl } from './practice.mjs';
import { exhibits as DEMOS } from './gallery-data.mjs';

const element = id => document.getElementById(id);
const directory = element('directory');
const filters = element('categories');
const topic = element('topic');
const skill = element('skill');
const search = element('search');
const grid = element('gallery-grid');
const lightbox = element('lightbox');
const practice = element('practice');
const references = element('references');
const lab = element('prototypes');
const areas = Object.entries(topics);
const sources = Object.entries(posts);
const trials = Object.entries(prototypes).map(([slug, r]) => ({
  slug, ...r, areas: [posts[r.id][2]], tags: posts[r.id][3], action: r.how,
  scope: r.gap, checks: ['node --test experiments/test.mjs'],
  mark: r.marks.find(([time]) => time === r.moment),
}));
const trackAreas = track => areas.filter(([, [parent]]) => parent === track);
const normalize = text => text.normalize('NFKC').toLowerCase();

// 以原帖 ID 关联原型、作品和参考。分类与站外达标仍分别取自目录。
const postTerms = new Map(sources.map(([id, [account, title, , tags, linked, live, action]]) => {
  const r = trials.find(r => r.id === id);
  return [id, normalize([id, '@' + account, title, tags, live, action,
    linked.map(slug => [slug, works[slug][0]]), r && [r.slug, r.heading, r.scores?.before && '八项精修', r.marks, r.use, r.action, r.method,
      r.source, r.skills, r.result, r.checkResult, r.next, r.gap]].join(' '))];
}));
const itemTerms = new Map([...Object.entries(reviews), ...trials.map(r => [r.slug, r])].map(([slug, r]) => {
  const d = DEMOS.find(item => item.slug === slug);
  const links = sources.filter(([id, post]) => r.id ? r.id === id : post[4].includes(slug));
  return [slug, normalize([slug, r.heading, r.tags, r.marks, r.use,
    r.action, r.method, r.source, r.at, r.skills, r.result, r.checkResult, r.next, r.scope,
    works[slug], d?.code, d?.subtitle, d?.summary, d?.controls, d?.stack,
    links.map(([id]) => postTerms.get(id))].join(' '))];
}));

function selectCases(track, selected, tag, matchesText) {
  const accepts = (ids, tags, text) => (!tag || tags.includes(skills[tag])) &&
    ids.some(id => (selected ? id === selected : topics[id][0] === track) && matchesText(id, text));
  const visible = DEMOS.filter(d => accepts(works[d.slug][2], works[d.slug][3], itemTerms.get(d.slug)));
  const matches = trials.filter(r => accepts(r.areas, r.tags, itemTerms.get(r.slug)));
  const records = Object.entries(reviews).filter(([slug, r]) => accepts(r.areas, works[slug][3], itemTerms.get(slug)));
  const related = sources.filter(([id, [, , area, tags]]) => accepts([area], tags, postTerms.get(id)));
  return {visible, matches, records, related};
}

const find = element('find');
element('lookup').hidden = false;
for (const [track, label] of Object.entries(tracks)) {
  filters.insertAdjacentHTML('beforeend', `<a class="pill" href="#${track}">${label}</a>`);
}
filters.insertAdjacentHTML('beforeend', '<a class="pill" href="./engines.html">游戏引擎实践</a>');
function renderDirectory(query) {
  const matchesText = topicMatcher(query);
  if (find.value !== query) find.value = query;
  const suffix = query ? '?' + new URLSearchParams({q:query}) : '';
  let found = 0;
  directory.replaceChildren();
  for (const [track, label] of Object.entries(tracks)) {
    const options = trackAreas(track).map(([id, topic]) => ({
      id, topic, ...selectCases(track, id, '', matchesText)
    })).filter(r => r.visible.length || r.matches.length || r.records.length || r.related.length);
    if (!options.length) continue;
    found += options.length;
    directory.insertAdjacentHTML('beforeend', `
      <section class="track" data-track="${track}" aria-label="${label}">
        <h2><a href="#${track}${suffix}">${label}<small>${options.length} 个方向</small><span>${query ? '查看结果' : '浏览全部'} →</span></a></h2>
        <div class="columns" aria-hidden="true">
          <span>开发任务</span><span>原型</span><span>上架</span><span>复评</span><span>X 参考</span><span>站外</span>
        </div>
        ${options.map(({id, topic:[, name, focus, , , , proof], visible, matches, records, related}) => {
          const preview = matches.length ? './experiments/' + matches[0].preview : visible[0]?.thumb;
          const archived = !preview && records.length === 1 ? works[records[0][0]] : null;
          const status = proof ? '达标' : '待补';
          return `<a class="topic-link" href="#${track}/${id}${suffix}" title="${focus}"
              aria-label="${name}，${matches.length} 项原型，${visible.length} 件上架作品，${records.length} 件复评，${related.length} 条 X 参考，站外${status}">
            <span class="topic-name">${preview ? `<img src="${preview}" alt="">` : ''}
              <span>${name}${archived ? `<small>${archived[1]} · ${archived[0]}</small>` : ''}</span>
            </span>
            <span>${matches.length}</span><span>${visible.length}</span><span>${records.length}</span><span>${related.length}</span>
            <span class="verification${proof ? ' verified' : ''}">${status}</span>
          </a>`;
        }).join('')}
      </section>`);
  }
  found += engineCases.appendDirectory(directory, query);
  element('matches').hidden = !query;
  element('matches').textContent = found ? '匹配 ' + found + ' 个方向。复评包含下架和仅源码的研究记录。站外状态按整个方向标注。' : '未找到匹配项，请调整关键词。';
}

let videoIndex;
async function showVideoNames(container) {
  // 只读仓库中的文件名索引，视频仍由用户在本机选择。
  videoIndex ??= fetch('./docs/REFERENCE-VIDEOS.md')
    .then(response => response.ok ? response.text() : Promise.reject())
    .then(parseClips).catch(() => null);
  const clips = await videoIndex;
  for (const note of container.querySelectorAll('[data-post]')) {
    if (!clips) {
      note.textContent = '本次未读到视频索引。';
      continue;
    }
    const files = clips.filter(clip => clip.sources.includes(note.dataset.post))
      .map(clip => clip.file.split('/').at(-1));
    note.textContent = files.length ? '原片文件名　' + files.join(' · ') : '';
  }
}

function postLink([id, [account, title, area, , , live, action]]) {
  const verified = topics[area][6] === id;
  return `<div class="reference">
    <a class="post" href="https://x.com/${account}/status/${id}" target="_blank" rel="noopener">${title} · @${account} ↗</a>
    ${live ? `<a class="external" href="${live}" target="_blank" rel="noopener">${verified ? '站外整项达标' : action ? '站外操作实测' : '站外入口待验证'} ↗</a>` : ''}
    ${action ? `<span>${action}</span>` : ''}
    <small data-post="${id}"></small>
  </div>`;
}

function trialLink(file) {
  const path = './experiments/' + file;
  if (!file.startsWith('index.html') || (!search.value && !skill.value)) return path;
  const url = new URL(path, location.href);
  url.searchParams.set('back', location.hash);
  return url.href;
}

function renderGrid() {
  const [path, params] = location.hash.slice(1).split('?');
  const [key, section, tag] = path.split('/');
  const track = key === 'book' ? 'game' : key;
  const home = !Object.hasOwn(tracks, track);
  directory.hidden = element('home-heading').hidden = !home;
  element('collection').hidden = element('track-heading').hidden = home;
  const query = new URLSearchParams(params).get('q') || '';
  if (home) {
    renderDirectory(query);
    document.title = 'App 与游戏开发实践库 · app-game-practice';
    return;
  }
  const selected = key === 'book' ? 'book' : topics[section]?.[0] === track ? section : '';
  const options = trackAreas(track);
  topic.replaceChildren(new Option('全部方向', ''), ...options.map(([id, [, label]]) => new Option(label, id)));
  topic.value = selected;
  skill.value = skills[tag] ? tag : '';
  element('back').href = query ? '#directory?' + new URLSearchParams({q:query}) : '#';
  element('back').lastChild.textContent = query ? ' 搜索结果' : ' 全部方向';
  if (search.value !== query) search.value = query;
  for (const link of filters.children) link.setAttribute('aria-current', String(link.hash === '#' + track));

  const heading = selected ? topics[selected][1] : tracks[track];
  document.title = heading + ' · App 与游戏开发实践库';
  element('heading').textContent = heading;
  element('focus').textContent = selected ? topics[selected][2] : options.length + ' 个方向';
  const {visible, matches, records, related} = selectCases(track, selected, skill.value, topicMatcher(query));
  const gaps = options.filter(([id]) => !selected || id === selected);
  const passed = gaps.filter(([, row]) => row[6]).length;
  const status = selected ? (passed ? '站外达标' : '站外待补') : `站外 ${passed}/${gaps.length} 达标`;
  const empty = !matches.length && !visible.length && !records.length && !related.length;
  element('empty').hidden = !empty;
  element('reset').hidden = !query && !skill.value;
  element('results').innerHTML = `
    <button data-jump="prototypes" ${matches.length ? '' : 'disabled'}>${matches.length} 项原型</button>
    <button data-jump="demos-heading" ${visible.length ? '' : 'disabled'}>${visible.length} 件上架作品</button>
    <button data-jump="practice" ${records.length ? '' : 'disabled'}>${records.length} 件作品复评</button>
    <button data-jump="references">${related.length} 条 X 参考<span class="verification${passed && selected ? ' verified' : ''}">${status}</span></button>`;

  lab.hidden = !matches.length;
  lab.innerHTML = matches.map(r => `
    <article class="trial" data-slug="${r.slug}">
      <a class="trial-preview" href="${trialLink(r.compare)}" target="_blank" rel="noopener" aria-label="${r.heading} 从 ${r.moment} 秒对应的动作接手">
        <img src="./experiments/${r.preview}" loading="lazy" alt="" width="${r.previewSize?.[0] || 960}" height="${r.previewSize?.[1] || 540}">
      </a>
      <div>
        <small>本仓试验 · ${topics[r.areas[0]][1]}${r.score ? ` · 同屏 ${r.scores.before ? r.scores.before + ' → ' : ''}${r.score}/100` : ''}</small>
        <h2>${r.heading}</h2>
        <p>${r.use}</p>
        <div class="trial-actions">
          <a href="${trialLink(r.entry)}" target="_blank" rel="noopener">直接操作 ↗</a>
          <button type="button" data-preview="${r.slug}">源码与评估</button>
          <a href="${r.post}" target="_blank" rel="noopener">X 原帖 ↗</a>
        </div>
      </div>
      <a class="takeover" href="${trialLink(r.compare)}" target="_blank" rel="noopener">
        <strong>${r.moment} 秒接手 · ${r.mark[1]} ↗</strong><span>${r.mark[2]}</span>
      </a>
    </article>`).join('');

  if (selected && matches.length > 1 && !skill.value && !query && alternatives[selected]) {
    const [id, seconds, prompt] = alternatives[selected];
    const handoffs = matches.map(r => {
      const time = r.id === id ? seconds : r.moment;
      return `<a href="${trialLink('index.html?mark=' + time + '#' + r.slug)}" target="_blank" rel="noopener">${r.heading} · ${time} 秒接手 ↗</a>`;
    });
    lab.insertAdjacentHTML('beforeend', `<details class="other">
      <summary>两种做法怎么比 · ${topics[selected][1]}</summary>
      <p>${prompt}</p>
      <div class="trial-actions">${handoffs.join('')}</div>
      ${postLink([id, posts[id]])}
    </details>`);
    lab.querySelector('.other').ontoggle = event => {
      if (event.target.open) showVideoNames(event.target);
    };
  }
  practice.querySelector('summary').textContent = `本仓实践与评估 · ${records.length} 件作品复评`;
  practice.querySelector('div').innerHTML = `
    <p>${reviewDate} · 只计在当前方向实测过的作品，含已下架和仅源码的研究记录。
    <a href="./docs/PRACTICE.md">全部实践索引</a></p>
    <div class="practice-list">${records.map(([slug, r]) => `
      <button type="button" data-preview="${slug}">
        <small>${r.sample ? '实践样板 · ' : ''}${works[slug][1]} · ${r.method}</small>
        <strong>${works[slug][0]}</strong>
        <span>${r.use}</span>
      </button>`).join('')}
    </div>`;
  practice.hidden = !records.length;
  practice.open = !visible.length && records.length > 0;
  references.open = !visible.length && !records.length && !matches.length && related.length > 0;
  references.querySelector('summary').textContent = `X 站外验证与待补 · ${related.length} 条参考 · ${status}`;
  references.querySelector('div').innerHTML = `
    <p>整项达标只看同一站外案例的实测。原片仅列出文件名，<a href="./docs/REFERENCE-VIDEOS.md">查看视频索引</a>。</p>` +
    gaps.map(([id, [, name, , priority, gap, evidence, proof]]) => {
      const links = related.filter(([, post]) => post[2] === id);
      if (!selected && !links.length) return '';
      return `<h3>${name} · ${priority} · ${proof ? '站外达标' : '站外待补'}</h3>
        <p>目标　${gap}</p><p>记录　${evidence}</p>
        ${links.map(postLink).join('') || '<p>当前筛选下暂无 X 参考。</p>'}`;
    }).join('');
  if (references.open) showVideoNames(references);

  element('demos-heading').hidden = !visible.length;
  grid.innerHTML = visible.map(d => `
    <article class="folio-card" data-slug="${d.slug}">
      <button type="button" class="plate-btn" data-preview="${d.slug}" aria-label="查看 ${d.title} 的实践详情">
        <img class="plate-img" src="${d.thumb}" alt="${d.title} 作品预览" loading="lazy">
      </button>
      <div class="card-body">
        <div class="card-kicker-row">
          <span class="card-code">${d.code}</span>
          <span class="card-wave">${works[d.slug][2].filter(id => topics[id][0] === track).map(id => topics[id][1]).join(' · ')}</span>
        </div>
        <h2 class="card-title">${d.title}</h2>
        <p class="card-subtitle">${d.subtitle}</p>
        <p class="card-desc">${d.summary}</p>
        <p class="card-stack">${d.stack}</p>
        <p class="skill-tags">${works[d.slug][3].join("　")}</p>
        <div class="card-actions">
          <a class="btn-primary" href="${d.href}" target="_blank" rel="noopener">启动体验 ↗</a>
          <button type="button" class="btn-secondary" data-preview="${d.slug}">实践详情</button>
        </div>
      </div>
    </article>
  `).join('');
}

function openLightbox(slug) {
  const d = DEMOS.find(item => item.slug === slug);
  const trial = trials.find(r => r.slug === slug);
  const r = trial || reviews[slug];
  const [title, status] = trial ? [trial.heading,'本仓试验'] : works[slug];
  const el = id => document.getElementById('lb-' + id);
  el('kicker').textContent = [d?.code, status, ...r.areas.map(id => topics[id][1])].filter(Boolean).join(' · ');
  el('title').textContent = title;
  const img = el('img');
  img.hidden = slug === 'rain-in-la';
  if (img.hidden) img.removeAttribute('src');
  else img.src = trial ? './experiments/' + trial.preview : './demos/' + slug + '/preview.jpg';
  img.alt = title + ' · ' + (trial ? '原型实景' : '作品原有预览');
  for (const field of ['use', 'action', 'result', 'next']) el(field).textContent = r[field];
  el('method').textContent = (r.reviewDate || reviewDate) + ' · ' + r.method;
  el('assessment').hidden = !r.assessment;
  el('assessment').textContent = r.assessment || '';
  el('scope').textContent = r.scope || '仅覆盖上述操作。上架状态、真机验收和 X 站外验证单独记录。';
  el('evidence').textContent = '';
  if (r.taps) {
    el('evidence').textContent = '开始后的模拟输入，坐标相对视口左上角，单位为 CSS px。\n竖屏 390 × 780　' +
      r.taps[0] + '\n横屏 844 × 390　' + r.taps[1] + '\n两个视口的末句　' + r.end;
  }
  el('location').textContent = trial ? '在仓库根目录运行' : '在作品目录运行';
  el('cmd').textContent = r.checks.join('\n');
  el('checks').textContent = r.checkResult || '';
  el('controls').textContent = d ? '作品操作　' + d.controls : '';
  el('metrics').textContent = d ? '原有记录（与本次复评分开）　' + d.metrics : '';
  el('skills').innerHTML = r.skills.map(name =>
    `<a href="${skillUrl(name)}" target="_blank" rel="noopener">${name} ↗</a>`).join(' · ');
  const links = sources.filter(([id, post]) => trial ? trial.id === id : post[4].includes(slug));
  el('references').hidden = !links.length;
  el('references').innerHTML = '<h3>X 站外来源与参考</h3>' + links.map(postLink).join('');
  if (links.length) showVideoNames(el('references'));
  el('readme').textContent = trial ? '动作对照' : '作品说明';
  el('readme').href = trial ? trialLink(trial.compare) : d?.readme ?? './demos/' + slug + '/README.md';
  el('record').textContent = trial ? '原型记录全文' : '评估记录';
  el('record').href = trial ? './experiments/README.md#' + slug : './' + reviewPath(slug);
  el('launch').hidden = !d && !trial;
  el('launch').textContent = trial ? '直接操作 ↗' : '打开作品 ↗';
  if (trial) el('launch').href = trialLink(trial.entry);
  else if (d) el('launch').href = d.href;
  else el('launch').removeAttribute('href');

  el('reproduce').open = false;
  el('source').open = false;
  el('file').textContent = r.source;
  const url = (trial ? './experiments/' : './demos/' + slug + '/') + r.source;
  el('full').href = url;
  // 每次切换作品都换一个容器。上一个文件迟到时只会写入已移除的节点。
  const snippet = document.createElement('pre');
  snippet.tabIndex = 0;
  snippet.setAttribute('aria-label', '实现代码片段');
  el('snippet').replaceChildren(snippet);
  el('source').ontoggle = async event => {
    if (!event.target.open || snippet.textContent) return;
    snippet.textContent = '正在读取源码…';
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const lines = (await response.text()).split('\n');
      const start = lines.findIndex(line => line.includes(r.at));
      if (start < 0) throw new Error('定位不到 ' + r.at);
      snippet.textContent = lines.slice(start, start + 16)
        .map((line, i) => (start + i + 1) + '  ' + line).join('\n');
    } catch (error) {
      snippet.textContent = '无法读取片段（' + error.message + '），请打开完整源文件。';
    }
  };
  lightbox.showModal();
  lightbox.querySelector('.modal-body').scrollTop = 0;
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-preview]');
  if (trigger) openLightbox(trigger.dataset.preview);
  if (event.target === lightbox || event.target.closest('.icon-close')) lightbox.close();
  const jump = event.target.closest('[data-jump]');
  if (jump) {
    const target = element(jump.dataset.jump);
    if (target.tagName === 'DETAILS') target.open = true;
    (target.querySelector('summary') || target).focus({preventScroll: true});
    if (target.id === 'heading') window.scrollTo(0, 0);
    else target.scrollIntoView();
  }
});

function filterHash() {
  const track = filters.querySelector('[aria-current="true"]').hash;
  return track + (topic.value || skill.value ? '/' + topic.value : '') +
    (skill.value ? '/' + skill.value : '') + (search.value ? '?' + new URLSearchParams({q: search.value}) : '');
}

skill.add(new Option('全部标签', ''));
skills.forEach((label, index) => skill.add(new Option(label, index)));
topic.onchange = skill.onchange = () => { location.hash = filterHash(); };
find.oninput = search.oninput = event => {
  // 一次搜索只占一个历史记录，退格和中文输入不会塞满返回栈。
  const editing = location.hash.includes('?q=');
  const target = event.target === find ? '#directory' + (find.value ? '?' + new URLSearchParams({q:find.value}) : '') : filterHash();
  history[editing ? 'replaceState' : 'pushState'](null, '', target);
  renderGrid();
};
element('reset').onclick = () => {
  search.value = skill.value = '';
  location.hash = filterHash();
  search.focus();
};
references.ontoggle = () => {
  if (references.open) showVideoNames(references);
};
window.addEventListener('hashchange', event => {
  const fromDirectory = !directory.hidden;
  if (lightbox.open) lightbox.close();
  renderGrid();
  if (!directory.hidden) {
    const previous = new URL(event.oldURL).hash.split('?')[0];
    const last = [...directory.querySelectorAll('a')].find(a => a.hash.split('?')[0] === previous);
    last?.focus({preventScroll: true});
    last?.scrollIntoView({block: 'nearest'});
  } else if (fromDirectory || document.activeElement === document.body) {
    element('heading').focus({preventScroll: true});
    window.scrollTo(0, 0);
  }
});
renderGrid();
