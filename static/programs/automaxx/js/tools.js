// The rest of the box: calculator, calendar, hex editor, printing, encryption, ZIP files, notes on files,
// system information, and the dark screen with its clock.
(() => {
  const X = window.MAXX, D = X.disk, {h} = X;
  const stop = (m) => { throw new X.Oops(m); };

  // ---- calculator ----
  X.calculator = () => new Promise((done) => {
    let shown = '0', acc = null, op = null, fresh = true, mem = 0;
    const face = h('output', {class: 'face', tabindex: 0, 'data-focus': true, 'aria-label': 'Result'}, '0'), tape = h('p', {class: 'tape'}, '\u00a0');
    const neat = (n) => (Number.isFinite(n) ? String(Number(n.toPrecision(12))) : 'Error');
    const DO = {'+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b};
    const paint = () => { face.textContent = shown; tape.textContent = (op ? `${neat(acc)} ${op.replace('*', '×').replace('/', '÷')}` : '\u00a0') + (mem ? `   M ${neat(mem)}` : ''); };
    const press = (k) => {
      if (shown === 'Error' && k !== 'C') shown = '0';
      if (/^[\d.]$/.test(k)) { if (fresh) { shown = '0'; fresh = false; } if (k === '.' && shown.includes('.')) return; if (shown.replace(/\D/g, '').length < 12) shown = shown === '0' && k !== '.' ? k : shown + k; }
      else if (DO[k] || k === '=') { if (op && !(fresh && DO[k])) shown = neat(DO[op](acc, +shown)); if (DO[k]) { acc = +shown; op = k; } else { op = null; acc = null; } fresh = true; if (shown === 'Error') { op = null; acc = null; } }
      else if (k === 'C') { shown = '0'; acc = null; op = null; fresh = true; }
      else if (k === '±') shown = neat(-shown);
      else if (k === '√') { shown = neat(Math.sqrt(+shown)); if (shown === 'NaN') shown = 'Error'; fresh = true; }
      else if (k === '%') { shown = neat(op === '+' || op === '-' ? acc * +shown / 100 : +shown / 100); fresh = true; }
      else if (k === '⌫') { shown = fresh || shown.length < 2 || /^-\d$/.test(shown) ? '0' : shown.slice(0, -1); }
      else if (k === 'M+') { mem += +shown; fresh = true; } else if (k === 'MR') { shown = neat(mem); fresh = true; } else if (k === 'MC') mem = 0;
      paint();
    };
    const say = {'±': 'plus or minus', '√': 'square root', '⌫': 'backspace', '*': 'times', '/': 'divide by', '-': 'minus', '+': 'plus', '=': 'equals', C: 'clear', 'M+': 'add to memory', MR: 'recall memory', MC: 'clear memory', '%': 'percent'};
    const pad = ['MC', 'MR', 'M+', '⌫', 'C', '±', '√', '%', '7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '=', '+'];
    const v = {title: 'Calculator', el: X.frame('Calculator', tape, face, h('div', {class: 'pad'}, pad.map((k) => h('button', {type: 'button', 'aria-label': say[k], class: /\d|\./.test(k) ? null : 'op', onclick: () => { press(k); face.focus(); }}, k.replace('*', '×').replace('/', '÷'))))),
      help: 'Type the sum. Enter gives the answer, C clears it, Esc quits.', buttons: [X.back('Close')], closed: done,
      keys: (k) => { const m = {Enter: '=', Backspace: '⌫', c: 'C', Delete: 'C', x: '*', ',': '.', n: '±', r: '√'}[k] || k; if (k === 'Escape') X.close(v); else if (pad.includes(m)) press(m); else return false; return true; }};
    X.open(v);
  });

  // ---- calendar ----
  X.calendar = () => new Promise((done) => {
    let year = new Date().getFullYear();
    const el = h('section', {class: 'sheet', 'aria-label': 'Calendar'}), box = h('div', {class: 'scroll year', tabindex: 0, 'data-focus': true}), title = h('p', {class: 'where'});
    el.append(title, box);
    const names = [...Array(12)].map((_, m) => new Date(2001, m, 1).toLocaleDateString('en-US', {month: 'long'}));
    const paint = () => {
      const now = new Date();
      title.replaceChildren(h('b', null, String(year)));
      box.setAttribute('aria-label', `Calendar for ${year}`);
      box.replaceChildren(...names.map((name, m) => {
        const first = new Date(year, m, 1); first.setFullYear(year);
        const days = new Date(year, m + 1, 0).getDate(), cells = [...Array(first.getDay()).fill(''), ...Array(days).keys()].map((x) => (x === '' ? '' : x + 1)), weeks = [];
        while (cells.length) weeks.push(cells.splice(0, 7));
        return h('table', null, h('caption', null, name), h('thead', null, h('tr', null, ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => h('th', {scope: 'col'}, d)))),
          h('tbody', null, weeks.map((w) => h('tr', null, w.map((d) => { const today = d && year === now.getFullYear() && m === now.getMonth() && d === now.getDate(); return h('td', {class: today ? 'today' : null, 'aria-current': today ? 'date' : null}, String(d)); })))));
      }));
    };
    const step = (n) => { year = Math.max(100, Math.min(9999, year + n)); paint(); X.say(String(year)); };
    const v = {title: 'Calendar', full: true, el, help: '← and → turn the years. Esc goes back.', closed: done, buttons: [{key: '←', label: 'Year before', act: () => step(-1)}, {key: '→', label: 'Year after', act: () => step(1)}, X.back()],
      keys: (k) => { if (k === 'ArrowLeft') step(-1); else if (k === 'ArrowRight') step(1); else if (k === 'Escape') X.close(v); else return false; return true; }};
    paint(); X.open(v);
  });

  // ---- hex editor ----
  const hex = (n, w = 2) => n.toString(16).toUpperCase().padStart(w, '0');
  X.hexEdit = (path) => {
    const g = D.get(path), full = D.path(g.drive, g.parts), data = [...(g.node?.b || '')].map((c) => c.charCodeAt(0));
    if (!data.length) stop('That file is empty, so there are no bytes to edit.');
    return new Promise((done) => {
    const cols = window.matchMedia?.('(max-width: 760px)').matches ? 8 : 16, size = cols * 16;
    let at = 0, pane = 'hex', half = 0, dirty = false, last = '';
    const grid = h('div', {class: 'hexes', tabindex: 0, 'data-focus': true, role: 'application', 'aria-label': `The bytes of ${g.name}`}), one = h('input', {id: 'byte', type: 'text', maxlength: 2, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false'}), head = h('p', {class: 'where'});
    const see = (b) => (b === 32 ? '\u00a0' : b < 32 || b === 127 ? '·' : X.toText(String.fromCharCode(b)) || '·');
    const tell = () => X.say(`Byte ${hex(at, 4)} is ${hex(data[at])}${data[at] > 32 && data[at] < 127 ? `, "${String.fromCharCode(data[at])}"` : ''}. F1 explains the keys.`);
    const paint = () => {
      const page = Math.floor(at / size) * size, rows = [];
      for (let r = page; r < Math.min(page + size, data.length); r += cols) {
        const cell = (i, p) => h('span', {class: i === at ? (p === pane ? 'cur' : 'also') : null, 'data-i': i, 'data-p': p}, i < data.length ? (p === 'hex' ? hex(data[i]) : see(data[i])) : p === 'hex' ? '  ' : ' ');
        const all = [...Array(cols).keys()].map((i) => r + i);
        rows.push(h('div', null, h('b', null, hex(r, 4)), h('span', {class: 'hx'}, all.map((i) => cell(i, 'hex'))), h('span', {class: 'tx'}, all.map((i) => cell(i, 'text')))));
      }
      grid.replaceChildren(...rows); one.value = hex(data[at]);
      head.replaceChildren(h('b', null, full), h('span', null, `Page ${Math.floor(at / size) + 1} of ${Math.ceil(data.length / size)}`), h('span', null, dirty ? 'Changed' : `${X.commas(data.length)} bytes`));
    };
    const go = (n) => { at = Math.max(0, Math.min(data.length - 1, n)); half = 0; paint(); tell(); };
    grid.addEventListener('click', (e) => { const s = e.target.closest('[data-i]'); if (s && +s.dataset.i < data.length) { pane = s.dataset.p; go(+s.dataset.i); } });
    one.addEventListener('input', () => { if (/^[0-9a-f]{2}$/i.test(one.value)) { data[at] = parseInt(one.value, 16); dirty = true; if (at < data.length - 1) at++; paint(); one.select(); tell(); } });
    const save = () => X.attempt(() => { D.write(full, data.map((c) => String.fromCharCode(c)).join('')); dirty = false; X.fileSaved(full); return true; });
    const search = async (again) => {
      if (!again || !last) { const s = await X.ask({title: 'Search', label: 'Bytes to find, like 1A DF 3 "yellow" 0D 0A', value: last}); if (!s) return; last = s; }
      const want = []; let bad = false;
      for (const m of last.match(/"[^"]*"|\S+/g) || []) { if (m[0] === '"') want.push(...X.toBytes(m.replace(/"/g, '')).split('').map((c) => c.charCodeAt(0))); else if (/^[0-9a-f]{1,2}$/i.test(m)) want.push(parseInt(m, 16)); else bad = true; }
      if (bad || !want.length) { X.beep(); X.say('Write bytes as hex, and words in "quotes".'); return; }
      for (let k = 1; k <= data.length; k++) { const s = (at + k) % data.length; if (want.every((b, i) => data[s + i] === b)) { go(s); X.say(`Found at ${hex(s, 4)}.`); return; } }
      X.beep(); X.say('Not found.');
    };
    const ask = async () => { if (!dirty) { X.close(v); return; } const a = await X.letters('Save', 'Save changes (yn)?', [{key: 'Y', label: 'Yes', value: 'y'}, {key: 'N', label: 'No', value: 'n'}], 'y'); if (a === 'n' || (a === 'y' && save())) X.close(v); };
    const other = () => { pane = pane === 'hex' ? 'text' : 'hex'; half = 0; paint(); X.focus(); X.say(pane === 'hex' ? 'Editing the hex side.' : 'Editing the text side.'); };
    const v = {title: 'Hex editor', full: true, el: h('section', {class: 'sheet', 'aria-label': 'Hex editor'}, head, h('div', {class: 'scroll'}, grid), h('p', {class: 'byte'}, h('label', {for: 'byte'}, 'This byte'), one)), help: 'Type to change bytes. Tab goes to the other side. Enter saves and leaves, Esc leaves without saving.', closed: done,
      buttons: [{key: 'Enter', label: 'Save and leave', class: 'main', act: () => { if (!dirty || save()) X.close(v); }}, {key: 'F2', label: 'Search', act: () => search()}, {key: 'F3', label: 'Search again', act: () => search(true)}, {key: 'Tab', label: 'Other side', act: other}, {key: 'PgUp', label: 'Page back', act: () => go(at - size)}, {key: 'PgDn', label: 'Next page', act: () => go(at + size)}, {key: 'F10', label: 'Leave', act: ask}, X.back('Leave without saving')],
      keys: (k, e) => {
        const field = e?.target === one;
        if (k === 'Escape') X.close(v); else if (k === 'Enter') v.buttons[0].act(); else if (k === 'F2') search(); else if (k === 'F3') search(true); else if (k === 'F10') ask();
        else if (k === 'F1') X.tell('Hex editor', 'The left side shows each byte as two hex digits, the right side as a character.\n\nArrows, PgUp, PgDn, Home and End move. Tab changes sides.\nF2 searches: hex digits with spaces, and words in quotes, like 1A DF 3 "yellow" 0D 0A. F3 searches again.\nEnter saves and leaves. Esc leaves without saving. F10 asks first.');
        else if (field) return false;
        else if (k === 'Tab' && !e?.shiftKey) other();
        else if (k === 'ArrowRight') go(at + 1); else if (k === 'ArrowLeft') go(at - 1); else if (k === 'ArrowDown') { if (at + cols < data.length) go(at + cols); } else if (k === 'ArrowUp') { if (at >= cols) go(at - cols); }
        else if (k === 'PageDown') go(at + size); else if (k === 'PageUp') go(at - size); else if (k === 'Home') go(0); else if (k === 'End') go(data.length - 1);
        else if (pane === 'hex' && /^[0-9a-f]$/i.test(k)) { const n = parseInt(k, 16); data[at] = half ? (data[at] & 0xf0) | n : (n << 4) | (data[at] & 15); dirty = true; if (half) go(at + 1); else { half = 1; paint(); } }
        else if (pane === 'text' && k.length === 1) { data[at] = X.toBytes(k).charCodeAt(0); dirty = true; go(at + 1); }
        else return false;
        return true;
      }};
    paint(); X.open(v);
    });
  };

  // ---- printing, on paper that scrolls out in the window ----
  let printer = 'AUTOMAXX.PDF';
  const readPrinter = (name) => X.toText(D.read(`C:\\MAXX\\${name}`)).split('\n').filter((l) => l.trim() && !l.trim().startsWith(';')).map((l) => { const i = l.lastIndexOf(','); return {label: l.slice(0, i).trim(), codes: l.slice(i + 1).trim().replace(/\s+/g, ' ')}; }).filter((o) => o.label && /^\d+( \d+)*$/.test(o.codes)).slice(0, 9);
  const CODES = {'27 69': {bold: true}, '27 70': {bold: false}, 15: {small: true}, 18: {small: false}, '27 87 49': {wide: true}, '27 87 48': {wide: false}, '27 40 115 51 66': {bold: true}, '27 40 115 48 66': {bold: false}, '27 38 107 50 83': {small: true}, '27 38 107 48 83': {small: false}, '27 64': 'reset'};
  X.printFile = (path) => {
    const g = D.get(path); if (!X.isText(g.node.b)) stop(`${g.name} is not a text file, and the printer would only make a mess of it.`);
    const lines = X.toText(g.node.b).replace(/\n$/, '').split('\n');
    let opts = [], on = {}, at = 0, row = 0, sheet = 1, timer = null, set = {page: 0, left: 0, tab: 8, port: 1};
    const paper = h('div', {class: 'paper', tabindex: 0, 'data-focus': true, role: 'log', 'aria-label': 'The paper coming out of the printer'}), box = h('div', {class: 'printer'}), info = h('p', {class: 'where'});
    const load = (name) => { try { opts = readPrinter(name); printer = name; } catch { opts = []; X.beep(); X.say('Could not open file.'); } paint(); };
    const paint = () => {
      info.replaceChildren(h('b', null, g.name), h('span', null, `Setup ${printer}`), h('span', null, `Page length ${set.page || 'off'}`), h('span', null, `Left margin ${set.left}`), h('span', null, `Tab width ${set.tab}`), h('span', null, `Lpt${set.port}`), h('span', null, timer ? `Printing page ${sheet}` : at && at < lines.length ? 'Suspended' : at ? 'Done' : 'Ready'));
      box.replaceChildren(...opts.map((o, i) => h('button', {type: 'button', title: `Sends ${o.codes}`, onclick: () => { send(o); paper.focus(); }}, h('b', null, String(i + 1)), ` ${o.label}`)));
    };
    const send = (o) => { const hp = opts.some((x) => x.codes.startsWith('27 40')), c = hp && o.codes === '27 69' ? 'reset' : CODES[o.codes]; if (c === 'reset') on = {}; else if (c) Object.assign(on, c); X.say(`Sent to the printer: ${o.label}.${c ? '' : ' This paper doesn\'t show what that one does.'}`); };
    const eject = () => { paper.append(h('hr')); row = 0; sheet++; };
    const line = () => {
      if (at >= lines.length) { halt(); eject(); X.say(`${g.name} is printed.`); return; }
      let t = lines[at++];
      if (t.includes('\f')) { eject(); t = t.replace(/\f/g, ''); }
      t = t.replace(/\t/g, () => ' '.repeat(set.tab));
      paper.append(h('div', {class: Object.keys(on).filter((k) => on[k]).join(' ')}, ' '.repeat(set.left) + t || '\u00a0'));
      if (++row >= (set.page || 56)) eject();
      paper.scrollTop = paper.scrollHeight;
    };
    const halt = () => { clearInterval(timer); timer = null; paint(); };
    const begin = () => {
      if (timer) return;
      if (at >= lines.length) { at = 0; row = 0; sheet = 1; }
      X.say('Printing. F2 suspends it.');
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { while (at < lines.length) line(); line(); return; }
      timer = setInterval(line, 70); paint();
    };
    const number = async (k, title, label, min, max) => { const s = await X.ask({title, label, value: String(set[k]), max: 3}); if (s === null) return; if (!/^\d+$/.test(s) || +s < min || +s > max) { X.beep(); X.say(`A number from ${min} to ${max}, please.`); return; } set[k] = +s; paint(); };
    const v = {title: 'Print', full: true, el: h('section', {class: 'sheet', 'aria-label': 'Print'}, info, box, paper), help: 'F1 starts printing. The numbers send printer codes first.', closed: () => clearInterval(timer),
      buttons: [{key: 'F1', label: 'Begin', class: 'main', act: begin}, {key: 'F2', label: 'Suspend', act: () => { halt(); X.say('Suspended. F1 goes on.'); }}, {key: 'F3', label: 'Cancel', act: () => { at = lines.length; halt(); at = 0; row = 0; sheet = 1; paper.append(h('hr')); paint(); X.say('Cancelled.'); }}, {key: 'F4', label: 'Reset', act: () => { on = {}; set = {page: 0, left: 0, tab: 8, port: 1}; paint(); X.say('The printer is as it was when switched on.'); }},
        {key: 'F5', label: 'Load setup', act: async () => { const all = D.live(D.dir('C', ['MAXX']) || {c: []}).filter((n) => X.matches('*.PDF', n.n)); if (!all.length) { X.beep(); X.say('There are no printer setup files in C:\\MAXX.'); return; } const o = await X.choose({title: 'Printer setup', options: all.map((n) => ({label: n.n, help: 'A printer definition file.'}))}); if (o) { load(o.label); X.say(`${o.label} is loaded.`); } }},
        {key: 'P', label: 'Page length', act: () => number('page', 'Page length', 'Lines on a page. 0 leaves it to the printer.', 0, 200)}, {key: 'L', label: 'Left margin', act: () => number('left', 'Left margin', 'Spaces before each line', 0, 60)}, {key: 'T', label: 'Tab width', act: () => number('tab', 'Tab width', 'Spaces for each tab', 1, 40)}, {key: 'D', label: 'Device', act: () => { set.port = set.port % 3 + 1; paint(); X.say(`Printing goes to Lpt${set.port}. All three lead to this window.`); }}, X.back()],
      keys: (k) => { if (k === 'Escape') { X.close(v); return true; } if (/^[1-9]$/.test(k)) { if (opts[k - 1]) send(opts[k - 1]); return true; } const b = v.buttons.find((x) => x.key.toLowerCase() === k.toLowerCase()); if (!b) return false; b.act(); return true; }};
    load(printer); X.open(v);
  };

  // ---- attributes, date and time, encryption ----
  const utilities = async (f) => {
    const l = f.chosen(), o = await X.choose({title: `Utilities for ${f.words(l)}`, options: [{key: 'A', label: 'Attribute', help: 'Read-only, hidden, system and archive.'}, {key: 'D', label: 'Date & time', help: 'Change the date and time stamp.'}, {key: 'E', label: 'Encrypt', help: 'Scramble files with a key. The same key again puts them right.'}]});
    if (o?.key === 'A') {
      const NAMES = {R: 'Read-only', H: 'Hidden', S: 'System', A: 'Archive'}, now = l[0].node.a || '';
      const boxes = Object.entries(NAMES).map(([k, n], i) => { const b = h('input', {type: 'checkbox', name: k, 'data-focus': i === 0}); b.checked = now.includes(k); return h('p', {class: 'tick'}, h('label', null, b, ` ${n}`)); });
      const go = () => { const a = boxes.map((p) => p.querySelector('input')).filter((b) => b.checked).map((b) => b.name).join(''); l.forEach((r) => { r.node.a = a; }); D.save(); X.close(v); f.again(l[0].name, 'The attributes are set.'); };
      const v = {title: 'Attribute', el: X.frame('Attribute', h('div', {class: 'words'}, boxes)), help: `For ${f.words(l)}. Read-only files can't be changed or erased.`, buttons: [{key: 'F10', label: 'Set', class: 'main', act: go}, X.back('Cancel')], keys: (k) => { if (k === 'F10' || k === 'Enter') go(); else if (k === 'Escape') X.close(v); else return false; return true; }};
      X.open(v);
    } else if (o?.key === 'D') {
      const s = await X.ask({title: 'Date & time', label: 'Year-month-day hour:minute', value: l[0].node.t.replace('T', ' '), max: 16});
      if (s === null) return;
      const m = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})$/.exec(s.trim()), d = m && new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
      if (!m || d.getMonth() !== m[2] - 1 || +m[4] > 23 || +m[5] > 59 || +m[1] < 1980) stop('Write it like 1990-11-10 03:41. DOS starts in 1980.');
      l.forEach((r) => { r.node.t = X.now(d); }); D.save(); f.again(l[0].name, 'The date and time are set.');
    } else if (o?.key === 'E') {
      const key = await X.ask({title: 'Encrypt', label: 'Enter key> up to 56 characters', max: 56});
      if (!key) return;
      let n = 0;
      for (const r of l) { D.write(f.path(r.name), X.scramble(r.node.b, key), {t: r.node.t}); n++; X.fileSaved(f.path(r.name)); }
      f.again(l[0].name, `${n} file${n === 1 ? '' : 's'} run through the key. The same key again puts ${n === 1 ? 'it' : 'them'} back. It's only for show, so don't trust it with real secrets.`);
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
      if (D.get(p).node && await X.letters('Unpack', `${n} is there already. Overwrite it (yn)? [n]`, [{key: 'Y', label: 'Yes', value: 'y'}, {key: 'N', label: 'No', value: 'n'}], 'n') !== 'y') { X.print(`  Skipping: ${n}`); continue; }
      D.write(p, await e.read(), {t: e.t}); X.fileSaved(p); X.print(`  Unpacking: ${n}`);
    }
  };
  const zipTagged = async (f) => {
    const l = f.chosen(), line = await X.ask({title: 'Zip', label: `PKZIP command line, for ${f.words(l)}`, value: `-a ${X.split(l[0].name)[0]}.ZIP`});
    if (!line) return;
    const w = line.trim().split(/\s+/).filter((x) => !x.startsWith('-')); if (!w.length) stop('PKZIP needs a name for the ZIP file.');
    const name = X.cleanName(zipName(w[0]));
    X.say('WAIT'); document.getElementById('message').classList.add('wait');
    try { D.write(f.path(name), await X.zip(l.map((r) => r.node))); } finally { document.getElementById('message').classList.remove('wait'); }
    f.again(name, `${name} is made.`);
    if (!X.config.erase) return;
    if (await X.letters('Zip', `${f.words(l)} packed in ${name}. Erase the original${l.length === 1 ? '' : 's'} (yn)? [n]`, [{key: 'Y', label: 'Yes', value: 'y'}, {key: 'N', label: 'No', value: 'n'}], 'n') === 'y') { l.forEach((r) => D.erase(f.dir(), r.node)); f.again(name, 'Packed, and the originals are erased.'); }
  };

  // ---- XDIR: a note for every file and directory ----
  X.xdir = () => new Promise((done) => {
    const w = D.here(), all = D.live(D.dir(w.drive, w.parts)).slice().sort((a, b) => (!!b.c - !!a.c) || (a.n < b.n ? -1 : 1)), rows = [];
    all.forEach((n, i) => { const id = `note-${i}`, input = h('input', {id, type: 'text', value: n.w || '', maxlength: 60, autocomplete: 'off', 'data-focus': i === 0, oninput: () => { if (input.value) n.w = input.value; else delete n.w; D.save(); }}); rows.push(input); });
    const v = {title: 'Extended directory', full: true, el: h('section', {class: 'sheet', 'aria-label': 'Extended directory'}, h('p', {class: 'where'}, h('b', null, D.path(w.drive, w.parts))), h('div', {class: 'scroll notes'}, all.length ? all.map((n, i) => h('p', null, h('label', {for: `note-${i}`}, n.n, h('small', null, D.isDir(n) ? '<DIR>' : X.commas(D.size(n)))), rows[i])) : h('p', {class: 'empty'}, 'There is nothing in this directory to write notes about.'))),
      help: 'Write a note about each file. The notes are kept as you type.', closed: done, buttons: [X.back('Done')],
      keys: (k, e) => { const i = rows.indexOf(e?.target), to = (n) => rows[Math.max(0, Math.min(rows.length - 1, n))]?.focus(); if (k === 'Escape') X.close(v); else if (k === 'Enter' || k === 'ArrowDown') to(i + 1); else if (k === 'ArrowUp') to(i - 1); else if (k === 'F1') X.tell('XDIR', 'A note goes with its file when the file is moved or renamed. ↑ ↓ and Enter go from note to note, and Esc leaves.'); else return false; return true; }};
    X.open(v);
  });

  // ---- system information ----
  X.system = () => {
    const c = X.config, n = navigator, ua = n.userAgent || '', yes = (b) => (b ? 'on' : 'off');
    const browser = /Firefox\/[\d]+/.exec(ua)?.[0] || /Edg\/[\d]+/.exec(ua)?.[0].replace('Edg', 'Edge') || /(CriOS|Chrome)\/[\d]+/.exec(ua)?.[0].replace('CriOS', 'Chrome') || (/Version\/([\d.]+).*Safari/.exec(ua) ? `Safari ${/Version\/([\d.]+)/.exec(ua)[1]}` : 'A web browser');
    const rows = (l) => h('dl', null, l.map(([a, b]) => [h('dt', null, a), h('dd', null, String(b))]));
    const files = (d) => { let k = 0; D.walk(d, (x) => { if (!D.isDir(x)) k++; }); return k; };
    X.tell('System information', h('div', {class: 'words info'},
      h('h3', null, 'This computer'), rows([['Browser', browser.replace('/', ' ')], ['Screen', `${screen.width} by ${screen.height}`], ['Window', `${innerWidth} by ${innerHeight}`], ['Processors', n.hardwareConcurrency || 'not told'], ['Pointer', window.matchMedia?.('(pointer: coarse)').matches ? 'finger' : 'mouse'], ['Kept in this browser', D.saved ? 'yes' : 'no'], ...D.drives().map((d) => [`Drive ${d}:`, `${X.commas(D.free(d))} of ${X.commas(D.total(d))} bytes free, ${files(d)} files`])]),
      h('h3', null, 'AUTOMAXX'), rows([['Menu file', c.dat], ['Menus', X.menus.menus.length], ['Macros', Object.keys(X.macros).length], ['File manager', yes(c.files)], ['Erasing', yes(c.erase)], ['Way to DOS', yes(c.dos)], ['Quit', yes(c.quit)], ['Security mode', yes(c.secure)], ['Activity log', yes(c.log)], ['Dark screen after', c.blank >= 60 ? 'never' : `${c.blank} minutes`], ['DOS buffer', `${c.buffer} KB`], ['Starting order', c.sort]])));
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
  const accessories = () => X.commands('Accessories', [
    {key: 'C', label: 'Calculator', help: 'Pops up over whatever you are doing.', act: () => X.calculator()}, {key: 'L', label: 'caLendar', help: 'A whole year on one screen.', act: () => X.calendar()},
    {key: 'X', label: 'eXtended Dir', help: 'Write a note about each file in this directory.', act: () => X.xdir()}, {key: 'M', label: 'Macros', help: 'Play one of the macros in your menu file.', act: () => X.pickMacro()}, {key: 'P', label: 'Pick colors', help: 'Change the colors of the screen.', act: () => X.colors()}]);
  const add = (list, c, before) => { const i = list.findIndex((x) => x.key === before); list.splice(i < 0 ? list.length : i, 0, c); };
  add(X.mainCommands, {key: 'A', label: 'Accessories', help: 'Calculator, calendar and the other desk accessories.', act: accessories}, 'B');
  add(X.mainCommands, {key: 'S', label: 'Sysinf', help: 'About this browser and the pretend disks.', act: () => X.system()}, 'V');
  add(X.altCommands, {key: 'C', label: 'Calculator', help: 'Pops up over whatever you are doing.', act: () => X.calculator()}, 'D');
  add(X.altCommands, {key: 'L', label: 'caLendar', help: 'A whole year on one screen.', act: () => X.calendar()}, 'M');
  add(X.altCommands, {key: 'X', label: 'eXtended Dir', help: 'Write a note about each file in this directory.', act: () => X.xdir()}, 'Q');
  X.fileCommands.push(
    {key: 'H', label: 'Hexed', help: 'Change the bytes of a file.', act: (f) => { const r = f.file(); return X.hexEdit(f.path(r.name)); }},
    {key: 'P', label: 'Print', help: 'Print a text file, on paper in a window.', act: (f) => X.printFile(f.path(f.file().name))},
    {key: 'U', label: 'Util', help: 'Attributes, date and time, and encryption.', act: utilities},
    {key: 'Z', label: 'Zip', help: 'Pack the tagged files in a ZIP file.', act: zipTagged});
  X.helpTopics.splice(3, 0, ['The other tools', ['In the file manager:', 'H  hex editor\nP  print, on paper in a window\nU  attributes, date and time, encryption\nZ  pack files in a ZIP', 'V on a ZIP file shows what is inside. PKZIP and PKUNZIP work at the DOS prompt too, and the ZIP files are real ones.', 'Encryption scrambles a file with a key, and the same key again puts it back. It is there to show how it worked, so don\'t trust it with real secrets.', 'The calculator, the calendar and the extended directory are on the Alt menu, and behind A on the menu screen.', 'After three minutes without a touch the screen goes dark, and half a minute later a clock comes on. Any key brings everything back.']]);
})();
