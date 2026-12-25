// The page around core.js: draws the map, and turns presses into what his applet did with them.
'use strict';
(async function () {
  const {Model, commify, readTopics, fZoom} = DCmaps;
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const MAP_W = 737, MAP_H = 489;
  const wide = matchMedia('(min-width: 820px)');
  const read = (file, code = 'utf-8') => fetch(file).then(r => { if (!r.ok) throw new Error(file); return r.arrayBuffer(); }).then(b => new TextDecoder(code).decode(b));

  let model, byTitle, topics;
  try {
    const [c, s, t] = await Promise.all([read('county737x489.txt'), read('state737x489.txt'), read('topics.txt')]);
    model = new Model(c, s);
    ({topics, byTitle} = readTopics(t));
  } catch (e) { $('status').textContent = 'The map could not be loaded. Please try again.'; return; }

  const titles = {x: 'Precipitation Inches', y: 'Percent Below Poverty, 1997', z: 'Lung Cancer Mortality, 1997 (rate per 100,000)'};
  const missing = new Set(await read('missing.txt').then(t => t.split('\n').filter(Boolean)).catch(() => []));

  // ---- data
  const slider = a => model['slider' + a.toUpperCase()];
  async function rows(title) {
    const ds = byTitle.get(title);
    if (!ds.rows) {
      $('status').textContent = 'Loading ' + title;
      ds.rows = (await read('data/' + encodeURIComponent(ds.file))).split(/\r?\n/);
    }
    return ds.rows;
  }
  async function load(axis, title) { const r = await rows(title); titles[axis] = title; model.load(axis, r); }
  const say = () => { $('status').textContent = ''; };

  // ---- the map
  const map = $('map'), g = map.getContext('2d'), over = $('over');
  let current = null, mark = null, zoomed = false, queued = false;
  function path(ctx, p) { ctx.moveTo(p.x[0] + .5, p.y[0] + .5); for (let i = 1; i < p.n; ++i) ctx.lineTo(p.x[i] + .5, p.y[i] + .5); ctx.closePath(); }
  function drawMap() {
    queued = false;
    const w = map.clientWidth, dpr = Math.min(devicePixelRatio || 1, 3), px = Math.round(w * dpr);
    if (!w) return;
    if (map.width !== px) { map.width = px; map.height = Math.round(px * MAP_H / MAP_W); }
    const scale = px / MAP_W, line = Math.max(.6, Math.min(1, w / MAP_W)) * dpr / scale * (w < 500 ? .6 : 1);
    model.colorCounties();
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.fillStyle = '#000'; g.fillRect(0, 0, MAP_W, MAP_H);
    g.lineWidth = line; g.lineJoin = 'round';
    const fill = {...model.colors, N: '#000', E: '#000'};
    for (const c of model.counties) for (const p of c.polygons) {
      g.beginPath(); path(g, p);
      g.fillStyle = fill[c.color]; g.fill('evenodd');
      g.strokeStyle = '#a7a7a7'; g.stroke();
    }
    g.strokeStyle = '#fff'; g.lineWidth = line * 1.2;
    for (const s of model.states) for (const p of s.polygons) { g.beginPath(); path(g, p); g.stroke(); }
    if (!$('legend').hidden) drawLegend();
    drawOver();
  }
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(drawMap); } };

  // ---- on top of it: the county under the pointer, or the counties at a slider mark
  const at = (node, app = $('app').getBoundingClientRect(), r = node.getBoundingClientRect()) => ({x: r.left - app.left, y: r.top - app.top, w: r.width, h: r.height});
  const middle = p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < p.n; ++i) { a = Math.min(a, p.x[i]); b = Math.max(b, p.x[i]); c = Math.min(c, p.y[i]); d = Math.max(d, p.y[i]); } return {x: (a + b) / 2, y: (c + d) / 2, inside: a >= 0 && b <= MAP_W && c >= 0 && d <= MAP_H}; };
  function drawOver() {
    const app = $('app'), dpr = Math.min(devicePixelRatio || 1, 2);
    over.width = app.clientWidth * dpr; over.height = app.clientHeight * dpr;
    const o = over.getContext('2d'), m = at(map), k = m.w / MAP_W;
    const world = () => { o.setTransform(dpr * k, 0, 0, dpr * k, m.x * dpr, m.y * dpr); };
    const clip = () => { o.save(); o.beginPath(); o.rect(0, 0, MAP_W, MAP_H); o.clip(); };
    let show = current;
    if (mark) {
      const s = slider(mark.axis), counties = model.atMark(mark.axis, s.q[{0: 0, 33: s.p33, 66: s.p66, 100: 100}[mark.at]])
        .filter(c => !zoomed || c.polygons.every(p => middle(p).inside));
      const from = at(mark.node), few = counties.length <= 25;
      const fx = (from.x + from.w / 2 - m.x) / k, fy = (from.y + from.h - m.y) / k;
      world(); clip();
      o.lineWidth = 1 / k;
      for (const c of counties) for (const p of c.polygons) { o.beginPath(); path(o, p); o.fillStyle = '#fff'; o.fill('evenodd'); o.strokeStyle = '#a7a7a7'; o.stroke(); }
      o.restore(); world();
      if (few) { o.lineWidth = 1 / k; o.strokeStyle = '#8a8a8a'; for (const c of counties) for (const p of c.polygons) { const t = middle(p); o.beginPath(); o.moveTo(fx, fy); o.lineTo(t.x, t.y); o.stroke(); } }
      show = counties.length === 1 ? {county: counties[0], ...middle(counties[0].polygons.at(-1))} : null;
      $('status').textContent = few ? '' : counties.length.toLocaleString('en-US') + ' counties have this number.';
    }
    const b = $('balloon');
    b.hidden = !show;
    if (!show) return;
    const c = show.county;
    if (!mark) { world(); clip(); o.lineWidth = 1.5 / k; o.strokeStyle = 'NE'.includes(c.color) ? '#fff' : '#000'; for (const p of c.polygons) { o.beginPath(); path(o, p); o.stroke(); } o.restore(); }
    const line = a => el('tr', {}, el('td', {textContent: c[a] == null ? model.noData[a] : commify(c[a])}), el('td', {textContent: '-- ' + titles[a]}));
    b.replaceChildren(c.id, el('table', {}, line('z'), line('y'), line('x')));
    b.style.left = b.style.top = '0';
    const x = m.x + show.x * k, y = m.y + show.y * k;
    b.style.left = Math.max(4, Math.min(x - 20, app.clientWidth - b.offsetWidth - 6)) + 'px';
    b.style.top = (y - b.offsetHeight - 18 < 0 ? y + 26 : y - b.offsetHeight - 18) + 'px';
  }
  const setCurrent = (county, x, y) => { if (county === (current && current.county)) return; current = county && {county, x, y}; drawOver(); };
  const spot = e => { const r = map.getBoundingClientRect(); return [Math.trunc((e.clientX - r.left) * MAP_W / r.width), Math.trunc((e.clientY - r.top) * MAP_H / r.height)]; };

  // ---- press and hold to zoom, click for the whole map
  let timer = 0, held = 0, pressed = false;
  function wholeMap() { model.zoom(1, 0, 0); zoomed = false; $('wholeMap').hidden = true; current = null; redraw(); }
  function zoomTo(x, y, n) {
    if (n === 0) model.zoom(1, 0, 0);
    if (n >= fZoom.length) return;
    held = n;
    model.zoom(fZoom[n], x, y);
    zoomed = fZoom[n] > 1; $('wholeMap').hidden = !zoomed;
    if (zoomed) current = null;
    drawMap();
    timer = setTimeout(() => zoomTo(x, y, n + 1), 70);
  }
  map.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const [x, y] = spot(e);
    clearTimeout(timer); pressed = true; held = 0; mark = null;
    timer = setTimeout(() => zoomTo(x, y, 0), e.pointerType === 'mouse' ? 160 : 380);
  });
  const release = e => {
    if (!pressed) return;
    pressed = false; clearTimeout(timer);
    if (held > 1 || e.type === 'pointercancel') return;
    const [x, y] = spot(e);
    if (e.pointerType === 'mouse') { if (zoomed) wholeMap(); } else setCurrent(model.idCounty(x, y), x, y);
  };
  map.addEventListener('pointerup', release);
  map.addEventListener('pointercancel', release);
  map.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !pressed) { const [x, y] = spot(e); setCurrent(model.idCounty(x, y), x, y); } });
  map.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { release(e); setCurrent(null); } });
  map.addEventListener('contextmenu', e => { e.preventDefault(); if (!pressed) openAnalyzer(); });
  $('wholeMap').onclick = wholeMap;

  // ---- sliders
  const views = {};
  function buildAxis(axis) {
    const box = $('axis' + axis.toUpperCase()), name = {z: 'top slider', y: 'right slider', x: 'bottom slider'}[axis];
    const title = el('button', {type: 'button', className: 'title'}), bar = el('div', {className: 'bar'}), wrap = el('div', {className: 'slider'}, bar);
    const v = {box, title, bar, seg: [], mark: {}, pct: [], handle: []};
    for (let i = 0; i < 3; ++i) { v.seg.push(el('div', {className: 'seg'})); v.pct.push(el('span', {className: 'pct'})); }
    for (const at of [0, 33, 66, 100]) {
      const node = v.mark[at] = el('button', {type: 'button', className: 'mark'});
      const on = () => { setMark({axis, at, node}); };
      node.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); });
      node.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') setMark(null); });
      node.addEventListener('click', e => { if (e.pointerType !== 'mouse') mark && mark.node === node ? setMark(null) : on(); });
    }
    [1, 2].forEach(which => {
      const h = el('button', {type: 'button', className: 'handle'});
      h.setAttribute('role', 'slider'); h.setAttribute('aria-valuemin', 0); h.setAttribute('aria-valuemax', 100);
      h.setAttribute('aria-label', (which === 1 ? 'Lower' : 'Upper') + ' end of the ' + name);
      h.addEventListener('keydown', e => {
        const by = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10}[e.key];
        if (!by) return;
        e.preventDefault(); e.stopPropagation();
        const s = slider(axis), size = s.r.width || s.r.height;
        s.nudge(which, Math.round(by * size / 100));
        moved();
      });
      v.handle.push(h);
    });
    bar.append(...v.seg, ...v.handle);
    wrap.append(...Object.values(v.mark), ...v.pct);
    const row = el('div', {className: 'row'}, wrap);
    if (axis !== 'z') {
      const tick = el('input', {type: 'checkbox'});
      tick.setAttribute('aria-label', 'Use the ' + name);
      tick.onchange = () => { model['checked' + axis.toUpperCase()] = tick.checked; redraw(); };
      row.prepend(el('label', {className: 'tick'}, tick));
      v.tick = tick;
    }
    box.append(title, row);
    title.onclick = () => { if (selected) assign(axis); };
    function moved() { if (mark) setMark(null); showAxis(axis); redraw(); }
    const pos = e => {
      const r = bar.getBoundingClientRect(), upright = axis === 'y' && wide.matches;
      return {n: Math.round(slider(axis).toBar(upright ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width)), size: upright ? r.height : r.width};
    };
    let from = null;
    bar.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const s = slider(axis), p = pos(e), px = (s.r.width || s.r.height) / p.size;
      s.setFocus(p.n, (e.pointerType === 'mouse' ? 7 : 22) * px);
      if (!s.action) return;
      from = {x: e.clientX, y: e.clientY};
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', e => { const s = slider(axis); if (s.action && from) { s.move(pos(e).n); moved(); } });
    const end = () => { slider(axis).setFocus(null); from = null; };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
    views[axis] = v;
  }
  function showAxis(axis) {
    const s = slider(axis), v = views[axis], upright = axis === 'y' && wide.matches, a = s.cut33, b = s.cut66;
    const pc = n => (100 * n).toFixed(3) + '%', put = (node, f) => { node.style.left = upright ? '' : pc(f); node.style.bottom = upright ? pc(f) : ''; };
    const colors = axis === 'z' ? [model.colors.L, model.colors.M, model.colors.H] : ['#e0e0e0', '#9999ff', '#e0e0e0'];
    [[0, a], [a, b], [b, 1]].forEach(([from, to], i) => {
      const seg = v.seg[i]; put(seg, from);
      seg.style.width = upright ? '' : `calc(${pc(to - from)} + 1px)`; seg.style.height = upright ? `calc(${pc(to - from)} + 1px)` : '';
      seg.style.background = colors[i];
      put(v.pct[i], (from + to) / 2);
      v.pct[i].textContent = [s.p33, s.p66 - s.p33, 100 - s.p66][i] + '%';
      v.pct[i].style.visibility = (to - from) * (upright ? v.bar.clientHeight : v.bar.clientWidth) < 24 ? 'hidden' : '';
    });
    const spots = {0: [0, s.q[0]], 33: [a, s.q[s.p33]], 66: [b, s.q[s.p66]], 100: [1, s.q[100]]}, words = {0: 'Lowest', 33: 'Lower mark', 66: 'Upper mark', 100: 'Highest'};
    for (const k in spots) { const m = v.mark[k]; m.textContent = commify(spots[k][1]); m.setAttribute('aria-label', words[k] + ' ' + m.textContent + ': show the counties'); put(m, spots[k][0]); }
    [a, b].forEach((f, i) => { put(v.handle[i], f); v.handle[i].setAttribute('aria-valuenow', i ? s.p66 : s.p33); v.handle[i].setAttribute('aria-valuetext', commify(i ? spots[66][1] : spots[33][1])); });
    // his rule: the end numbers give way when a mark comes too close
    const size = m => upright ? 16 : m.offsetWidth, length = upright ? v.bar.clientHeight : v.bar.clientWidth, near = (i, j) => (spots[j][0] - spots[i][0]) * length < (size(v.mark[i]) + size(v.mark[j])) / 2 + 2;
    v.mark[0].style.visibility = near(0, 33) ? 'hidden' : ''; v.mark[100].style.visibility = near(66, 100) ? 'hidden' : '';
    // when the two marks meet, move them apart far enough to read
    const gap = (spots[66][0] - spots[33][0]) * length, need = (size(v.mark[33]) + size(v.mark[66])) / 2 + 2, push = Math.max(0, need - gap) / 2;
    v.mark[33].style[upright ? 'marginBottom' : 'marginLeft'] = -push + 'px'; v.mark[66].style[upright ? 'marginBottom' : 'marginLeft'] = push + 'px';
    v.title.textContent = titles[axis];
    v.title.title = titles[axis];
    v.box.style.opacity = s.enabled ? '' : .4;
  }
  const showAll = () => { for (const a of 'xyz') showAxis(a); };
  function setMark(m) {
    if (mark) mark.node.classList.remove('on');
    mark = m;
    if (m) { m.node.classList.add('on'); current = null; } else say();
    drawOver();
  }

  // ---- history, with the two buttons he drew by hand: x, y, length, red, green, blue
  const HF = [[0,0,1,203,206,209],[1,0,15,91,102,101],[16,0,1,203,206,209],[0,1,1,91,102,101],[1,1,1,214,219,217],[2,1,13,245,247,252],[15,1,1,214,219,217],[16,1,1,91,102,101],[0,2,1,91,102,101],[1,2,1,255,255,255],[2,2,13,191,194,219],[15,2,1,255,255,255],[16,2,1,91,102,101],[0,3,1,91,102,101],[1,3,1,255,255,255],[2,3,5,206,212,232],[7,3,1,0,0,0],[8,3,7,206,212,232],[15,3,1,255,255,255],[16,3,1,91,102,101],[0,4,1,91,102,101],[1,4,1,255,255,255],[2,4,4,219,222,236],[6,4,3,0,0,0],[9,4,6,219,222,236],[15,4,1,255,255,255],[16,4,1,91,102,101],[0,5,1,91,102,101],[1,5,1,255,255,255],[2,5,5,233,237,243],[7,5,3,0,0,0],[10,5,6,233,237,243],[15,5,1,255,255,255],[16,5,1,91,102,101],[0,6,1,91,102,101],[1,6,7,255,255,255],[8,6,3,0,0,0],[11,6,5,255,255,255],[16,6,1,91,102,101],[0,7,1,91,102,101],[1,7,8,255,255,255],[9,7,3,0,0,0],[12,7,4,255,255,255],[16,7,1,91,102,101],[0,8,1,91,102,101],[1,8,7,255,255,255],[8,8,3,0,0,0],[11,8,5,255,255,255],[16,8,1,91,102,101],[0,9,1,91,102,101],[1,9,6,255,255,255],[7,9,3,0,0,0],[10,9,6,255,255,255],[16,9,1,91,102,101],[0,10,1,91,102,101],[1,10,5,255,255,255],[6,10,3,0,0,0],[9,10,7,255,255,255],[16,10,1,91,102,101],[0,11,1,91,102,101],[1,11,6,255,255,255],[7,11,1,0,0,0],[8,11,8,255,255,255],[16,11,1,91,102,101],[0,12,1,91,102,101],[1,12,15,255,255,255],[16,12,1,91,102,101],[0,13,1,91,102,101],[1,13,1,160,181,205],[2,13,13,255,255,255],[15,13,1,160,181,205],[16,13,1,91,102,101],[0,14,2,91,102,101],[2,14,13,160,181,205],[15,14,2,91,102,101],[0,15,1,188,188,194],[1,15,15,91,102,101],[16,15,1,180,183,190]], HB = [[0,0,1,203,206,209],[1,0,15,91,102,101],[16,0,1,203,206,209],[0,1,1,91,102,101],[1,1,1,214,219,217],[2,1,13,245,247,252],[15,1,1,214,219,217],[16,1,1,91,102,101],[0,2,1,91,102,101],[1,2,1,255,255,255],[2,2,13,191,194,219],[15,2,1,255,255,255],[16,2,1,91,102,101],[0,3,1,91,102,101],[1,3,1,255,255,255],[2,3,7,206,212,232],[9,3,1,0,0,0],[10,3,5,206,212,232],[15,3,1,255,255,255],[16,3,1,91,102,101],[0,4,1,91,102,101],[1,4,1,255,255,255],[2,4,6,219,222,236],[8,4,3,0,0,0],[11,4,4,219,222,236],[15,4,1,255,255,255],[16,4,1,91,102,101],[0,5,1,91,102,101],[1,5,1,255,255,255],[2,5,5,233,237,243],[7,5,3,0,0,0],[10,5,5,233,237,243],[15,5,1,255,255,255],[16,5,1,91,102,101],[0,6,1,91,102,101],[1,6,5,255,255,255],[6,6,3,0,0,0],[9,6,7,255,255,255],[16,6,1,91,102,101],[0,7,1,91,102,101],[1,7,4,255,255,255],[5,7,3,0,0,0],[8,7,8,255,255,255],[16,7,1,91,102,101],[0,8,1,91,102,101],[1,8,5,255,255,255],[6,8,3,0,0,0],[9,8,7,255,255,255],[16,8,1,91,102,101],[0,9,1,91,102,101],[1,9,6,255,255,255],[7,9,3,0,0,0],[10,9,6,255,255,255],[16,9,1,91,102,101],[0,10,1,91,102,101],[1,10,7,255,255,255],[8,10,3,0,0,0],[11,10,5,255,255,255],[16,10,1,91,102,101],[0,11,1,91,102,101],[1,11,7,255,255,255],[9,11,1,0,0,0],[10,11,6,255,255,255],[16,11,1,91,102,101],[0,12,1,91,102,101],[1,12,15,255,255,255],[16,12,1,91,102,101],[0,13,1,91,102,101],[1,13,1,160,181,205],[2,13,13,255,255,255],[15,13,1,160,181,205],[16,13,1,91,102,101],[0,14,2,91,102,101],[2,14,13,160,181,205],[15,14,2,91,102,101],[0,15,1,188,188,194],[1,15,15,91,102,101],[16,15,1,180,183,190]];
  function drawButton(btn, lines, enabled) {
    const c = btn.firstElementChild.getContext('2d');
    btn.disabled = !enabled;
    c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 17, 16);
    for (const [x, y, n, r, gr, b] of lines) { c.fillStyle = !enabled && !(r + gr + b) ? 'rgb(220,220,220)' : `rgb(${r},${gr},${b})`; c.fillRect(x, y, n, 1); }
  }
  const history = []; let historyIndex = 0;
  const remember = () => { const s = model.sliderZ; if (history[historyIndex]) Object.assign(history[historyIndex], {p: [s.p33, s.p66 - s.p33]}); };
  function addHistory() { history.push({...titles}); historyIndex = history.length - 1; showHistory(); }
  function showHistory() { drawButton($('back'), HB, historyIndex > 0); drawButton($('forward'), HF, historyIndex < history.length - 1); }
  async function goHistory(to) {
    if (to < 0 || to >= history.length || to === historyIndex) return;
    remember();
    const h = history[historyIndex = to];
    for (const a of 'xyz') if (titles[a] !== h[a]) { await load(a, h[a]); if (a === 'z' && h.p) model.sliderZ.reset(...h.p); }
    say(); setMark(null); showHistory(); showAll(); redraw();
  }
  $('back').onclick = () => goHistory(historyIndex - 1);
  $('forward').onclick = () => goHistory(historyIndex + 1);
  document.addEventListener('keydown', e => {
    if (e.target !== document.body || $('dialog').open || e.ctrlKey || e.metaKey || e.altKey) return;
    const to = {ArrowLeft: historyIndex - 1, Backspace: historyIndex - 1, ArrowRight: historyIndex + 1, Home: 0, End: history.length - 1}[e.key];
    if (to !== undefined) { e.preventDefault(); goHistory(to); }
  });

  // ---- the tree of data sets
  let selected = null, hints = 0;
  function buildTree() {
    $('list').replaceChildren(...topics.map(t => {
      const items = el('div', {hidden: true}), head = el('button', {type: 'button'}, el('span', {className: 'box'}), t.name);
      head.setAttribute('aria-expanded', 'false');
      head.onclick = () => {
        items.hidden = !items.hidden; head.setAttribute('aria-expanded', String(!items.hidden));
        if (!items.childElementCount) items.append(...t.items.map(ds => {
          if (missing.has(ds.file)) return el('div', {className: 'gone', textContent: ds.title + ' (file not saved)'});
          const b = el('button', {type: 'button', className: 'item', textContent: ds.title});
          b.setAttribute('aria-pressed', 'false');
          b.onclick = () => select(ds, b);
          return b;
        }));
      };
      return el('div', {}, head, items);
    }));
  }
  function select(ds, button) {
    for (const b of $('list').querySelectorAll('[aria-pressed="true"]')) b.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    selected = ds;
    $('app').classList.add('assign');
    $('pickTitle').textContent = ds.title;
    $('pickHint').textContent = wide.matches && hints++ < 5 ? '. Click a title boxed in red to assign this data item, or press a button.' : '';
    for (const b of $('pick').querySelectorAll('[data-to]')) b.textContent = {z: 'Color the map', y: wide.matches ? 'Right slider' : 'First slider', x: wide.matches ? 'Bottom slider' : 'Second slider'}[b.dataset.to];
    $('download').href = 'data/' + encodeURIComponent(ds.file);
    $('pick').hidden = false;
    if (!wide.matches) $('pick').scrollIntoView({block: 'nearest'});
    drawOver();
  }
  async function assign(axis) {
    try {
      if (axis === 'z') remember();
      await rows(selected.title);
      if (axis === 'z') model.sliderZ.reset(33, 34);
      await load(axis, selected.title);
      if (axis !== 'z' && !wide.matches && !model['checked' + axis.toUpperCase()]) { model['checked' + axis.toUpperCase()] = true; views[axis].tick.checked = true; }
    } catch (e) { $('status').textContent = 'That data set could not be loaded. Please try again.'; return; }
    say(); addHistory(); setMark(null); showAll(); redraw();
    if (!wide.matches) $('app').scrollIntoView();
  }
  for (const b of $('pick').querySelectorAll('[data-to]')) b.onclick = () => assign(b.dataset.to);
  $('toData').onclick = () => $('tree').scrollIntoView({behavior: 'smooth'});

  // ---- the floating legend: how many counties are in each color, and what their numbers add up to
  function drawLegend() {
    const a = model.legend(), total = [0, 1, 2, 3].map(j => a[0][j] + a[1][j] + a[2][j] + a[3][j]), box = $('legend'), {H: high, M, L} = model.colors;
    const row = (r, color) => el('tr', {}, ...r.map((n, j) => { const td = el('td'); if (!j && color) { const i = el('i'); i.style.background = color; td.append(i); } td.append(commify(n)); return td; }));
    box.replaceChildren(el('h2', {textContent: 'Map Legend'}),
      el('p', {}, 'X: ' + titles.x, el('br'), 'Y: ' + titles.y, el('br'), 'Z: ' + titles.z),
      el('table', {}, el('tr', {}, ...['Counties', 'sum X', 'sum Y', 'sum Z'].map(t => el('th', {textContent: t}))), row(a[0], high), row(a[1], M), row(a[2], L), row(a[3], '#000'), row(total)));
  }
  $('showLegend').onchange = e => { $('legend').hidden = !e.target.checked; redraw(); };
  let grab = null;
  $('legend').addEventListener('pointerdown', e => { if (!wide.matches || !e.target.closest('h2')) return; const l = $('legend'); grab = {x: e.clientX - l.offsetLeft, y: e.clientY - l.offsetTop}; l.setPointerCapture(e.pointerId); });
  $('legend').addEventListener('pointermove', e => {
    if (!grab) return;
    const l = $('legend'), app = $('app');
    l.style.left = Math.max(0, Math.min(app.clientWidth - l.offsetWidth, e.clientX - grab.x)) + 'px';
    l.style.top = Math.max(0, Math.min(app.clientHeight - l.offsetHeight, e.clientY - grab.y)) + 'px';
    l.style.bottom = 'auto';
  });
  for (const t of ['pointerup', 'pointercancel']) $('legend').addEventListener(t, () => { grab = null; });

  // ---- the Analyzer
  function openAnalyzer() {
    for (const a of 'xyz') $('d' + a).textContent = titles[a];
    $('dlgError').textContent = '';
    $('dialog').showModal(); $('formula').focus();
  }
  $('analyzer').onclick = openAnalyzer;
  $('dialog').querySelector('form').addEventListener('submit', e => {
    if (e.submitter && e.submitter.value !== 'ok') return;
    const text = $('formula').value, title = $('newTitle').value.trim() || text;
    if (!text.trim()) return;
    try {
      const {axis, rows: r} = model.transform(text);
      remember();
      byTitle.set(title, {title, rows: r});
      titles[axis] = title; model.load(axis, r);
      addHistory(); setMark(null); showAll(); redraw();
    } catch (err) { e.preventDefault(); $('dlgError').textContent = err.message; }
  });
  $('dialog').querySelector('form').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('ok').click(); } });

  // ---- begin
  for (const a of 'xyz') buildAxis(a);
  buildTree();
  try { await Promise.all(Object.values(titles).map(rows)); for (const a of 'xyz') await load(a, titles[a]); } catch (e) { $('status').textContent = 'The first data sets could not be loaded. Please try again.'; return; }
  say(); addHistory(); showAll(); drawMap();
  new ResizeObserver(() => { if (!wide.matches) $('legend').style.left = $('legend').style.top = $('legend').style.bottom = ''; showAll(); redraw(); }).observe($('app'));
})();
