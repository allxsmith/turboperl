// The rest of the box: calculator, calendar, hex editor, printing, encryption, ZIP files, notes on files,
// system information, and the dark screen with its clock.
(() => {
  const X = window.MAXX, D = X.disk, {h} = X;
  const stop = (m) => { throw new X.Oops(m); };

  // ---- calculator: it works at once, without waiting for the rest of the sum, so 2 + 3 * 4 is 20 ----
  X.calculator = () => new Promise((done) => {
    if (X.stack.some((x) => x.title === 'Calculator')) { done(); return; }
    let lines = [], typed = null, val = 0, acc = 0, op = null, given = false, mem = 0, decs = 3, wait = '';
    const face = h('output', {class: 'face', tabindex: 0, 'data-focus': true, 'aria-label': 'Display'}), store = h('output', {'aria-label': 'Memory'});
    const show = (n) => (!Number.isFinite(n) ? 'Error' : Math.abs(n) >= 1e13 ? n.toExponential(Math.min(decs, 9)) : n.toFixed(decs));
    const DO = {'+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '^': (a, b) => a ** b};
    const F = [[['√', '√', Math.sqrt], ['sqr', 'SQR', (x) => x * x]], [['±', '±', (x) => -x], ['1/x', '1/X', (x) => 1 / x]], [['exp', 'EXP', Math.exp], ['ln', 'LN', Math.log]], [['sin', 'SIN', Math.sin], ['cos', 'COS', Math.cos]], [['10^x', '10^X', (x) => 10 ** x], ['log', 'LOG', Math.log10]], [['π', 'PI', () => Math.PI], ['atn', 'ATN', Math.atan]]];
    const now = () => (typed === null ? val : +typed || 0);
    const put = (n, tag = '', fresh = true) => { val = n; typed = null; const t = [show(n), tag]; if (fresh || !lines.length) lines.push(t); else lines[lines.length - 1] = t; };
    const paint = () => {
      const all = lines.length ? lines : [[show(0), '']];
      if (typed !== null) all[all.length - 1] = [typed || '0', ''];
      face.textContent = ['', '', '', ...all.map(([n, t]) => `${n}  ${t.padEnd(4)}`)].slice(-4).join('\n'); store.textContent = show(mem);
    };
    const sum = (k) => { const v = now(); if (op && given) { put(v, '', false); put(DO[op](acc, v), k); } else put(v, k, false); acc = val; op = k === '=' ? null : k; given = false; };
    const memory = (k) => { if (k === 'R') { put(mem); given = true; } else if (k === 'S') { const v = now(); put(mem); mem = v; given = true; } else if (k === 'C') mem = 0; else mem = DO[k](mem, now()); };
    const say = () => X.say(wait === 'M' ? 'Memory: + - * / <R>ecall <S>wap <C>lear' : wait === 'D' ? 'Decimals: 0 to 9' : v.help);
    const press = (k) => {
      if (wait === 'M') { wait = ''; if (/^[-+*/RSC]$/.test(k)) memory(k); }
      else if (wait === 'D') { wait = ''; if (/^\d$/.test(k)) { decs = +k; const n = now(); put(n, '', false); } }
      else if (/^[\d.]$/.test(k)) {
        if (typed === null) { if (given || lines.at(-1)?.[1]) lines.push(['', '']); typed = ''; given = true; }
        if (!(k === '.' && typed.includes('.')) && typed.replace('.', '').length < 13) typed = typed === '0' && k !== '.' ? k : typed + k;
        if (typed === '.') typed = '0.';
      }
      else if (DO[k] || k === '=') sum(k);
      else if (/^F[1-6]s?$/.test(k)) { const [, tag, f] = F[k[1] - 1][k[2] ? 1 : 0], n = now(); if (typed !== null) put(n, '', false); put(f(n), tag); given = true; }
      else if (k === 'CE') { if (given) { put(0, '', false); } } else if (k === 'C') { lines = []; typed = null; val = acc = 0; op = null; given = false; }
      else if (k === '←') { if (typed !== null) typed = typed.slice(0, -1); } else wait = k;
      if (!Number.isFinite(val)) { op = null; given = false; }
      paint(); say();
    };
    const say2 = {'^': 'to the power of', '*': 'times', '/': 'divide by', '-': 'minus', '+': 'plus', '=': 'equals', D: 'number of decimals', C: 'clear', CE: 'clear entry', '←': 'backspace', M: 'memory', '.': 'point', '√': 'square root', sqr: 'squared', '±': 'plus or minus', '1/x': 'one over', 'π': 'pi', atn: 'arc tangent'};
    const key = (k, label = k, c, f = () => press(k)) => h('button', {type: 'button', 'aria-label': say2[label], class: c, tabindex: -1, onclick: () => { f(); face.focus(); }}, label);
    const M = (k, name) => h('button', {type: 'button', 'aria-label': `memory ${name}`, tabindex: -1, onclick: () => { wait = ''; memory(k); paint(); say(); face.focus(); }}, k);
    const part = (title, ...kids) => h('div', null, h('h3', null, h('span', null, title)), ...kids);
    const v = {title: 'Calculator', el: h('section', {class: 'calc', role: 'dialog', 'aria-label': 'Calculator'}, h('div', null, face, h('div', {class: 'parts'},
      h('div', null, part('Functions', h('div', {class: 'fn'}, F.map(([a, b], i) => [h('span', null, `F${i + 1}`), key(`F${i + 1}`, a[0]), key(`F${i + 1}s`, b[0])]))), part('Memory', h('div', {class: 'mem'}, key('M'), M('R', 'recall'), M('S', 'swap'), M('C', 'clear'), M('+', 'plus'), M('-', 'minus'), M('*', 'times'), M('/', 'divide by'), store))),
      part('Numeric', h('div', {class: 'pad'}, [...'^789*=456-/123'].map((k) => key(k)), key('+', '+', 'plus'), key('0', '0', 'zero'), key('.', '.', 'zero'), key('D'), key('C'), key('CE'), key('←', '←', 'zero')))))),
      help: '<M>em: <R>ec <S>wap <C>lr   Register: <D>ecs <C>lr <E>ntry', buttons: [X.back('Exit')], closed: done,
      keys: (k, e) => {
        if (k === 'Escape') { if (wait) { wait = ''; say(); } else X.close(v); return true; }
        const m = {Enter: '=', Backspace: '←', Delete: 'C', ',': '.', e: 'CE', E: 'CE'}[k] || (/^F[1-6]$/.test(k) ? k + (e?.shiftKey ? 's' : '') : k.length === 1 ? k.toUpperCase() : k);
        if (!(/^[\d.+\-*/^=MDC←]$|^CE$|^F[1-6]s?$/.test(m) || (wait === 'M' && /^[RS]$/.test(m)))) return false;
        press(m); return true;
      }};
    paint(); X.open(v);
  });

  // ---- calendar ----
  X.calendar = () => new Promise((done) => {
    let year = new Date().getFullYear();
    const prev = h('button', {type: 'button', onclick: () => step(-1)}), next = h('button', {type: 'button', onclick: () => step(1)}), title = h('b'), box = h('div', {class: 'scroll year', tabindex: 0, 'data-focus': true});
    const names = [...Array(12)].map((_, m) => new Date(2001, m, 1).toLocaleDateString('en-US', {month: 'long'})), week = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const paint = () => {
      const now = new Date();
      prev.textContent = `${year - 1} ←`; title.textContent = year; next.textContent = `→ ${year + 1}`;
      box.setAttribute('aria-label', `Calendar for ${year}`);
      box.replaceChildren(...names.map((name, m) => {
        const first = new Date(year, m, 1); first.setFullYear(year);
        const days = new Date(year, m + 1, 0).getDate(), cells = [...Array(first.getDay()).fill(''), ...Array(days).keys()].map((x) => (x === '' ? '' : x + 1)), weeks = [];
        while (cells.length) weeks.push(cells.splice(0, 7));
        return h('div', null, h('table', null, h('caption', null, name), h('thead', null, h('tr', null, week.map((d) => h('th', {scope: 'col', abbr: d}, d[0])))),
          h('tbody', null, weeks.map((w) => h('tr', null, w.map((d) => { const today = d && year === now.getFullYear() && m === now.getMonth() && d === now.getDate(); return h('td', {class: today ? 'today' : null, 'aria-current': today ? 'date' : null}, String(d)); }))))));
      }));
    };
    const step = (n) => { year = Math.max(100, Math.min(9998, year + n)); paint(); };
    const v = {title: 'Calendar', full: true, el: h('section', {class: 'sheet calendar', 'aria-label': 'Calendar'}, h('div', {class: 'top'}, prev, title, next), box), help: '', closed: done, buttons: [{key: '←', label: 'Year before', act: () => step(-1)}, {key: '→', label: 'Year after', act: () => step(1)}, X.back()],
      keys: (k) => { if (k === 'ArrowLeft') step(-1); else if (k === 'ArrowRight') step(1); else if (k === 'Escape') X.close(v); else return false; return true; }};
    paint(); X.open(v);
    const today = box.querySelector('.today'); if (today && box.scrollHeight > box.clientHeight + 8) today.closest('table').scrollIntoView?.({block: 'nearest'});
  });

  // ---- hex editor ----
  const hex = (n, w = 2) => n.toString(16).toUpperCase().padStart(w, '0');
  X.hexEdit = (path) => {
    const g = D.get(path), full = D.path(g.drive, g.parts), data = [...(g.node?.b || '')].map((c) => c.charCodeAt(0));
    if (!data.length) stop('That file is empty, so there are no bytes to edit');
    return new Promise((done) => {
    const wide = window.innerWidth || 1000, cols = wide <= 760 ? 8 : wide <= 880 ? 16 : 24, size = cols * 20, undo = [];
    let at = 0, pane = 'hex', half = 0, dirty = false, last = '';
    const grid = h('div', {class: 'hexes', tabindex: 0, 'data-focus': true, role: 'application', 'aria-label': `The bytes of ${g.name}`}), one = h('input', {id: 'byte', type: 'text', maxlength: 2, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false'}); one.setAttribute('aria-label', 'This byte');
    const change = (i, b) => { undo.push([i, data[i]]); data[i] = b; dirty = true; };
    const see = (b) => (b === 32 ? '\u00a0' : b < 32 || b === 127 ? '·' : X.toText(String.fromCharCode(b)) || '·');
    const tell = () => X.say(`Offset: ${at}, hex ${at.toString(16)}${dirty ? '   changed' : ''}`);
    const paint = () => {
      const page = Math.floor(at / size) * size, rows = [];
      for (let r = page; r < Math.min(page + size, data.length); r += cols) {
        const cell = (i, p) => h('span', {class: i === at ? (p === pane ? 'cur' : 'also') : null, 'data-i': i, 'data-p': p}, i < data.length ? (p === 'hex' ? hex(data[i]) : see(data[i])) : p === 'hex' ? '  ' : ' ');
        const all = [...Array(cols).keys()].map((i) => r + i);
        rows.push(h('div', null, h('span', {class: 'hx'}, [...Array(cols / 4).keys()].map((g4) => h('i', null, all.slice(g4 * 4, g4 * 4 + 4).map((i) => cell(i, 'hex'))))), h('span', {class: 'tx'}, all.map((i) => cell(i, 'text')))));
      }
      grid.replaceChildren(...rows); one.value = hex(data[at]);
    };
    const go = (n) => { at = Math.max(0, Math.min(data.length - 1, n)); half = 0; paint(); tell(); };
    grid.addEventListener('click', (e) => { const s = e.target.closest('[data-i]'); if (s && +s.dataset.i < data.length) { pane = s.dataset.p; go(+s.dataset.i); } });
    one.addEventListener('input', () => { if (/^[0-9a-f]{2}$/i.test(one.value)) { change(at, parseInt(one.value, 16)); if (at < data.length - 1) at++; paint(); one.select(); tell(); } });
    const save = () => X.attempt(() => { D.write(full, data.map((c) => String.fromCharCode(c)).join('')); dirty = false; X.fileSaved(full); return true; });
    const search = async (again) => {
      if (!again || !last) { const s = await X.ask({title: 'Search', label: 'Enter search string, like 1A DF "yellow" 0D 0A', value: last}); if (!s) return; last = s; }
      const want = []; let bad = false;
      for (const m of last.match(/"[^"]*"|\S+/g) || []) { if (m[0] === '"') want.push(...X.toBytes(m.replace(/"/g, '')).split('').map((c) => c.charCodeAt(0))); else if (/^[0-9a-f]{1,2}$/i.test(m)) want.push(parseInt(m, 16)); else bad = true; }
      if (bad || !want.length) { X.beep(); X.say('Write bytes in hex, and words in "quotes"'); return; }
      for (let k = 1; k <= data.length; k++) { const s = (at + k) % data.length; if (want.every((b, i) => data[s + i] === b)) { go(s); return; } }
      X.beep(); X.say('Not found');
    };
    const back = () => { const u = undo.pop(); if (!u) { X.beep(); return; } data[u[0]] = u[1]; dirty = undo.length > 0; go(u[0]); };
    const ask = async () => { if (!dirty) { X.close(v); return; } const a = await X.letters('Save', `Save changes to ${g.name}?`, [{key: 'Y', label: 'Yes', value: 'y'}, {key: 'N', label: 'No', value: 'n'}], 'y'); if (a === 'n' || (a === 'y' && save())) X.close(v); };
    const other = () => { pane = pane === 'hex' ? 'text' : 'hex'; half = 0; paint(); X.focus(); X.say(pane === 'hex' ? 'typing in hex' : 'typing in text'); };
    const explain = () => X.tell('Hex editor', 'The left side shows each byte as two hex digits, the right side as a character. Type on either side to change it.\n\nArrows, PgUp, PgDn, Home and End move. Tab changes sides.\nF2 searches: hex digits with spaces, and words in quotes, like 1A DF 3 "yellow" 0D 0A. F3 searches again.\nF9 takes back the last change. Enter saves and leaves. F10 asks first. Esc leaves without saving.');
    const v = {title: 'Hex editor', head: ['File', g.name], full: true, el: h('section', {class: 'sheet', 'aria-label': 'Hex editor'}, h('div', {class: 'scroll'}, grid), h('p', {class: 'byte'}, h('label', {for: 'byte'}, 'This byte'), one)), help: 'Offset: 0, hex 0', closed: done,
      buttons: [{key: 'F1', label: 'Help', act: explain}, {key: 'F2', label: 'Search', act: () => search()}, {key: 'F3', label: 'Repeat', act: () => search(true)}, {key: 'F9', label: 'Undo', act: back}, {key: 'F10', label: 'Quit', act: ask}, {key: '◄┘', label: 'Save', say: 'Save and leave', act: () => { if (!dirty || save()) X.close(v); }}, {key: 'Tab', label: 'other side', act: other}, {key: 'PgUp', label: 'page', say: 'Page back', act: () => go(at - size)}, {key: 'PgDn', label: 'page', say: 'Next page', act: () => go(at + size)}],
      keys: (k, e) => {
        const field = e?.target === one;
        if (k === 'Escape') X.close(v); else if (k === 'Enter') v.buttons[5].act(); else if (k === 'F9') back(); else if (k === 'F2') search(); else if (k === 'F3') search(true); else if (k === 'F10') ask();
        else if (k === 'F1') explain();
        else if (field) return false;
        else if (k === 'Tab' && !e?.shiftKey) other();
        else if (k === 'ArrowRight') go(at + 1); else if (k === 'ArrowLeft') go(at - 1); else if (k === 'ArrowDown') { if (at + cols < data.length) go(at + cols); } else if (k === 'ArrowUp') { if (at >= cols) go(at - cols); }
        else if (k === 'PageDown') go(at + size); else if (k === 'PageUp') go(at - size); else if (k === 'Home') go(0); else if (k === 'End') go(data.length - 1);
        else if (pane === 'hex' && /^[0-9a-f]$/i.test(k)) { const n = parseInt(k, 16); change(at, half ? (data[at] & 0xf0) | n : (n << 4) | (data[at] & 15)); if (half) go(at + 1); else { half = 1; paint(); } }
        else if (pane === 'text' && k.length === 1) { change(at, X.toBytes(k).charCodeAt(0)); go(at + 1); }
        else return false;
        return true;
      }};
    paint(); X.open(v);
    });
  };

  // ---- printing, on paper that scrolls out in the window ----
  // His printer files hold a name on one line and the codes on the next, like <27>E.
  let printer = 'AUTOMAXX.PDF';
  X.readPrinter = (text) => {
    const l = text.split('\n'), out = [];
    for (let i = 0; i + 1 < l.length && out.length < 200; i++) if (l[i].trim() && !/^<\d+>/.test(l[i]) && /^<\d+>/.test(l[i + 1])) out.push({label: l[i].trim(), codes: l[++i].trim()});
    return out;
  };
  const CODES = {'<27>M': {small: true}, '<27>P': {small: false}, '<15>': {small: true}, '<18>': {small: false}, '<27>x<1>': {draft: false}, '<27>x<0>': {draft: true}, '<27>W<1>': {wide: true}, '<27>W<0>': {wide: false}, '<27>E': {bold: true}, '<27>F': {bold: false}, '<27>G': {bold: true}, '<27>H': {bold: false},
    '<27>-<1>': {under: true}, '<27>-<0>': {under: false}, '<27>4': {italic: true}, '<27>5': {italic: false}, '<27>p<1>': {prop: true}, '<27>p<0>': {prop: false}, '<10>': 'line', '<12>': 'page', '<27>@': 'reset'};
  const laser = (c) => { // what the letters after a laser printer's codes ask for
    if (c === '<27>E') return 'reset'; if (CODES[c] === 'page') return 'page';
    const on = {}, num = (l) => new RegExp(`(-?[\\d.]+)${l}`, 'i').exec(c.replace(/<27>&l\S*?O/i, ''))?.[1];
    if (/<27>\(s/.test(c)) { if (num('b') != null) on.bold = +num('b') > 0; if (num('h') != null) on.small = +num('h') > 14; if (num('v') != null) { on.small = +num('v') < 10; on.wide = +num('v') > 13; } const ps = /\(s([01])P/i.exec(c); if (ps) on.prop = ps[1] === '1'; const s = /v([01])s/i.exec(c); if (s) on.italic = s[1] === '1'; }
    if (/&k0S/.test(c)) on.small = false; if (/&k2/.test(c)) on.small = true; if (/&dD/.test(c)) on.under = true; if (/&d@/.test(c)) on.under = false;
    return Object.keys(on).length ? on : null;
  };
  X.printText = (name, text, start = true) => {
    const lines = text.replace(/\n$/, '').split('\n');
    let opts = [], on = {}, at = 0, row = 0, sheet = 1, timer = null, set = {page: 0, left: 0, tab: 8, port: 1}, menu = 0;
    const paper = h('div', {class: 'paper', tabindex: 0, 'data-focus': true, role: 'log', 'aria-label': 'The paper coming out of the printer'}), box = h('div', {class: 'printer', role: 'group', 'aria-label': 'Print menu'});
    const load = (n) => { try { opts = X.readPrinter(X.toText(D.read(`C:\\MAXX\\${n}`))); printer = n; if (!opts.length) { X.beep(); X.say('That file has no printer codes in it'); } } catch { opts = []; X.say('Could not open file'); } menu = 0; paint(); };
    const go = (f, focus = true) => () => { f(); if (focus && X.top() === v) paper.focus(); };
    const pages = () => Math.max(1, Math.ceil(opts.length / 5)), five = () => opts.slice(menu * 5, menu * 5 + 5), turn = (n) => { menu = (menu + n + pages()) % pages(); paint(); };
    const row1 = (k, label, f) => h('button', {type: 'button', onclick: f}, `${k} ${label}`);
    const paint = () => box.replaceChildren(
      h('header', null, h('span', null, 'MENUs: ', h('button', {type: 'button', 'aria-label': 'The five before', onclick: go(() => turn(-1))}, '←'), ',', h('button', {type: 'button', 'aria-label': 'The next five', onclick: go(() => turn(1))}, '→')), h('span', null, `MENU ${menu + 1} of ${pages()}`)),
      h('div', null, h('p', null, ` PDF file: ${X.split(printer)[0]}`), h('hr'), DO.map(([k, label, f]) => row1(k, label, go(f, k !== 'F5'))), five().map((o, i) => row1(`F${(i + 6) % 10}`, o.label, go(() => send(o)))), h('hr'), h('p', null, ` Print File: ${name}`), h('p', {class: 'state'}, timer ? ` printing page ${sheet}` : at && at < lines.length ? ' suspended' : at ? ' printed' : ' ready')),
      ...SET.map(([k, label, f, value]) => h('button', {type: 'button', onclick: go(f)}, `<${k}>${label}: ${value()}`)));
    const send = (o) => {
      const hp = opts.some((x) => /<27>[(&]/.test(x.codes)), c = hp ? laser(o.codes) : CODES[o.codes];
      if (c === 'reset') on = {}; else if (c === 'page') eject(); else if (c === 'line') paper.append(h('div', null, '\u00a0')); else if (c) Object.assign(on, c);
      X.say(`${o.label} is sent to the printer${c ? '' : '. This paper doesn\'t show what it does'}`);
    };
    const eject = () => { paper.append(h('hr')); row = 0; sheet++; };
    const line = () => {
      if (at >= lines.length) { halt(); eject(); X.say(`${name} is printed`); return; }
      let t = lines[at++];
      if (t.includes('\f')) { eject(); t = t.replace(/\f/g, ''); }
      let c = 0; t = [...t].map((x) => { const s = x === '\t' ? ' '.repeat(set.tab - c % set.tab) : x; c += s.length; return s; }).join('');
      paper.append(h('div', {class: Object.keys(on).filter((k) => on[k]).join(' ')}, ' '.repeat(set.left) + t || '\u00a0'));
      if (++row >= (set.page || 60)) eject();
      paper.scrollTop = paper.scrollHeight;
    };
    const halt = () => { clearInterval(timer); timer = null; paint(); };
    const begin = () => {
      if (timer) return;
      if (at >= lines.length) { at = 0; row = 0; sheet = 1; }
      X.say('Printing');
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { while (at < lines.length) line(); line(); return; }
      timer = setInterval(line, 70); paint();
    };
    const cancel = () => { halt(); if (at) paper.append(h('hr')); at = 0; row = 0; sheet = 1; paint(); X.say('Printing is cancelled'); };
    const change = async () => {
      const all = D.live(D.dir('C', ['MAXX']) || {c: []}).filter((n) => X.matches('*.PDF', n.n)); if (!all.length) { X.beep(); X.say('There are no .PDF files in C:\\MAXX'); return; }
      const o = await X.choose({title: 'PDF files', options: all.map((n) => ({label: n.n, help: 'printer definition file'}))}); if (o) { load(o.label); if (opts.length) X.say(`${o.label} is loaded`); }
    };
    const number = async (k, title, label, min, max) => { const s = await X.ask({title, label, value: String(set[k]), max: 3}); if (s === null) return; if (!/^\d+$/.test(s) || +s < min || +s > max) { X.beep(); X.say(`Enter a number from ${min} to ${max}`); return; } set[k] = +s; paint(); };
    const DO = [['F1', 'BEGIN/RESUME printing', begin], ['F2', 'SUSPEND printing', () => { if (timer) { halt(); X.say('Suspended. F1 goes on'); } }], ['F3', 'CANCEL printing', cancel], ['F4', 'RESET to power-up', () => { on = {}; set = {page: 0, left: 0, tab: 8, port: 1}; paint(); X.say('The printer is reset'); }], ['F5', 'LOAD PDF file', change]];
    const pad = (n) => String(n).padStart(3);
    const SET = [['P', 'age length', () => number('page', 'Page length', 'Enter lines on a page (0 is up to the printer)', 0, 200), () => `${pad(set.page)} lines`], ['L', 'eft margin', () => number('left', 'Left margin', 'Enter left margin', 0, 60), () => `${pad(set.left)} chars`],
      ['T', 'ab width  ', () => number('tab', 'Tab width', 'Enter tab width', 1, 40), () => `${pad(set.tab)} chars`], ['D', 'evice     ', () => { set.port = set.port % 3 + 1; paint(); X.say(`Lpt${set.port} leads to this window too`); }, () => `Lpt${set.port}`]];
    const v = {title: 'Print', head: ['PRINT', name], full: true, el: h('section', {class: 'sheet printing', 'aria-label': 'Print'}, paper, box), help: 'F1 prints on the paper here, not on your own printer', closed: () => clearInterval(timer), buttons: [X.back('Quit')],
      keys: (k) => {
        if (k === 'Escape') X.close(v); else if (k === 'ArrowLeft') turn(-1); else if (k === 'ArrowRight') turn(1);
        else if (/^F([1-9]|10)$/.test(k)) { const n = +k.slice(1); if (n < 6) DO[n - 1][2](); else if (five()[n - 6]) send(five()[n - 6]); }
        else { const s = SET.find((x) => x[0] === k.toUpperCase()); if (!s) return false; s[2](); }
        return true;
      }};
    load(printer); X.open(v); if (start) begin();
  };
  X.printFile = (path) => { const g = D.get(path); if (!X.isText(g.node.b)) stop(`${g.name} is not a text file, so the printer can't print it`); X.printText(g.name, X.toText(g.node.b), false); };

  // ---- Props: attributes, date, time and stamp, kept with Go. Encrypt works at once ----
  const utilities = async (f) => {
    const l = f.chosen(), set = {}; let at = 0;
    for (;;) {
      const o = await X.choose({title: 'Props', at, options: [{key: 'A', label: 'Attributes', help: 'modify file(s) attributes'}, {key: 'D', label: 'Date', help: 'modify file(s) creation date'}, {key: 'T', label: 'Time', help: 'modify file(s) creation time'}, {key: 'S', label: 'Stamp', help: 'stamp file(s) with the current time and date'}, {key: 'E', label: 'Encryt', help: 'encrypt or decrypt file(s)'}, {key: 'G', label: 'Go', help: 'make the changes'}]});
      if (!o) return;
      at = 5;
      const was = l[0].node, bad = (m) => { X.beep(); X.say(m); at = 'ADTSEG'.indexOf(o.key); return new Promise((r) => setTimeout(r, 1600)); };
      if (o.key === 'A') {
        const s = await X.ask({title: 'Attributes', label: 'Enter attributes [rhsa.]', value: set.a ?? [...'RHSA'].map((x) => ((was.a || '').includes(x) ? x.toLowerCase() : '.')).join(''), max: 4});
        if (s !== null) { if (/^[rhsa.]{0,4}$/i.test(s)) set.a = s; else await bad('Use the letters r, h, s and a, and . for none'); }
      } else if (o.key === 'D') {
        const s = await X.ask({title: 'Date', label: 'Enter date mm-dd-yy', value: set.d ?? `${was.t.slice(5, 7)}-${was.t.slice(8, 10)}-${was.t.slice(2, 4)}`, max: 10});
        const m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})$/.exec(s?.trim() || ''), y = m && (m[3].length === 4 ? +m[3] : +m[3] + (+m[3] < 80 ? 2000 : 1900)), d = m && new Date(y, m[1] - 1, +m[2]);
        if (s !== null) { if (m && d.getMonth() === m[1] - 1 && y >= 1980) set.d = X.showDate(X.now(d)), set.day = X.now(d).slice(0, 10); else await bad('Write it like 11-10-90. DOS starts in 1980'); }
      } else if (o.key === 'T') {
        const s = await X.ask({title: 'Time', label: 'Enter time hh:mm:ss', value: set.h ?? `${was.t.slice(11, 16)}:00`, max: 8}), m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s?.trim() || '');
        if (s !== null) { if (m && +m[1] < 24 && +m[2] < 60) set.h = `${m[1].padStart(2, '0')}:${m[2]}:${m[3] || '00'}`; else await bad('Write it like 03:41:00'); }
      } else if (o.key === 'S') { const n = X.now(); set.day = n.slice(0, 10); set.d = X.showDate(n); set.h = `${n.slice(11, 16)}:00`; }
      else if (o.key === 'G') {
        if (!Object.keys(set).length) return;
        l.forEach(({node}) => { if (set.a !== undefined) node.a = set.a.toUpperCase().replace(/\./g, ''); node.t = `${set.day || node.t.slice(0, 10)}T${set.h?.slice(0, 5) || node.t.slice(11, 16)}`; });
        D.save(); f.again(l[0].name, `${f.words(l)} changed`); return;
      } else {
        const key = await X.ask({title: 'Encrypt', label: 'Enter key>', max: 56});
        if (!key) continue;
        for (const r of l) { D.write(f.path(r.name), X.scramble(r.node.b, key), {t: r.node.t}); X.fileSaved(f.path(r.name)); }
        f.again(l[0].name, `${f.words(l)} run through the key. The same key again puts ${l.length === 1 ? 'it' : 'them'} back`); return;
      }
    }
  };

  // ---- ZIP files: real ones, that other programs can open ----
  const TABLE = [...Array(256).keys()].map((n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (s) => { let c = 0xffffffff; for (let i = 0; i < s.length; i++) c = TABLE[(c ^ s.charCodeAt(i)) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const le = (n, w) => { let s = ''; for (let i = 0; i < w; i++) s += String.fromCharCode(Math.floor(n / 256 ** i) & 255); return s; };
  const un = (s, i, w) => { let n = 0; for (let k = 0; k < w; k++) n += s.charCodeAt(i + k) * 256 ** k; return n; };
  const pump = async (s, stream, cap) => {
    const w = stream.writable.getWriter(); w.write(X.bytesOf(s)).catch(() => {}); w.close().catch(() => {});
    const r = stream.readable.getReader(); let out = '';
    for (;;) { const {done, value} = await r.read(); if (done) return out; out += X.textOf(value); if (out.length > cap) { r.cancel().catch(() => {}); stop('That file is too big for this disk.'); } }
  };
  const stamp = (t) => [(+t.slice(11, 13) << 11) | (+t.slice(14, 16) << 5), ((Math.max(1980, +t.slice(0, 4)) - 1980) << 9) | (+t.slice(5, 7) << 5) | +t.slice(8, 10)];
  X.zip = async (nodes) => {
    let body = '', dir = '';
    for (const n of nodes) {
      let how = 0, b = n.b;
      if (window.CompressionStream && b.length) { try { const small = await pump(b, new CompressionStream('deflate-raw'), Infinity); if (small.length < b.length) { b = small; how = 8; } } catch { /* stored as it is */ } }
      const [tm, dt] = stamp(n.t), mid = le(20, 2) + le(0, 2) + le(how, 2) + le(tm, 2) + le(dt, 2) + le(crc(n.b), 4) + le(b.length, 4) + le(n.b.length, 4) + le(n.n.length, 2) + le(0, 2);
      dir += `PK\x01\x02${le(20, 2)}${mid}${le(0, 2)}${le(0, 2)}${le(0, 2)}${le(0, 4)}${le(body.length, 4)}${n.n}`;
      body += `PK\x03\x04${mid}${n.n}${b}`;
    }
    return `${body}${dir}PK\x05\x06${le(0, 4)}${le(nodes.length, 2)}${le(nodes.length, 2)}${le(dir.length, 4)}${le(body.length, 4)}${le(0, 2)}`;
  };
  X.unzip = (s) => {
    const end = s.lastIndexOf('PK\x05\x06'); if (end < 0) stop('That is not a ZIP file.');
    const list = []; let i = un(s, end + 16, 4);
    for (let k = un(s, end + 10, 2); k > 0 && s.startsWith('PK\x01\x02', i); k--) {
      const n = un(s, i + 28, 2), tm = un(s, i + 12, 2), dt = un(s, i + 14, 2), at = un(s, i + 42, 4), two = (x) => String(x).padStart(2, '0');
      const e = {name: s.slice(i + 46, i + 46 + n), how: un(s, i + 10, 2), crc: un(s, i + 16, 4), packed: un(s, i + 20, 4), size: un(s, i + 24, 4), t: `${1980 + (dt >> 9)}-${two(((dt >> 5) & 15) || 1)}-${two((dt & 31) || 1)}T${two(Math.min(23, tm >> 11))}:${two(Math.min(59, (tm >> 5) & 63))}`};
      e.read = async () => {
        const from = at + 30 + un(s, at + 26, 2) + un(s, at + 28, 2), raw = s.slice(from, from + e.packed);
        const out = e.how === 0 ? raw : e.how === 8 && window.DecompressionStream ? await pump(raw, new DecompressionStream('deflate-raw'), 2e6) : stop(`${e.name} is packed in a way this page can't undo.`);
        if (crc(out) !== e.crc) stop(`${e.name} is damaged.`);
        return out;
      };
      list.push(e); i += 46 + n + un(s, i + 30, 2) + un(s, i + 32, 2);
    }
    return list;
  };
  const listing = (path) => {
    const all = X.unzip(D.read(path)), sum = (k) => all.reduce((a, e) => a + e[k], 0), pct = (a, b) => `${b ? Math.round(100 - 100 * a / b) : 0}%`.padStart(4);
    const row = (a, b, c, d) => `${a.padStart(8)} ${b} ${c.padStart(8)}  ${d}`;
    return [`Searching ZIP: ${path.toUpperCase()}`, '', '  Length Saved     Size  Name', '  ------ ----- --------  ----', ...all.map((e) => row(X.commas(e.size), pct(e.packed, e.size).padStart(5), X.commas(e.packed), e.name)), '  ------ ----- --------  ----', row(X.commas(sum('size')), pct(sum('packed'), sum('size')).padStart(5), X.commas(sum('packed')), `${all.length} files`)].join('\n');
  };
  X.lookInZip = (path) => { const t = listing(path); return X.tell('Inside the ZIP', h('pre', {class: 'words wide'}, t), [{label: 'Unpack it here', act: () => { X.close(); X.runCommands([`PKUNZIP ${path}`], {stay: true}); }}]); };
  const zipName = (n) => (X.split(n)[1] || /\.$/.test(n) ? n : `${n}.ZIP`);
  X.programs.PKZIP = async (a) => {
    const w = a.filter((x) => !/^[-/]/.test(x)); if (!w.length) stop('PKZIP needs a name and some files, like PKZIP LETTERS C:\\LETTERS\\*.TXT');
    const to = zipName(w[0]), full = D.path(D.get(to).drive, D.get(to).parts), nodes = [];
    for (const m of w.length > 1 ? w.slice(1) : ['*.*']) { let g = D.get(m); if (g.node && D.isDir(g.node)) g = {...g, dir: g.node, up: g.parts, name: '*.*'}; if (!g.dir) stop('Path not found'); for (const n of D.live(g.dir)) if (!D.isDir(n) && X.matches(g.name, n.n) && !nodes.includes(n) && D.join(g.drive, g.up, n.n) !== full) nodes.push(n); }
    if (!nodes.length) stop('PKZIP: no files to pack.');
    X.print(`Creating ZIP: ${to.toUpperCase()}`); nodes.forEach((n) => X.print(`  Adding: ${n.n}`));
    const b = await X.zip(nodes), was = nodes.reduce((s, n) => s + n.b.length, 0);
    D.write(to, b); X.print(`${X.commas(was)} bytes packed into ${X.commas(b.length)}.`);
  };
  X.programs.PKUNZIP = async (a) => {
    const w = a.filter((x) => !/^[-/]/.test(x)); if (!w.length) stop('PKUNZIP needs the name of a ZIP file.');
    const from = zipName(w[0]);
    if (a.some((x) => /^[-/]v$/i.test(x))) { X.print(listing(from)); return; }
    const to = D.parse(w[1] || '.'); if (!D.dir(to.drive, to.parts)) stop('Path not found');
    X.print(`Searching ZIP: ${from.toUpperCase()}`);
    for (const e of X.unzip(D.read(from))) {
      if (e.name.endsWith('/')) continue;
      const n = X.fitName(e.name.split('/').pop()), p = D.join(to.drive, to.parts, n);
      if (D.get(p).node && await X.letters('Unpack', `${n} is there already. Overwrite it?`, [{key: 'Y', label: 'Yes', value: 'y'}, {key: 'N', label: 'No', value: 'n'}], 'n') !== 'y') { X.print(`  Skipping: ${n}`); continue; }
      D.write(p, await e.read(), {t: e.t}); X.fileSaved(p); X.print(`  Unpacking: ${n}`);
    }
  };
  const zipTagged = async (f) => {
    const l = f.chosen(), line = await X.ask({title: 'Zip', label: 'PKZIP', value: `-a ${X.split(l[0].name)[0]}.ZIP`});
    if (!line) return;
    const w = line.trim().split(/\s+/).filter((x) => !x.startsWith('-')); if (!w.length) stop('PKZIP needs a name for the ZIP file.');
    const name = X.cleanName(zipName(w[0]));
    X.say('WAIT'); document.getElementById('message').classList.add('wait');
    try { D.write(f.path(name), await X.zip(l.map((r) => r.node))); } finally { document.getElementById('message').classList.remove('wait'); }
    f.again(name, `${name} is made.`);
    if (!X.config.erase) return;
    if (await X.letters('Zip', `${name} is made. Erase the original file${l.length === 1 ? '' : 's'}?`, [{key: 'Y', label: 'Yes', value: 'y'}, {key: 'N', label: 'No', value: 'n'}], 'n') === 'y') { l.forEach((r) => D.erase(f.dir(), r.node)); f.again(name, 'Packed, and the originals are erased.'); }
  };

  // ---- XtenDIR: a note for every file and directory ----
  X.xdir = () => new Promise((done) => {
    const w = D.here(), all = D.live(D.dir(w.drive, w.parts)).slice().sort((a, b) => (!!b.c - !!a.c) || (a.n < b.n ? -1 : 1)), rows = [], about = h('dl', {class: 'about'});
    const tell = (n) => {
      const on = [['R', 'read only'], ['H', 'hidden'], ['S', 'system'], ['A', 'archive']].filter(([x]) => (n.a || '').includes(x)).map((x) => x[1]).join(', '), t = new Date(n.t);
      about.replaceChildren(...[['name', n.n], ['size', D.isDir(n) ? 'directory' : `${D.size(n)} bytes`], ['attributes', on || 'none'], ['last updated', `${t.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'})} at ${X.showTime(n.t).trim().replace(/([ap])$/, ' $1m')}`]].flatMap(([a, b]) => [h('dt', null, `${a}:`), h('dd', null, b)]));
    };
    all.forEach((n, i) => { const input = h('input', {id: `note-${i}`, type: 'text', value: n.w || '', maxlength: 60, autocomplete: 'off', 'data-focus': i === 0, onfocus: () => tell(n), oninput: () => { if (input.value) n.w = input.value; else delete n.w; D.save(); }}); rows.push(input); });
    const help = () => X.tell('XDIR', 'Write a note about each file. The notes are kept as you type.\n\n↑ ↓ and Enter go from note to note. Esc leaves.\nA note goes with its file when the file is moved or renamed.');
    const v = {title: 'Extended directory', head: ['Path', D.path(w.drive, w.parts)], full: true, el: h('section', {class: 'sheet xdir', 'aria-label': 'Extended directory'}, about, h('div', {class: 'scroll', tabindex: all.length ? null : 0}, all.length ? all.map((n, i) => h('p', null, h('label', {for: `note-${i}`}, n.n), rows[i])) : h('p', null, 'No files')), h('p', {class: 'made'}, 'XtenDIR  V1A   Copyright (C) 1986 The Computer Enhancement Group')),
      help: '', closed: done, buttons: [{key: 'F1', label: 'Help', act: help}, X.back('Quit')],
      keys: (k, e) => { const i = rows.indexOf(e?.target), to = (n) => rows[Math.max(0, Math.min(rows.length - 1, n))]?.focus(); if (k === 'Escape') X.close(v); else if (k === 'Enter' || k === 'ArrowDown') to(i + 1); else if (k === 'ArrowUp') to(i - 1); else if (k === 'F1') help(); else return false; return true; }};
    if (all.length) tell(all[0]); X.open(v);
  });

  // ---- system information ----
  X.system = () => {
    const c = X.config, n = navigator, ua = n.userAgent || '';
    const browser = /Firefox\/[\d]+/.exec(ua)?.[0] || /Edg\/[\d]+/.exec(ua)?.[0].replace('Edg', 'Edge') || /(CriOS|Chrome)\/[\d]+/.exec(ua)?.[0].replace('CriOS', 'Chrome') || (/Version\/([\d.]+).*Safari/.exec(ua) ? `Safari ${/Version\/([\d.]+)/.exec(ua)[1]}` : 'A web browser');
    const rows = (l) => h('dl', null, l.map(([a, b]) => [h('dt', null, `${a}:`), h('dd', null, String(b))])), all = D.drives();
    const switches = [['color', D.state.look.mode !== 'bw'], ['quit', c.quit], ['DOS gateway', c.dos], ['file manager', c.files], ['erase', c.erase], ['eXec', c.dos], ['track', c.log], ['secure', c.secure]];
    const v = {title: 'System information', full: true, el: h('section', {class: 'sheet info', 'aria-label': 'System information', tabindex: 0, 'data-focus': true},
      h('section', null, h('h3', null, '< System Information >'), rows([['Browser', browser.replace('/', ' ')], ['Processors', n.hardwareConcurrency || 'not told'], [`${all.length} Logical Drives`, all.map((d) => `${d}:`).join(' ')], ...all.map((d) => [`Drive ${d}`, `${X.commas(D.free(d))} of ${X.commas(D.total(d))} bytes free`]), ['Screen', `${screen.width} by ${screen.height}, this window ${innerWidth} by ${innerHeight}`], ['Mouse', window.matchMedia?.('(pointer: coarse)').matches ? 'a finger' : 'present'], ['Kept in this browser', D.saved ? 'yes' : 'no']])),
      h('section', null, h('h3', null, '< AUTOMAXX configuration >'), h('p', null, 'parameters:'), rows([['menu data path', c.dat], ['menus', X.menus.menus.length], ['macros', Object.keys(X.macros).length], ['sort', c.sort.toUpperCase()], ['screen save', c.blank >= 60 ? 'never' : `${c.blank} minute(s)`], ['search attribute', c.attr], ['DOS buffer', `${c.buffer}k`]]),
        h('p', null, 'Switches:'), h('p', {class: 'switches'}, switches.map(([t, b], i) => [i > 0 && ' ♦ ', b ? h('b', null, t) : t])), h('p', {class: 'switches', style: 'text-align:right'}, h('b', null, 'enabled'), ' disabled'))),
      help: 'Strike any key to continue', buttons: [X.back('continue')], keys: (k) => { if (/^(Tab|Shift|Arrow|Page)/.test(k)) return false; X.close(v); return true; }};
    X.open(v);
  };

  // ---- the dark screen, and the clock that moves down it ----
  const blank = document.getElementById('blank'), clock = document.getElementById('clock');
  let quiet = Date.now(), dark = 0;
  X.wake = () => { quiet = Date.now(); if (!dark) return false; dark = 0; blank.hidden = true; X.focus(); return true; };
  X.dim = () => { dark = Date.now(); clock.hidden = true; blank.hidden = false; };
  for (const e of ['pointerdown', 'pointermove', 'wheel', 'input']) addEventListener(e, () => X.wake(), {passive: true, capture: true});
  blank.addEventListener('click', (e) => { e.stopPropagation(); });
  X.dimTick = () => {
    if (!dark) { if (X.config.blank < 60 && Date.now() - quiet > X.config.blank * 60000 && !X.top().el.querySelector('iframe')) X.dim(); return; }
    const s = Math.floor((Date.now() - dark) / 1000);
    clock.hidden = s < 30 || !X.config.clock;
    clock.textContent = new Date().toLocaleTimeString([], {hour: 'numeric', minute: '2-digit', second: '2-digit'});
    clock.style.top = `${(Math.floor(s / 60) % 8) * 10 + 5}%`;
  };
  setInterval(X.dimTick, 1000);

  // ---- putting it all on the menus ----
  Object.assign(X.programs, {CALC: () => X.calculator(), CALENDAR: () => X.calendar(), XDIR: () => X.xdir()});
  const calc = {key: 'C', label: 'Calculator', help: 'access pop-up calculator', act: () => X.calculator()}, cal = {key: 'L', label: 'caLendar', help: 'display a calendar for the year', act: () => X.calendar()}, xd = {key: 'X', label: 'Xdir', help: 'write a note about each file', act: () => X.xdir()};
  const viewer = async () => { const n = await X.ask({title: 'View', label: 'Enter file to view', value: 'README.TXT', max: 60}); if (n) X.attempt(() => { if (!D.get(n).node) stop('File not found'); return X.edit(n, {look: true}); }); };
  const accessories = () => X.commands('Accessories', [calc, cal, {key: 'V', label: 'View', help: 'view a file', act: viewer}, xd, {key: 'M', label: 'Macros', help: 'play one of the macros in the menu file', act: () => X.pickMacro()}, {key: 'S', label: 'Setup', help: 'change the colors', act: () => X.colors()}]);
  const add = (list, c, before) => { const i = list.findIndex((x) => x.key === before); list.splice(i < 0 ? list.length : i, 0, c); };
  add(X.mainCommands, {key: 'A', label: 'Accessories', help: 'access desk accessories', act: accessories}, 'B');
  add(X.mainCommands, {key: 'S', label: 'Sysinf', help: 'system information', act: () => X.system()}, 'V');
  add(X.altCommands, calc, 'D');
  add(X.altCommands, cal, 'M');
  add(X.altCommands, xd, 'Q');
  X.fileCommands.push(
    {key: 'H', label: 'Hexed', help: 'hexadecimal editor', act: (f) => { const r = f.file(); return X.hexEdit(f.path(r.name)); }},
    {key: 'P', label: 'Print', help: 'print file', act: (f) => X.printFile(f.path(f.file().name))},
    {key: 'U', label: 'Util', help: 'modify file attributes, date, or time', act: utilities},
    {key: 'Z', label: 'Zip', help: 'file compression', act: zipTagged});
  X.helpTopics.splice(3, 0, ['Printing, ZIP files and the clock', ['Print shows the paper in the window. It never reaches a real printer.', 'V on a ZIP file shows what is inside. PKZIP and PKUNZIP work at the DOS prompt too, and the ZIP files are real ones.', 'Encryption scrambles a file with a key, and the same key again puts it back.', 'After three minutes without a touch the screen goes dark, and half a minute later a clock comes on. Any key brings everything back.']]);
})();
