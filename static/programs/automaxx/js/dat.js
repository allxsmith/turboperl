// Reads and writes the menu file, AUTOMAXX.DAT, in the format of the 3.41 manual (pages 8 and 9):
// the first character of each line says what the line is for.
(() => {
  const X = window.MAXX, D = X.disk;
  const MOST = {menus: 50, options: 8, name: 50, line: 128};
  X.MOST = MOST;
  const SEAL = 'AMAXX\x1a'; // how a menu file scrambled by ENCRYPT starts

  X.scramble = (bytes, key) => { // the same key twice gives back what you started with
    let s = 2166136261;
    for (const c of key) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0;
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      out += String.fromCharCode(bytes.charCodeAt(i) ^ ((t ^ (t >>> 14)) & 255));
    }
    return out;
  };
  X.seal = (bytes) => SEAL + X.scramble(bytes, SEAL);
  X.sealed = (bytes) => bytes.startsWith(SEAL);
  X.readDat = (path) => { const b = D.read(path); return X.toText(X.sealed(b) ? X.scramble(b.slice(SEAL.length), SEAL) : b); };

  // One file. Comments and the ^ and $ lines stay where they were, so the menu form can write the file back.
  X.parseDat = (text) => {
    const file = {head: [], menus: [], problems: []};
    let menu = null, option = null;
    let over = false; // a # ends the file, as in his SAMPLE.DAT
    text.split('\n').forEach((raw, i) => {
      if (over || raw.trim()[0] === '#') { over = true; return; }
      const line = raw.trim(), k = line[0], v = '+;!^'.includes(k) ? line.slice(1).trimEnd() : line.slice(1).trim();
      if (!line) return;
      const bad = (m) => file.problems.push(`Line ${i + 1}: ${m}`);
      if (k === '%') {
        if (v.length > MOST.name) bad(`a title can have ${MOST.name} characters.`);
        file.menus.push(menu = {title: v.slice(0, MOST.name), notes: [], options: []}); option = null;
        if (file.menus.length === MOST.menus + 1) bad(`there can be ${MOST.menus} menus. The rest are left out.`);
      } else if (k === '*') {
        if (!menu) return bad('an option has to come after a menu title (%).');
        if (v.length > MOST.name) bad(`an option can have ${MOST.name} characters.`);
        menu.options.push(option = {name: v.slice(0, MOST.name), steps: []});
        if (menu.options.length === MOST.options + 1) bad(`"${menu.title}" has more than ${MOST.options} options. The rest are left out.`);
      } else if (';^$'.includes(k)) (option ? option.steps : menu ? menu.notes : file.head).push({k, v});
      else if ('+>?@&!'.includes(k)) {
        if (!option) return bad(`"${line.slice(0, 20)}" has to come after an option (*).`);
        if (k === '@' && !v.split(/\s+/).every((t) => /^@?([01]?\d|2[0-3]):[0-5]\d$/.test(t))) bad('a time looks like @13:15.');
        if (v.length > MOST.line) bad(`a command can have ${MOST.line} characters.`);
        option.steps.push({k, v});
      } else bad(`"${line.slice(0, 20)}" doesn't start with one of % * + > ? @ & $ ^ ! ;`);
    });
    return file;
  };
  X.writeDat = (file) => {
    const lines = file.head.map((s) => s.k + s.v);
    for (const m of file.menus) {
      lines.push('', `%${m.title}`, ...m.notes.map((s) => s.k + s.v));
      for (const o of m.options) lines.push(`  *${o.name}`, ...o.steps.map((s) => (';^$'.includes(s.k) ? '' : '      ') + s.k + s.v));
    }
    return `${lines.join('\n').trim()}\n`;
  };

  // Everything the menu screen needs, with the files named on $ lines read in as well.
  X.loadMenus = (path) => {
    const all = {menus: [], macros: {}, problems: []}, seen = new Set();
    const load = (p) => {
      const at = D.get(p), full = D.path(at.drive, at.parts);
      if (seen.has(full)) return;
      seen.add(full);
      let file;
      try { file = X.parseDat(X.readDat(p)); } catch (e) { all.problems.push(e.message); return; }
      all.problems.push(...file.problems.map((m) => (seen.size > 1 ? `${at.name}, ${m}` : m)));
      const extra = (steps) => steps.forEach((s) => {
        if (s.k === '$') load(s.v);
        if (s.k !== '^') return;
        const m = /^\s*([A-Za-z])\s*"(.*)"\s*$/.exec(s.v);
        if (m) { if (m[2]) all.macros[m[1].toUpperCase()] ??= m[2]; } else all.problems.push(`A macro looks like ^A "keys", not ^${s.v}`);
      });
      extra(file.head);
      for (const m of file.menus) {
        all.menus.push({title: m.title, options: m.options.slice(0, MOST.options)});
        extra(m.notes); m.options.forEach((o) => extra(o.steps));
      }
    };
    load(path);
    all.menus.length = Math.min(all.menus.length, MOST.menus);
    all.files = [...seen];
    const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
    for (const m of all.menus) for (const o of m.options) for (const s of o.steps) {
      if (s.k === '>' && !all.menus.some((x) => same(x.title, s.v))) all.problems.push(`"${o.name}" goes to a menu called "${s.v}", and there isn't one.`);
    }
    all.find = (title) => all.menus.findIndex((x) => same(x.title, title));
    return all;
  };

  // The switches on the "automaxx" line of MENU.BAT (manual, pages 18 to 21).
  X.readConfig = () => {
    const c = {color: true, erase: true, files: true, menu: true, quit: true, clock: true, dos: true, log: false, secure: false,
      macro: '', attr: 7, buffer: 10, blank: 3, sort: 'spnaseag', dat: 'C:\\MAXX\\AUTOMAXX.DAT', view: '', edit: ''};
    let line = '';
    try { line = X.toText(D.read('C:\\MAXX\\MENU.BAT')).split('\n').find((l) => /^\s*automaxx\b/i.test(l)) || ''; } catch { /* no MENU.BAT: the defaults */ }
    const off = {c: 'color', d: 'erase', f: 'files', m: 'menu', q: 'quit', t: 'clock', x: 'dos'};
    for (const w of line.trim().split(/\s+/).slice(1)) {
      const s = w.toLowerCase(), [k, v] = [s[0], w.slice(2)];
      if (/^[cdfmqtx]-$/.test(s)) c[off[k]] = false;
      else if (s === 'l') c.log = true;
      else if (s === 'z') c.secure = true;
      else if (k === '!') c.macro = w.slice(1);
      else if (s[1] === '=' && v) {
        if (k === 'a' && /^[0-7]$/.test(v)) c.attr = +v;
        if (k === 'b' && +v >= 1 && +v <= 63) c.buffer = +v;
        if (k === 's' && +v >= 1 && +v <= 60) c.blank = +v;
        if (k === 't') c.sort = v.toLowerCase();
        if (k === 'm') c.dat = v;
        if (k === 'v') c.view = v;
        if (k === 'w') c.edit = v;
      }
    }
    return c;
  };
  X.writeConfig = (c) => {
    const w = ['automaxx', '%1'];
    if (!c.color) w.push('c-'); if (!c.erase) w.push('d-'); if (!c.files) w.push('f-'); if (!c.menu) w.push('m-');
    if (!c.quit) w.push('q-'); if (!c.clock) w.push('t-'); if (!c.dos) w.push('x-'); if (c.log) w.push('l'); if (c.secure) w.push('z');
    if (c.attr !== 7) w.push(`a=${c.attr}`); if (c.buffer !== 10) w.push(`b=${c.buffer}`);
    if (c.dat.toUpperCase() !== 'C:\\MAXX\\AUTOMAXX.DAT') w.push(`m=${c.dat}`);
    if (c.view) w.push(`v=${c.view}`); if (c.edit) w.push(`w=${c.edit}`);
    w.push(`t=${c.sort}`, `s=${c.blank}`);
    if (c.macro) w.push(`!${c.macro}`);
    D.write('C:\\MAXX\\MENU.BAT', X.toBytes(`echo off\n${w.join(' ')}\nautotemp\n`));
  };
})();
