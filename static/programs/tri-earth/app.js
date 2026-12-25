// A map for the Google Earth files turboperl made in 2006. It opens his own .kmz files, as he left them.
'use strict';
(async function () {
  const $ = id => document.getElementById(id), map = $('map'), g = map.getContext('2d'), rad = Math.PI / 180;

  // ---- a .kmz is a zip with one .kml in it
  async function kml(name) {
    const r = await fetch('kmz/' + name + '.kmz');
    if (!r.ok) throw new Error(name);
    const buf = await r.arrayBuffer(), v = new DataView(buf);
    let p = buf.byteLength - 22;
    while (v.getUint32(p, true) !== 0x06054b50) --p;
    let n = v.getUint16(p + 10, true);
    p = v.getUint32(p + 16, true);
    for (; n--;) {
      const size = v.getUint32(p + 20, true), len = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
      if (/\.kml$/i.test(new TextDecoder().decode(new Uint8Array(buf, p + 46, len)))) {
        const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), body = new Blob([new Uint8Array(buf, from, size)]);
        return new Response(v.getUint16(p + 10, true) ? body.stream().pipeThrough(new DecompressionStream('deflate-raw')) : body).text();
      }
      p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    throw new Error(name);
  }

  // ---- longitude and latitude to meters, the way he liked it in 2012: Albers
  let lon0 = -96, n0, C, r0;
  function center(lon, lat) {
    const far = lat < 20 || lat > 52, a = (far ? lat - 4 : 29.5) * rad, b = (far ? lat + 4 : 45.5) * rad;
    lon0 = lon; n0 = (Math.sin(a) + Math.sin(b)) / 2; C = Math.cos(a) ** 2 + 2 * n0 * Math.sin(a);
    r0 = 6371000 * Math.sqrt(C - 2 * n0 * Math.sin((far ? lat : 37.5) * rad)) / n0;
  }
  function xy(lon, lat) {
    let d = lon - lon0; if (d > 180) d -= 360; if (d < -180) d += 360;
    const r = 6371000 * Math.sqrt(Math.max(0, C - 2 * n0 * Math.sin(lat * rad))) / n0, t = n0 * d * rad;
    return [r * Math.sin(t), r0 - r * Math.cos(t)];
  }

  const STATES = 'AL Alabama,AK Alaska,AS American Samoa,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,GU Guam,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,MP Northern Mariana Islands,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,PR Puerto Rico,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VI Virgin Islands,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').map(s => [s.slice(0, 2), s.slice(3)]);
  const stateName = new Map(STATES);
  const box = document.createElement('textarea'), plain = s => { box.innerHTML = s; return box.value.trim(); };
  function readPoints(text) {
    const list = [], one = /<Placemark[^>]*>([\s\S]*?)<\/Placemark>/g;
    for (let m; (m = one.exec(text));) {
      const at = /<coordinates>\s*([-\d.]+),([-\d.]+),?([-\d.]*)/.exec(m[1]);
      if (at) list.push({lon: +at[1], lat: +at[2], h: +at[3] || 0, raw: m[1], st: (/, ([A-Z]{2}) \d/.exec(m[1]) || [])[1]});
    }
    return list;
  }
  // his balloon, without the links: the pages they went to are gone
  function lines(p) {
    const d = (/<description>([\s\S]*?)<\/description>/.exec(p.raw) || [, ''])[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<a [\s\S]*?<\/a>/g, '');
    const out = d.split(/<br\s*\/?>|<\/div>/i).map(s => plain(s.replace(/<[^>]*>/g, ''))).filter(Boolean);
    return layer === 'TRI_Carcinogens' ? out : [plain((/<name>([\s\S]*?)<\/name>/.exec(p.raw) || [, ''])[1]), ...out];
  }

  // ---- what is on the map
  let layer = '', points = [], states = [], picked = null, view = {x: 0, y: 0, s: 1}, tilt = 0, turn = 0;
  const cache = {};
  function project() {
    for (const p of points) [p.x, p.y] = xy(p.lon, p.lat);
    for (const s of states) { s.p = []; for (let i = 0; i < s[2].length; i += 2) s.p.push(...xy(s[2][i], s[2][i + 1])); }
  }
  const size = () => ({w: map.clientWidth, h: map.clientHeight});
  const px = (x, y, h = 0) => { const {w, h: H} = size(); return [w / 2 + (x - view.x) * view.s, H / 2 - ((y - view.y) * Math.cos(tilt) + h * Math.sin(tilt)) * view.s]; };
  let waiting = false;
  const redraw = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  function draw() {
    waiting = false;
    const {w, h} = size(), dpr = Math.min(devicePixelRatio || 1, 3);
    if (!w || !h || !layer) return;
    if (map.width !== Math.round(w * dpr) || map.height !== Math.round(h * dpr)) { map.width = Math.round(w * dpr); map.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#cfdfec'; g.fillRect(0, 0, w, h);
    const outline = (s, up) => { g.beginPath(); for (let i = 0; i < s.p.length; i += 2) { const [a, b] = px(s.p[i], s.p[i + 1], up); i ? g.lineTo(a, b) : g.moveTo(a, b); } g.closePath(); };
    g.lineJoin = 'round'; g.lineWidth = 1;
    for (const s of states) { outline(s, 0); g.fillStyle = '#f6f3e8'; g.fill(); g.strokeStyle = '#777'; g.stroke(); }
    if (layer === 'TRI_US3D') {
      const paint = {r: '255,0,0', b: '0,0,255', g: '0,255,0'};
      const north = states.map(s => { let m = -1e12; for (let i = 1; i < s.p.length; i += 2) m = Math.max(m, s.p[i]); return [m, s]; }).sort((a, b) => b[0] - a[0]);
      for (const [, s] of north) {
        const c = paint[s[1]];
        // walls that face us, then the top
        g.fillStyle = `rgba(${c},.28)`; g.strokeStyle = `rgba(${c},.35)`; g.beginPath();
        for (let i = 0; i + 3 < s.p.length; i += 2) {
          const [a, b] = px(s.p[i], s.p[i + 1]), [d, e] = px(s.p[i + 2], s.p[i + 3]), up = s[0] * Math.sin(tilt) * view.s;
          g.moveTo(a, b); g.lineTo(d, e); g.lineTo(d, e - up); g.lineTo(a, b - up); g.closePath();
        }
        g.fill('nonzero');
        outline(s, s[0]); g.fillStyle = `rgba(${c},.49)`; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
      }
    }
    const small = w < 600, r = Math.max(small ? 1.2 : 2, Math.min(7, (small ? .9 : 1.4) + 4000 * view.s * (points.length > 5000 ? 1 : 2.5)));
    for (const p of points) {
      const [a, b] = px(p.x, p.y, p.h);
      if (a < -9 || b < -9 || a > w + 9 || b > h + 900) continue;
      if (tilt && p.h) { const [c, d] = px(p.x, p.y); g.beginPath(); g.moveTo(c, d); g.lineTo(a, b); g.strokeStyle = '#7a1010'; g.lineWidth = 1; g.stroke(); }
      g.beginPath(); g.arc(a, b, r, 0, 7); g.fillStyle = '#d01818'; g.fill();
      if (r > 3) { g.lineWidth = 1; g.strokeStyle = '#fff'; g.stroke(); }
    }
    if (picked) {
      const [a, b] = px(picked.x, picked.y, picked.h);
      g.beginPath(); g.arc(a, b, r + 3, 0, 7); g.fillStyle = '#ffff55'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke();
      const c = $('card'), W = c.offsetWidth, H = c.offsetHeight;
      c.style.left = Math.max(8, Math.min(w - W - 8, a - W / 2)) + 'px';
      c.style.top = Math.max(8, Math.min(h - H - 8, b - H - 16 > 8 ? b - H - 16 : b + 16)) + 'px';
    }
  }

  // ---- where to look
  function fit(list, extra = 1.12) {
    let a = 1e12, b = -1e12, c = 1e12, d = -1e12;
    for (const [x, y, z] of list) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y * Math.cos(tilt)); d = Math.max(d, y * Math.cos(tilt) + z * Math.sin(tilt)); }
    const {w, h} = size();
    view = {x: (a + b) / 2, y: (c + d) / 2 / Math.cos(tilt), s: Math.min(w / Math.max(b - a, 30000), h / Math.max(d - c, 30000)) / extra};
  }
  const corners = s => { const r = []; for (let i = 0; i < s.p.length; i += 2) r.push([s.p[i], s.p[i + 1], layer === 'TRI_US3D' ? s[0] : 0]); return r; };
  function go() {
    const place = $('place').value, here = place ? points.filter(p => p.st === place) : points;
    pick(null);
    if (place && !here.length) { status(`No facilities in ${stateName.get(place)} in this file.`); return; }
    if (place) {
      const m = here.map(p => p.lon).sort((a, b) => a - b), k = here.map(p => p.lat).sort((a, b) => a - b);
      center(['AK', 'HI', 'GU', 'MP', 'AS', 'PR', 'VI'].includes(place) ? m[m.length >> 1] : -96, k[k.length >> 1]);
      project();
      // leave out the odd one that sits far from the rest
      const near = here.filter(p => Math.abs(p.lon - m[m.length >> 1]) < 25 && Math.abs(p.lat - k[k.length >> 1]) < 15);
      fit(near.map(p => [p.x, p.y, p.h]), 1.25);
    } else {
      center(-96, 37.5); project();
      if (layer === 'TRI_AZ3D') fit(points.map(p => [p.x, p.y, p.h]), 1.2);
      else fit(states.filter(s => s[2][0] > -126 && s[2][1] > 24 && s[2][1] < 50).flatMap(corners), 1.06);
    }
    status(points.length ? `${here.length.toLocaleString('en-US')} facilities${place ? ' in ' + stateName.get(place) : ''}, 2004. Press a dot to read about it.` : 'Taller means more pounds. Drag to move, + and − to zoom.');
    redraw();
  }
  const status = s => { $('status').textContent = s; };

  // ---- a facility
  let around = [], turnAt = 0;
  function pick(p, more = '') {
    picked = p; $('card').hidden = !p;
    if (p) $('text').replaceChildren(...lines(p).map((t, i) => { const e = document.createElement('p'); if (!i) { const b = document.createElement('b'); b.textContent = t; e.append(b); } else e.textContent = t; return e; }), ...(more ? [Object.assign(document.createElement('p'), {textContent: more})] : []));
    redraw();
  }
  const nearest = (x, y, reach) => points.map(p => { const [a, b] = px(p.x, p.y, p.h); return [Math.hypot(a - x, b - y), p]; }).filter(q => q[0] <= reach).sort((a, b) => a[0] - b[0]);
  function tap(x, y, reach) {
    const near = nearest(x, y, reach);
    if (!near.length) return pick(null);
    const close = near.filter(q => q[0] <= near[0][0] + 5).map(q => q[1]);
    if (picked && close.includes(picked)) turnAt = (around.indexOf(picked) + 1) % around.length; else { around = close.slice(0, 40); turnAt = 0; }
    pick(around[turnAt], around.length > 1 ? `${turnAt + 1} of ${around.length} here. Press the spot again for the next one.` : '');
  }
  $('close').onclick = () => { pick(null); map.focus(); };

  // ---- hands on the map
  const zoomBy = (f, x = size().w / 2, y = size().h / 2) => {
    const s = Math.max(2e-5, Math.min(.05, view.s * f)), k = 1 / view.s - 1 / s, {w, h} = size();
    view.x += (x - w / 2) * k; view.y -= (y - h / 2) * k / Math.cos(tilt); view.s = s; redraw();
  };
  const fingers = new Map(); let moved = 0;
  const where = e => { const r = map.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  map.addEventListener('pointerdown', e => { if (!fingers.size) moved = 0; fingers.set(e.pointerId, where(e)); map.setPointerCapture(e.pointerId); });
  map.addEventListener('pointermove', e => {
    const now = where(e), was = fingers.get(e.pointerId);
    if (!was) { if (e.pointerType === 'mouse' && points.length) map.classList.toggle('over', nearest(...now, 9).length > 0); return; }
    if (fingers.size === 2) {
      const other = [...fingers].find(([id]) => id !== e.pointerId)[1], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoomBy(d(now, other) / Math.max(1, d(was, other)), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
      moved = 99;
    } else {
      moved += Math.abs(now[0] - was[0]) + Math.abs(now[1] - was[1]);
      if (moved < 6) return;
      view.x -= (now[0] - was[0]) / view.s; view.y += (now[1] - was[1]) / view.s / Math.cos(tilt); redraw();
    }
    fingers.set(e.pointerId, now);
  });
  map.addEventListener('pointerup', e => { if (fingers.delete(e.pointerId) && moved < 6) tap(...where(e), e.pointerType === 'mouse' ? 9 : 24); });
  map.addEventListener('pointercancel', e => fingers.delete(e.pointerId));
  map.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), ...where(e)); }, {passive: false});
  map.addEventListener('keydown', e => {
    const step = 60 / view.s, k = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step]}[e.key];
    if (k) { view.x += k[0]; view.y += k[1]; redraw(); } else if (e.key === '+' || e.key === '=') zoomBy(1.5); else if (e.key === '-') zoomBy(1 / 1.5); else if (e.key === 'Enter') tap(size().w / 2, size().h / 2, 60); else if (e.key === 'Escape') pick(null); else return;
    e.preventDefault();
  });
  $('in').onclick = () => zoomBy(1.7); $('out').onclick = () => zoomBy(1 / 1.7);

  // ---- open one of his files
  async function open() {
    const mine = ++turn, name = $('layer').value;
    pick(null); status('Opening his file ' + name + '.kmz');
    try { if (!cache[name]) cache[name] = name === 'TRI_US3D' ? [] : readPoints(await kml(name)); } catch (e) { if (mine === turn) status('That file could not be opened. Please try again.'); return; }
    if (mine !== turn) return;
    layer = name; points = cache[name];
    tilt = /3D$/.test(name) ? 45 * rad : 0;
    $('title').textContent = name === 'TRI_US3D' ? 'Pounds of Toxic Chemicals Released in 2004' : name === 'TRI_AZ3D' ? 'Each dot stands as high as the pounds it reported' : '';
    if (tilt) $('place').value = '';
    $('place').disabled = !!tilt;
    go();
  }
  $('place').append(new Option('The lower 48', ''), ...STATES.map(([k, v]) => new Option(v, k)));
  $('layer').onchange = open; $('place').onchange = go;
  new ResizeObserver(() => redraw()).observe(map);
  try { states = await fetch('states.json').then(r => r.json()); } catch (e) { status('The map could not be loaded. Please try again.'); return; }
  open();
})();
