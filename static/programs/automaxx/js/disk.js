// The pretend disk. Everything the visitor makes lives in here, and `save` keeps it in their own browser.
// A file's bytes are a string with one character per byte. Text on it uses the PC's own character set
// (code page 437), so the boxes drawn in the menus come out as they did in DOS.
window.MAXX = {};
(() => {
  const X = window.MAXX;
  const KEY = 'automaxx.setup';
  const HIGH = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0';
  const PLAIN = {'‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', '•': '*', '►': '\x10', '◄': '\x11'};
  const CLUSTER = 1024;
  const SIZE = {A: 360 * 1024, C: 2048 * 1024};

  class Oops extends Error {}
  X.Oops = Oops;
  const stop = (m) => { throw new Oops(m); };

  X.toText = (bytes) => bytes.replace(/\r\n?/g, '\n').replace(/\x1a$/, '').replace(/[\x80-\xff]/g, (c) => HIGH[c.charCodeAt(0) - 128]).replace(/\x10/g, '►').replace(/\x11/g, '◄');
  X.toBytes = (text) => text.replace(/\r\n?/g, '\n').replace(/\n/g, '\r\n').replace(/[^\x00-\x7f]/gu, (c) => {
    if (PLAIN[c]) return PLAIN[c];
    const i = HIGH.indexOf(c);
    return i < 0 ? '?' : String.fromCharCode(128 + i);
  });
  X.isText = (bytes) => !/[\x00-\x06\x0e\x0f\x12-\x19\x1c-\x1f]/.test(bytes.slice(0, 2000));

  const two = (n) => String(n).padStart(2, '0');
  X.now = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
  X.showDate = (t) => `${t.slice(5, 7)}-${t.slice(8, 10)}-${t.slice(2, 4)}`;
  X.showTime = (t) => { const h = +t.slice(11, 13); return `${String(h % 12 || 12).padStart(2)}:${t.slice(14, 16)}${h < 12 ? 'a' : 'p'}`; };
  X.commas = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

  // Names the way DOS had them: eight characters, a dot, three more.
  X.cleanName = (raw) => {
    const s = String(raw).trim().toUpperCase();
    const dot = s.lastIndexOf('.');
    const a = (dot > 0 ? s.slice(0, dot) : s).slice(0, 8), b = dot > 0 ? s.slice(dot + 1).slice(0, 3) : '';
    if (!a || /[^A-Z0-9!#$%&'()@^_`{}~-]/.test(a + b)) stop(`"${raw}" is not a name DOS allows. Use up to 8 letters or numbers, then a dot and up to 3 more.`);
    return b ? `${a}.${b}` : a;
  };
  X.fitName = (raw) => { // for files brought in from outside, which have long names
    const s = String(raw).toUpperCase().replace(/[^A-Z0-9._-]/g, '');
    const dot = s.lastIndexOf('.');
    const a = (dot > 0 ? s.slice(0, dot) : s).replace(/\./g, '').slice(0, 8) || 'FILE', b = dot > 0 ? s.slice(dot + 1).replace(/\W/g, '').slice(0, 3) : '';
    return b ? `${a}.${b}` : a;
  };
  X.split = (name) => { const i = name.lastIndexOf('.'); return i > 0 ? [name.slice(0, i), name.slice(i + 1)] : [name, '']; };
  X.matches = (mask, name) => {
    let m = mask.trim().toUpperCase();
    if (m === '*' || m === '') m = '*.*';
    const pad = (s, n) => { const i = s.indexOf('*'); return (i < 0 ? s.padEnd(n) : s.slice(0, i).padEnd(n, '?')).slice(0, n); };
    const [ma, mb] = m.startsWith('.') ? ['*', m.slice(1)] : X.split(m), [a, b] = X.split(name);
    const same = (p, s) => [...p].every((c, i) => c === '?' || c === s[i]);
    return same(pad(ma, 8), a.padEnd(8)) && same(pad(mb, 3), b.padEnd(3));
  };

  const D = X.disk = {state: null, saved: true, why: ''};
  const isDir = (n) => Array.isArray(n.c);
  D.isDir = isDir;
  D.drives = () => Object.keys(D.state.drives);
  D.live = (dir) => dir.c.filter((n) => !n.x);
  D.find = (dir, name) => dir.c.find((n) => !n.x && n.n === name);
  D.size = (n) => (isDir(n) ? 0 : n.b.length);
  const room = (n) => (isDir(n) ? CLUSTER + n.c.filter((k) => !k.x).reduce((s, k) => s + room(k), 0) : Math.ceil(n.b.length / CLUSTER) * CLUSTER);
  D.total = (d) => SIZE[d];
  D.free = (d) => Math.max(0, SIZE[d] - room(D.state.drives[d].root) + CLUSTER);

  // Turns what somebody typed into a drive and a list of directory names.
  D.parse = (path) => {
    let s = String(path).trim().replace(/\//g, '\\').toUpperCase();
    let drive = D.state.drive;
    if (/^[A-Z]:/.test(s)) { drive = s[0]; s = s.slice(2); }
    if (!D.state.drives[drive]) stop('Invalid drive specification');
    const parts = s.startsWith('\\') ? [] : [...D.state.cwd[drive]];
    for (const p of s.split('\\')) {
      if (p === '' || p === '.') continue;
      if (p === '..') parts.pop(); else parts.push(p);
    }
    return {drive, parts};
  };
  D.path = (drive, parts) => `${drive}:\\${parts.join('\\')}`;
  D.join = (drive, parts, name) => D.path(drive, [...parts, name]);
  D.dir = (drive, parts) => {
    let at = D.state.drives[drive].root;
    for (const p of parts) { at = D.find(at, p); if (!at || !isDir(at)) return null; }
    return at;
  };
  // The directory, name and node (if there is one) at a path.
  D.get = (path) => {
    const {drive, parts} = D.parse(path);
    if (!parts.length) return {drive, parts, up: null, dir: null, name: '', node: D.state.drives[drive].root};
    const up = parts.slice(0, -1), name = parts[parts.length - 1], dir = D.dir(drive, up);
    return {drive, parts, up, dir, name, node: dir && D.find(dir, name)};
  };
  D.here = () => ({drive: D.state.drive, parts: D.state.cwd[D.state.drive]});
  D.read = (path) => { const g = D.get(path); if (!g.node || isDir(g.node)) stop(`File not found: ${String(path).toUpperCase()}`); return g.node.b; };
  D.go = (drive, parts) => {
    if (!D.state.drives[drive]) stop('Invalid drive specification');
    if (!D.dir(drive, parts)) stop('Invalid directory');
    D.state.drive = drive; D.state.cwd[drive] = [...parts]; D.save();
  };

  const mayChange = (n) => { if (/R/.test(n.a || '')) stop(`${n.n} is read-only. Change its attribute first (U).`); };
  const fits = (drive, extra) => { if (extra > D.free(drive)) stop('Insufficient disk space'); };

  D.write = (path, bytes, more = {}) => {
    const g = D.get(path);
    if (!g.dir) stop('Path not found');
    const name = X.cleanName(g.name);
    if (g.node && isDir(g.node)) stop(`${name} is a directory`);
    if (g.node) mayChange(g.node);
    fits(g.drive, Math.ceil(bytes.length / CLUSTER) * CLUSTER - (g.node ? room(g.node) : 0));
    const node = g.node || {n: name};
    Object.assign(node, {b: bytes, t: X.now()}, more);
    if (!g.node) g.dir.c.push(node);
    D.save();
    return node;
  };
  D.mkdir = (path) => {
    const g = D.get(path);
    if (!g.dir) stop('Path not found');
    const name = X.cleanName(g.name);
    if (D.find(g.dir, name)) stop(`There is already something called ${name} here.`);
    fits(g.drive, CLUSTER);
    g.dir.c.push({n: name, t: X.now(), c: []});
    D.save();
  };
  D.rmdir = (path) => {
    const g = D.get(path);
    if (!g.node || !isDir(g.node)) stop('Invalid path, or not a directory');
    if (!g.dir) stop('The root directory has to stay.');
    if (D.live(g.node).length) stop('A directory has to be empty before it can be removed.');
    const cwd = D.state.cwd[g.drive];
    if (g.parts.every((p, i) => cwd[i] === p)) stop('You are in that directory. Change to another one first.');
    g.node.x = 1; D.save();
  };
  D.rename = (path, to) => {
    const g = D.get(path);
    if (!g.node || !g.dir) stop('File not found');
    const name = X.cleanName(to);
    if (name === g.node.n) return name;
    if (D.find(g.dir, name)) stop(`There is already something called ${name} here.`);
    if (!isDir(g.node)) mayChange(g.node);
    const at = g.parts.length - 1, cwd = D.state.cwd[g.drive];
    if (isDir(g.node) && g.parts.every((p, i) => cwd[i] === p)) cwd[at] = name;
    g.node.n = name; D.save();
    return name;
  };
  // Copies one file. Gives back false when `protect` kept a file of the same name from being overwritten.
  D.copy = (from, toPath, protect) => {
    const a = D.get(from);
    if (!a.node || isDir(a.node)) stop(`File not found: ${from}`);
    const b = D.get(toPath);
    if (b.node === a.node) stop('A file cannot be copied onto itself');
    if (b.node && protect) return false;
    D.write(toPath, a.node.b, {t: a.node.t, a: a.node.a, r: a.node.r});
    return true;
  };
  D.move = (from, toPath) => {
    const a = D.get(from), b = D.get(toPath);
    if (!a.node || isDir(a.node)) stop(`File not found: ${from}`);
    if (/[SH]/.test(a.node.a || '')) stop(`${a.node.n} is a system or hidden file, and those can't be moved.`);
    if (!b.dir) stop('Path not found');
    if (a.dir === b.dir) stop('It is already there.');
    const old = D.find(b.dir, X.cleanName(b.name));
    if (old && isDir(old)) stop(`${old.n} is a directory there.`);
    if (old) mayChange(old);
    if (a.drive !== b.drive) fits(b.drive, room(a.node) - (old ? room(old) : 0));
    if (old) old.x = 1;
    a.dir.c.splice(a.dir.c.indexOf(a.node), 1);
    b.dir.c.push(a.node);
    D.save();
  };
  D.erase = (dir, node, wipe) => {
    mayChange(node);
    if (wipe) dir.c.splice(dir.c.indexOf(node), 1); else { node.x = 1; dir.c.push(...dir.c.splice(dir.c.indexOf(node), 1)); }
    const gone = dir.c.filter((n) => n.x); // keep the last thirty, as a busy disk would
    if (gone.length > 30) dir.c.splice(dir.c.indexOf(gone[0]), 1);
    D.save();
  };
  D.erased = (dir) => dir.c.filter((n) => n.x);
  D.unerase = (drive, dir, node) => {
    if (D.find(dir, node.n)) stop(`There is a new ${node.n} here now. Rename that one first.`);
    fits(drive, room(node));
    delete node.x; D.save();
  };
  // Every directory on a drive, top to bottom, with the lines that draw the tree.
  D.tree = (drive) => {
    const out = [{parts: [], name: `${drive}:\\`, lines: '', level: 1}];
    const walk = (dir, parts, lead) => {
      const kids = D.live(dir).filter(isDir).sort((a, b) => (a.n < b.n ? -1 : 1));
      kids.forEach((k, i) => {
        const last = i === kids.length - 1, p = [...parts, k.n];
        out.push({parts: p, name: k.n, lines: `${lead}${last ? '└──' : '├──'}`, level: p.length + 1});
        walk(k, p, `${lead}${last ? '   ' : '│  '}`);
      });
    };
    walk(D.state.drives[drive].root, [], '');
    return out;
  };
  D.walk = (drive, each) => { for (const d of D.tree(drive)) { const dir = D.dir(drive, d.parts); D.live(dir).forEach((n) => each(n, d.parts)); } };

  // Keeping it in the browser. With storage blocked or full the page goes on working and says it can't save.
  let wait;
  D.save = () => { clearTimeout(wait); wait = setTimeout(D.saveNow, 120); };
  D.saveNow = () => {
    clearTimeout(wait); wait = null;
    const was = D.saved;
    try { localStorage.setItem(KEY, JSON.stringify(D.state)); D.saved = true; D.why = ''; }
    catch (e) { D.saved = false; D.why = /quota/i.test(e?.name || '') ? 'the space this browser gives the page is full' : 'this browser doesn\'t let the page keep anything'; }
    if (was !== D.saved) X.savedChanged?.();
  };
  D.flush = () => { if (wait) D.saveNow(); };
  D.load = () => {
    try { const s = localStorage.getItem(KEY); if (s) { D.state = D.check(JSON.parse(s)); return true; } } catch { /* blocked, or not ours: start fresh */ }
    return false;
  };
  D.forget = () => { try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ } };
  D.KEY = KEY;

  // Takes in a setup from storage or from a file somebody chose, keeping only what has the right shape.
  D.check = (s) => {
    if (!s || typeof s !== 'object' || !s.drives?.C?.root) stop('That is not an AUTOMAXX setup.');
    let count = 0;
    const text = (v, n) => (typeof v === 'string' ? v.slice(0, n) : undefined);
    const node = (n, depth) => {
      if (!n || typeof n !== 'object' || depth > 20 || ++count > 5000) stop('That setup is damaged.');
      const o = {n: depth ? X.cleanName(n.n) : '', t: /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(n.t) ? n.t : X.now()};
      if (Array.isArray(n.c)) o.c = n.c.map((k) => node(k, depth + 1));
      else if (typeof n.b === 'string' && !/[^\x00-\xff]/.test(n.b)) o.b = n.b;
      else stop('That setup is damaged.');
      if (n.a) o.a = [...'RHSA'].filter((c) => String(n.a).includes(c)).join('');
      if (n.x) o.x = 1;
      if (n.r) o.r = text(n.r, 20);
      if (n.w) o.w = text(n.w, 60);
      return o;
    };
    const out = {v: s.v === 2 ? 2 : 1, drives: {}, cwd: {}, drive: 'C', look: {}};
    for (const d of ['A', 'C']) {
      const from = s.drives[d] || {root: {c: []}};
      out.drives[d] = {label: text(from.label, 11) || '', root: node({...from.root, c: from.root?.c || []}, 0)};
      out.cwd[d] = Array.isArray(s.cwd?.[d]) ? s.cwd[d].map(String) : [];
    }
    if (s.drive === 'A') out.drive = 'A';
    if (out.v === 2) for (const [k, v] of Object.entries(s.look || {})) if (/^\w{1,12}$/.test(k) && /^(\d{1,2}|bw)$/.test(v)) out.look[k] = v;
    const was = D.state; D.state = out;
    for (const d of ['A', 'C']) if (!D.dir(d, out.cwd[d])) out.cwd[d] = [];
    D.state = was;
    return out;
  };
})();
