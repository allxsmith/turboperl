// The menu system: the menus from AUTOMAXX.DAT, the commands behind /, the Alt menu, and a form for making menus.
(() => {
  const X = window.MAXX, D = X.disk, {h} = X;
  let at = 0, list, view, box;
  const SELECT = 'Select menu option or press / for commands';

  X.reload = () => {
    X.config = X.readConfig();
    X.menus = X.loadMenus(X.config.dat);
    X.macros = X.menus.macros;
    at = Math.min(at, Math.max(0, X.menus.menus.length - 1));
  };
  // Called after a file is saved: when it is one the menus are built from, build them again.
  X.fileSaved = (path) => {
    const g = X.attempt(() => D.get(path)); if (!g) return;
    const full = D.path(g.drive, g.parts), dat = D.get(X.config.dat);
    if (X.menus.files.includes(full) || full === D.path(dat.drive, dat.parts) || full === 'C:\\MAXX\\MENU.BAT') X.datChanged();
  };
  X.datChanged = () => { X.reload(); draw(); X.applyLook(); };

  const window_ = (title, inside, edge) => h('section', {class: 'window menu', 'aria-label': title}, h('h2', null, `[ ${title} ]`), h('div', {class: 'box'}, inside), edge);
  const draw = (keepAt = 0) => {
    const m = X.menus.menus[at];
    if (!X.config.menu) {
      list = X.list([{key: 'F', label: 'File manager', act: () => X.files()}], {plain: true});
      box.replaceChildren(window_('AUTOMAXX', list.el));
    } else if (!m) {
      list = X.list([
        {key: '1', label: 'Put the sample menus back', help: 'Copies SAMPLE.DAT over your menu file.', act: () => X.attempt(() => { D.write(X.config.dat, X.toBytes(X.SAMPLE)); X.datChanged(); X.settle(); })},
        {key: '2', label: 'Make a first menu yourself', help: 'Opens the form for making menus.', act: () => X.editMenus()}], {plain: true});
      box.replaceChildren(window_('No menus yet', [h('p', null, `There are no menus in ${X.config.dat}.`), list.el]));
    } else {
      list = X.list(m.options.map((o, i) => ({key: `F${i + 1}`, label: o.name, o})), {pick: (x) => run(x.o), plain: true, at: keepAt});
      const frame = window_(m.title, m.options.length ? list.el : h('p', null, 'This menu has no options yet. Choose Change the menus to add some.'), h('p', {class: 'edge'}, `[ Menu ${at + 1} of ${X.menus.menus.length} ]`));
      box.replaceChildren(frame);
    }
    view.title = m?.title || 'AUTOMAXX';
  };
  const show = (n) => { const all = X.menus.menus.length; if (!all) return; at = (n + all) % all; draw(); X.settle(); };
  X.showMenu = (n) => { X.close(X.stack[1]); show(n); };

  const track = (o) => { if (X.config.log) X.attempt(() => { const p = 'C:\\MAXX\\AUTOMAXX.LOG', old = D.get(p).node?.b || ''; D.write(p, old.slice(-20000) + X.toBytes(`${X.now().replace('T', ' ')}  ${o.name}\n`)); }); };

  // Does what the lines under an option say, from the top down.
  const run = async (o, stay) => {
    const said = [], batch = [];
    track(o);
    const go = async () => { if (batch.length) await X.runCommands(batch.splice(0), {stay}); };
    for (const s of o.steps) {
      if (s.k === '?') {
        const p = await X.ask({title: 'Password', label: 'Enter Password', secret: true});
        if (p === null) return;
        if (p.trim().toUpperCase() !== s.v.toUpperCase()) { X.beep(); X.say('Invalid password'); return; }
      } else if (s.k === '&') {
        const v = await X.ask({title: o.name, label: s.v || 'Your answer'});
        if (v === null) return;
        said.push(v);
      } else if (s.k === '+') batch.push(s.v.replace(/&(\d)/g, (m, n) => said[n - 1] ?? ''));
      else if (s.k === '>') {
        await go();
        const n = X.menus.find(s.v);
        if (n < 0) { X.beep(); X.say(`There is no menu called "${s.v}".`); } else show(n);
      } else if (s.k === '!') { await go(); await X.play(s.v); }
    }
    await go();
    if (!o.steps.some((s) => '+>!?&'.includes(s.k))) X.say('This option does nothing yet. Choose Change the menus to give it something to do.');
  };
  // Options with a time (@) run by themselves while the page is open.
  let done = '';
  X.tick = () => {
    const t = X.now().slice(11), day = X.now();
    if (done === day) return;
    const due = [];
    for (const m of X.menus.menus) for (const o of m.options) if (o.steps.some((s) => s.k === '@' && s.v.split(/\s+/).some((x) => x.replace('@', '').padStart(5, '0') === t))) due.push(o);
    if (!due.length || X.dosBusy()) return;
    done = day;
    X.wake?.(); // the reminder is no use behind a dark screen
    (async () => { for (const o of due) await run({...o, steps: o.steps.filter((s) => s.k === '+' || s.k === '!')}); })();
  };

  const noQuit = () => { if (X.config.quit) return false; X.beep(); X.say('Quitting to DOS is switched off in MENU.BAT.'); return true; };
  X.quit = () => {
    if (noQuit()) return;
    X.close(X.stack[1]);
    X.goodbye(`Good-bye from AUTOMAXX at ${new Date().toLocaleTimeString('en-US').toLowerCase()}.  Type menu to return.`);
  };
  // "Select DRIVE", on the bottom lines: press the letter, or move to it and press Enter.
  X.askDrive = () => new Promise((done) => {
    const all = D.drives(); let i = all.indexOf(D.state.drive), got = null;
    const row = h('div', {class: 'drives'});
    const pick = (d) => { got = d; X.close(v); };
    const paint = () => row.replaceChildren(...all.map((d, n) => h('button', {type: 'button', 'data-item': true, class: n === i ? 'on' : null, 'data-focus': n === i, tabindex: n === i ? 0 : -1, 'aria-label': `Drive ${d}, ${D.state.drives[d].label}`, onclick: () => pick(d)}, d)));
    const go = (n) => { i = (i + n + all.length) % all.length; paint(); X.focus(); };
    const v = {title: 'Select DRIVE', el: h('section', {class: 'dock', role: 'dialog', 'aria-label': 'Select DRIVE'}, h('p', null, 'Select DRIVE'), row), help: '', closed: () => done(got), buttons: [X.back('Cancel')],
      keys: (k) => { const d = k.toUpperCase(); if (all.includes(d)) pick(d); else if (k === 'ArrowRight' || k === ' ') go(1); else if (k === 'ArrowLeft') go(-1); else if (k === 'Enter') pick(all[i]); else if (k === 'Escape') X.close(v); else return false; return true; }};
    paint(); X.open(v);
  });
  const drive = async () => {
    const d = await X.askDrive();
    if (d) { D.state.drive = d; D.save(); X.settle(); }
    return !!d;
  };
  X.pickDrive = drive;
  X.chdir = async () => { const p = await X.tree(); if (p) { X.attempt(() => D.go(p.drive, p.parts)); X.settle(); } };
  X.bw = () => { D.state.look.mode = D.state.look.mode === 'bw' ? undefined : 'bw'; if (!D.state.look.mode) delete D.state.look.mode; D.save(); X.applyLook(); };

  // The commands behind /, in his order and his words. tools.js adds its own.
  X.mainCommands = [
    {key: 'B', label: 'BW/CO', help: 'toggle between black & white and multi-colors', act: () => X.bw()},
    {key: 'C', label: 'ChDir', help: 'change directory on current drive', act: () => X.chdir()},
    {key: 'D', label: 'Dos shell', help: 'DOS command interpreter', act: () => X.dos()},
    {key: 'F', label: 'Files', help: 'enter file manager and DOS shell', act: () => X.files()},
    {key: 'H', label: 'Help', help: 'access online manual', act: () => X.help()},
    {key: 'L', label: 'Logged', help: 'change logged drive', act: () => drive()},
    {key: 'R', label: 'Rebuild tree', help: 'force a rebuild of tree data file', act: () => X.rebuild()},
    {key: 'V', label: 'Version', help: 'display license and copyright screen', act: () => X.version()},
    {key: 'W', label: 'Where', help: 'find files on current disk', act: () => X.findFile()},
    {key: 'Q', label: 'Quit', help: 'exit AUTOMAXX and return to DOS', act: () => X.quit()},
  ];
  X.altCommands = [
    {key: 'D', label: 'Dos', help: 'DOS command interpreter', act: () => X.dos()},
    {key: 'H', label: 'Help', help: 'access online manual', act: () => X.help()},
    {key: 'M', label: 'Macros', help: 'play one of the macros in your menu file', act: () => X.pickMacro()},
    {key: 'Q', label: 'Quit', help: 'exit AUTOMAXX and return to DOS', act: () => X.quit()},
    {key: 'R', label: 'Rebuild tree', help: 'force a rebuild of tree data file', act: () => X.rebuild()},
    {key: 'V', label: 'Volume', help: 'change the volume label', act: () => X.volume()},
    {key: 'W', label: 'Where is', help: 'find files on current disk', act: () => X.findFile()},
  ];
  X.altMenu = () => { if (X.top().title !== 'ALT menu') X.commands('ALT menu', X.altCommands); };
  X.altKey = (l) => { const c = X.altCommands.find((x) => x.key === l); if (!c) return false; c.act(); return true; };
  X.pickMacro = async () => {
    const all = Object.entries(X.macros).sort();
    if (!all.length) { X.say('There are no macros yet. A line like ^L "\\0\\0" in AUTOMAXX.DAT makes one.'); return; }
    const o = await X.choose({title: 'Macros', options: all.map(([k, v]) => ({key: k, label: v, help: `The same as Ctrl and ${k}, where the browser lets that through.`, v}))});
    if (o) await X.play(o.v);
  };
  X.volume = async () => {
    const d = D.state.drive, v = await X.ask({title: 'Volume label', label: `Rename volume ${D.state.drives[d].label || '(no label)'} to:`, max: 11});
    if (v?.trim()) { D.state.drives[d].label = v.trim().toUpperCase(); D.save(); X.settle(); X.say(`Drive ${d}: is ${D.state.drives[d].label} now`); }
  };

  const commands = () => X.commands('Commands', X.mainCommands);
  const bar = (id) => document.getElementById(id);
  X.drawBar = () => {
    const root = X.stack.length === 1 || !X.stack.some((v, i) => i && v.full), now = [...X.stack].reverse().find((v) => v.full) || X.top(), w = D.here();
    const [name, words] = now.head || ['', now.title];
    bar('bar').className = root ? 'root' : 'dark';
    bar('title').replaceChildren(...(root ? ['AUTOMAXX v3.41 on the web', h('span', {class: 'long', style: 'color: inherit'}, ' (c) 1986-90 The Computer Enhancement Group.')] : [name && h('span', null, `${name}: `), words]).filter(Boolean));
    bar('time').hidden = !!now.alone;
    bar('status').hidden = !root; bar('hint').hidden = !root;
    bar('status').replaceChildren(h('span', null, new Date().toLocaleDateString('en-US', {weekday: innerWidth < 480 ? 'short' : 'long', month: innerWidth < 480 ? 'short' : 'long', day: 'numeric', year: 'numeric'}).replace(',', ' ')), h('span', null, D.path(w.drive, w.parts)));
    bar('hint').textContent = X.stack.length > 1 ? '\u00a0' : 'Press  <alt> H  for Help';
  };

  X.startMenu = () => {
    X.reload();
    box = h('div', {class: 'menus'});
    view = {
      el: box, title: 'AUTOMAXX', full: true, help: () => (X.config.menu && X.menus.menus.length ? SELECT : 'Press / for commands'), right: commands,
      buttons: () => {
        const many = X.menus.menus.length > 1 && !X.config.secure && X.config.menu;
        return [{key: '/', label: 'Commands', act: commands}, {key: 'F', label: 'File manager', act: () => X.files()}, {key: 'X', label: 'eXecute DOS', act: () => X.dos()}, {label: 'ALT menu', act: () => X.altMenu()}, {key: 'H', label: 'Help', act: () => X.help()},
          many && {label: '◄ Previous', say: 'Previous menu', act: () => show(at - 1)}, many && {label: 'Next ►', say: 'Next menu', act: () => show(at + 1)},
          X.config.menu && {label: 'Change the menus', class: 'main', act: () => X.editMenus()}, {label: 'Your setup', class: 'main', act: () => X.setup()}];
      },
      keys: (k, e) => {
        const turn = !X.config.secure && X.config.menu, n = /^F[1-8]$/.test(k) ? +k.slice(1) : /^[1-8]$/.test(k) ? +k : 0, m = X.menus.menus[at];
        if (k === '+' && m && X.config.menu) run(m.options[list.at] || {name: '', steps: []}, true);
        else if (k === '/') commands();
        else if ((k === 'ArrowRight' || k === 'PageDown' || k === 'F10') && turn) show(at + 1);
        else if ((k === 'ArrowLeft' || k === 'PageUp' || k === 'F9') && turn) show(at - 1);
        else if (k === 'Home' && turn) show(0);
        else if (k === 'End' && turn) show(X.menus.menus.length - 1);
        else if (n && m && X.config.menu) { if (!m.options[n - 1]) return false; list.to(n - 1); run(m.options[n - 1]); }
        else if (list.keys(k, e)) return true;
        else if (/^x$/i.test(k)) X.dos();
        else { const c = X.mainCommands.find((x) => x.key === k.toUpperCase()); if (!c) return false; c.act(); }
        return true;
      },
    };
    draw(); X.open(view);
  };

  // ---- making menus without knowing the format ----
  const KINDS = [['run', 'Run DOS commands'], ['menu', 'Go to another menu'], ['program', 'Open a program'], ['file', 'Open a file to read or change'], ['keys', 'Press some keys for me'], ['lines', 'Something else: write the lines myself']];
  const PROGRAMS = [['pegs', 'Peg puzzle solver'], ['notepad', 'The notepad in a tab'], ['webtoy', 'TRI Webtoy'], ['calc', 'Calculator'], ['calendar', 'Calendar'], ['setup', 'Pick your own colors']];
  const plain = (steps) => steps.filter((s) => !';^$'.includes(s.k));
  // Reads an option's lines back into the form, or says it needs the plain lines.
  const toForm = (o) => {
    const s = plain(o.steps), f = {name: o.name, pass: '', times: '', ask: [], back: true, kind: 'run', value: ''};
    let i = 0;
    if (s[i]?.k === '?') f.pass = s[i++].v;
    if (s[i]?.k === '@') f.times = s[i++].v;
    while (s[i]?.k === '&') f.ask.push(s[i++].v);
    let cmds = s.slice(i), m;
    const lines = {...f, kind: 'lines', value: plain(o.steps).map((x) => x.k + x.v).join('\n')};
    if (!cmds.length) return f;
    if (cmds.length === 1 && cmds[0].k === '>') return {...f, kind: 'menu', value: cmds[0].v};
    if (cmds.length === 1 && cmds[0].k === '!') return {...f, kind: 'keys', value: cmds[0].v};
    if (cmds.some((x) => x.k !== '+')) return lines;
    cmds = cmds.map((x) => x.v);
    f.back = /^\s*menu\s*$/i.test(cmds[cmds.length - 1]);
    if (f.back) cmds.pop();
    if (f.back && cmds.length === 1 && PROGRAMS.some(([p]) => p === cmds[0].trim().toLowerCase())) return {...f, kind: 'program', value: cmds[0].trim().toLowerCase()};
    if (f.back && cmds.length === 1 && (m = /^\s*ed\s+(\S+)\s*$/i.exec(cmds[0]))) return {...f, kind: 'file', value: m[1]};
    if (f.back) { if (/^\s*pause\s*$/i.test(cmds[cmds.length - 1] || '')) cmds.pop(); else return lines; }
    return {...f, value: cmds.join('\n')};
  };
  const fromForm = (f, old) => {
    const s = [], keep = (old?.steps || []).filter((x) => ';^$'.includes(x.k));
    if (f.kind === 'lines') {
      const got = X.parseDat(`%x\n*x\n${f.value}`);
      if (got.problems.length || got.menus.length !== 1 || got.menus[0].options.length !== 1) throw new X.Oops(got.problems[0]?.replace(/^Line (\d+)/, (m, n) => `Line ${n - 2}`) || 'Lines that start with % or * belong in the text of the whole file.');
      return [...keep, ...got.menus[0].options[0].steps];
    }
    if (f.pass) s.push({k: '?', v: f.pass});
    if (f.times) {
      const t = f.times.trim().split(/[\s,]+/);
      if (!t.every((x) => /^@?([01]?\d|2[0-3]):[0-5]\d$/.test(x))) throw new X.Oops('Write the time like 13:15, or a few of them with spaces between.');
      s.push({k: '@', v: t.map((x) => (x.startsWith('@') ? x : `@${x}`)).join(' ').replace(/^@/, '')});
    }
    f.ask.forEach((a) => s.push({k: '&', v: a}));
    const add = (v) => s.push({k: '+', v});
    if (f.kind === 'menu') s.push({k: '>', v: f.value});
    else if (f.kind === 'keys') s.push({k: '!', v: f.value});
    else if (f.kind === 'program') { add(f.value); add('menu'); }
    else if (f.kind === 'file') { if (!f.value.trim()) throw new X.Oops('Say which file, like c:\\readme.txt'); add(`ed ${f.value.trim()}`); add('menu'); }
    else { f.value.split('\n').map((x) => x.trim()).filter(Boolean).forEach(add); if (f.back) { add('pause'); add('menu'); } }
    return [...keep, ...s];
  };

  const field = (id, label, el, note) => { el.id = id; return h('p', {class: 'field'}, h('label', {for: id}, label), el, note && h('small', null, note)); };
  const text = (value, max, more) => h('input', {type: 'text', value, maxlength: max, autocomplete: 'off', spellcheck: 'false', ...more});
  const choice = (options, value) => h('select', {value}, options.map(([v, l]) => h('option', {value: v}, l)));

  const optionForm = (file, menu, old) => new Promise((done) => {
    let f = old ? toForm(old) : {name: '', pass: '', times: '', ask: [], back: true, kind: 'run', value: ''}, got = null, fresh = null;
    const name = text(f.name, X.MOST.name, {'data-focus': true}), kind = choice(KINDS, f.kind), pass = text(f.pass, 40), times = text(f.times.replace(/@/g, ''), 60, {placeholder: '13:15'}), ask = h('textarea', {rows: 2, value: f.ask.join('\n'), spellcheck: 'false'});
    const back = h('input', {type: 'checkbox'}); back.checked = f.back;
    const spot = h('div'), more = h('details', null, h('summary', null, 'Password, time and questions'),
      field('o-pass', 'Password to ask for', pass, 'Anyone using this browser can read it in the menu file, so don\'t use a real one.'),
      field('o-times', 'Run by itself at', times, 'While this page is open. 24-hour time.'),
      field('o-ask', 'Questions to ask first, one to a line', ask, 'The answers go where you write &1, &2 and so on.'));
    more.open = !!(f.pass || f.times || f.ask.length);
    let value;
    const swap = (v) => {
      fresh = null;
      const k = kind.value;
      if (k === 'menu') {
        const names = file.menus.map((m) => [m.title, m.title]);
        if (v && !names.some(([n]) => n.toLowerCase() === v.toLowerCase())) names.push([v, `${v} (not made yet)`]);
        value = choice([...names, ['\n', 'A new menu…']], names.find(([n]) => n.toLowerCase() === (v || '').toLowerCase())?.[0] || names[0]?.[0] || '\n');
        fresh = text('', X.MOST.name);
        const row = field('o-new', 'Title of the new menu', fresh);
        const look = () => { row.hidden = value.value !== '\n'; };
        value.addEventListener('change', look); look();
        spot.replaceChildren(field('o-value', 'Which menu', value), row);
      } else if (k === 'program') { value = choice(PROGRAMS, PROGRAMS.some(([p]) => p === v) ? v : 'pegs'); spot.replaceChildren(field('o-value', 'Which program', value)); }
      else if (k === 'file') { value = text(v || 'c:\\readme.txt', 100); spot.replaceChildren(field('o-value', 'Where the file is', value, 'A name that isn\'t there yet starts a new file.')); }
      else if (k === 'keys') { value = text(v || '', 128); spot.replaceChildren(field('o-value', 'The keys', value, '\\1 to \\9 and \\0 are F1 to F10, \\| is Enter and \\[ is Esc. MACROS.DOC on drive C: lists the rest.')); }
      else {
        value = h('textarea', {rows: 4, value: v || '', spellcheck: 'false', autocapitalize: 'off'});
        spot.replaceChildren(field('o-value', k === 'lines' ? 'The lines, as they stand in the file' : 'The commands, one to a line', value, k === 'lines' ? '+ command, > menu, ? password, @ time, & question, ! keys' : 'Like DIR C:\\LETTERS or TYPE C:\\README.TXT'),
          k === 'run' && h('p', {class: 'tick'}, h('label', null, back, ' Wait for a key, then come back to the menu')));
      }
      more.hidden = k === 'lines';
    };
    kind.addEventListener('change', () => swap(kind.value === 'lines' ? X.attempt(() => fromForm(read(), null).map((s) => s.k + s.v).join('\n')) || '' : ''));
    let last = f.kind;
    const read = () => ({name: name.value.trim(), kind: last, value: value?.value ?? '', pass: pass.value.trim(), times: times.value.trim(), ask: ask.value.split('\n').map((x) => x.trim()).filter(Boolean), back: back.checked});
    kind.addEventListener('change', () => { last = kind.value; });
    swap(f.value);
    const save = () => X.attempt(() => {
      f = read();
      if (!f.name) throw new X.Oops('Give the option a name first.');
      if (f.kind === 'menu' && f.value === '\n') {
        f.value = fresh.value.trim();
        if (!f.value) throw new X.Oops('Give the new menu a title.');
        if (!file.menus.some((m) => m.title.toLowerCase() === f.value.toLowerCase())) {
          if (file.menus.length >= X.MOST.menus) throw new X.Oops(`There can be ${X.MOST.menus} menus.`);
          file.menus.push({title: f.value, notes: [], options: [{name: `Back to ${menu.title}`.slice(0, X.MOST.name), steps: [{k: '>', v: menu.title}]}]});
        }
      }
      got = {name: f.name.replace(/^[*%]+/, ''), steps: fromForm(f, old)}; X.close(v);
    });
    const v = {title: old ? 'Change an option' : 'New option', full: true, help: 'Fill it in and choose Save.', closed: () => done(got),
      el: h('section', {class: 'sheet form', 'aria-label': 'An option in the menu'}, h('h2', null, old ? 'Change an option' : 'New option'), h('form', {onsubmit: (e) => { e.preventDefault(); save(); }},
        field('o-name', 'What it says in the menu', name), field('o-kind', 'What it does', kind), spot, more)),
      buttons: [{key: 'F10', label: 'Save', class: 'main', act: save}, X.back('Cancel')],
      keys: (k, e) => { if (k === 'F10' || (k === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text')) save(); else if (k === 'Escape') X.close(v); else return false; return true; }};
    X.open(v);
  });

  X.editMenus = async () => {
    const path = X.config.dat;
    let raw = '';
    try { raw = D.read(path); } catch { /* a first menu file */ }
    if (X.sealed(raw)) { X.tell('Encrypted', 'This menu file is encrypted, so only AUTOMAXX can read it. Change the original and encrypt it again.'); return; }
    let file = X.parseDat(X.toText(raw));
    const main = X.menus.menus[at], n = Math.max(0, file.menus.findIndex((m) => m.title === main?.title));
    const keep = () => X.attempt(() => { D.write(path, X.toBytes(X.writeDat(file))); X.datChanged(); return true; });
    const saved = (words) => { if (keep()) { redraw(); X.settle(); X.say(words); } };
    const el = h('div', {class: 'sheet form'});
    let mine = n;
    const icon = (say, sign, act, off) => h('button', {type: 'button', 'aria-label': say, title: say, disabled: off, onclick: act}, sign);
    const swap = (a, i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
    const addMenu = async () => {
      if (file.menus.length >= X.MOST.menus) { X.beep(); X.say(`There can be ${X.MOST.menus} menus.`); return; }
      const t = (await X.ask({title: 'New menu', label: 'Title of the menu', max: X.MOST.name}))?.trim();
      if (!t) return;
      if (file.menus.some((m) => m.title.toLowerCase() === t.toLowerCase())) { X.beep(); X.say('There is already a menu with that title.'); return; }
      file.menus.push({title: t, notes: [], options: []}); mine = file.menus.length - 1;
      saved(`${t} is made. Add its first option.`);
    };
    const redraw = () => {
      const m = file.menus[mine];
      const pick = choice(file.menus.map((x, i) => [i, `${i + 1}. ${x.title}`]), mine);
      pick.addEventListener('change', () => { mine = +pick.value; redraw(); X.settle(); });
      el.replaceChildren(h('h2', null, 'Change the menus'), h('div', {class: 'body'},
        m && field('m-pick', 'Menu', pick),
        m && h('ol', {class: 'rows'}, m.options.map((o, i) => h('li', null,
          h('button', {type: 'button', class: 'name', 'data-focus': i === 0, onclick: async () => { const x = await optionForm(file, m, o); if (x) { m.options[i] = x; saved('Changed, and kept.'); } }}, h('span', null, `F${i + 1} `), o.name),
          icon(`Move ${o.name} up`, '▲', () => { swap(m.options, i, i - 1); saved('Moved up.'); }, i === 0),
          icon(`Move ${o.name} down`, '▼', () => { swap(m.options, i, i + 1); saved('Moved down.'); }, i === m.options.length - 1),
          icon(`Take ${o.name} out`, '✕', async () => { if (await X.letters('Take out an option', `Take "${o.name}" out of the menu?`, [{key: 'Y', label: 'Yes, take it out', value: 'y'}, {key: 'N', label: 'No, leave it', value: 'n'}], 'n') === 'y') { m.options.splice(i, 1); saved('Taken out.'); } })))),
        h('p', {class: 'actions'},
          m && h('button', {type: 'button', class: 'main', disabled: m.options.length >= X.MOST.options, onclick: async () => { const x = await optionForm(file, m, null); if (x) { m.options.push(x); saved(`${x.name} is in the menu.`); } }}, m.options.length >= X.MOST.options ? 'A menu holds eight options' : 'Add an option'),
          h('button', {type: 'button', onclick: addMenu}, 'New menu'),
          m && h('button', {type: 'button', onclick: async () => {
            const t = (await X.ask({title: 'Rename the menu', label: 'New title', value: m.title, max: X.MOST.name}))?.trim();
            if (!t || t === m.title) return;
            if (file.menus.some((x) => x !== m && x.title.toLowerCase() === t.toLowerCase())) { X.beep(); X.say('There is already a menu with that title.'); return; }
            for (const x of file.menus) for (const o of x.options) for (const s of o.steps) if (s.k === '>' && s.v.toLowerCase() === m.title.toLowerCase()) s.v = t;
            m.title = t; saved('Renamed, and every option that goes there knows the new title.');
          }}, 'Rename'),
          m && h('button', {type: 'button', disabled: mine === 0, onclick: () => { file.menus.unshift(...file.menus.splice(mine, 1)); mine = 0; saved('This menu comes first now.'); }}, 'Make it the first'),
          m && h('button', {type: 'button', onclick: async () => {
            if (await X.letters('Delete the menu', `Delete "${m.title}" and its ${m.options.length} options?`, [{key: 'Y', label: 'Yes, delete it', value: 'y'}, {key: 'N', label: 'No, leave it', value: 'n'}], 'n') !== 'y') return;
            file.menus.splice(mine, 1); mine = 0; saved(`${m.title} is gone.`);
          }}, 'Delete the menu')),
        X.menus.problems.length ? h('div', {class: 'problems'}, h('p', null, 'Worth a look:'), h('ul', null, X.menus.problems.slice(0, 8).map((p) => h('li', null, p)))) : null,
        h('p', {class: 'note'}, `All of this is kept in ${path.toUpperCase()}, a plain text file in the format of the 1990 manual.`)));
    };
    redraw();
    X.open({title: 'Change the menus', full: true, el, help: 'Pick an option to change it. Every change is kept as you make it.', closed: () => { if (file.menus[mine]) { const i = X.menus.find(file.menus[mine].title); if (i >= 0) at = i; } draw(); },
      buttons: [{key: 'T', label: 'The file as text', act: async () => { await X.edit(path); file = X.parseDat(X.toText(X.attempt(() => D.read(path)) || '')); mine = Math.min(mine, Math.max(0, file.menus.length - 1)); redraw(); X.settle(); }}, X.back('Done')],
      keys: (k, e) => { if (k === 'Escape') X.close(); else if (/^t$/i.test(k) && !X.typing(e.target)) X.top().buttons[0].act(); else return false; return true; }});
  };
})();
