// The file manager, the directory tree, the finder and the editor (manual, pages 16, 17 and 25 to 31),
// laid out like the screens of the 1990 program.
(() => {
  const X = window.MAXX, D = X.disk, {h} = X;
  let mask = '*.*', sort = null, view = null;

  // t=spnaseag in MENU.BAT: Sort, Primary, Name, Ascending, Secondary, Ext, Ascending, Go.
  X.readSort = (s) => { const m = /^s?p([nedsa])([ad])(?:s([nedsa])([ad]))?g?$/.exec(s || ''); return m ? {p: m[1], pd: m[2], s: m[3] || 'n', sd: m[4] || 'a'} : {p: 'n', pd: 'a', s: 'e', sd: 'a'}; };
  const compare = (x) => {
    const of = {n: (f) => X.split(f.n)[0], e: (f) => X.split(f.n)[1], d: (f) => f.t, s: (f) => D.size(f), a: (f) => f.a || ''};
    const by = (k, d) => (a, b) => { const u = of[k](a), v = of[k](b); return (u < v ? -1 : u > v ? 1 : 0) * (d === 'd' ? -1 : 1); };
    const one = by(x.p, x.pd), two = by(x.s, x.sd);
    return (a, b) => one(a, b) || two(a, b);
  };

  const coarse = () => !!window.matchMedia?.('(pointer: coarse)').matches;
  X.files = (start) => {
    if (!X.config.files) { X.beep(); X.say('Access denied: the file manager is switched off in MENU.BAT'); return; }
    if (view) { const above = X.stack[X.stack.indexOf(view) + 1]; if (above) X.close(above); view.go(start); return; }
    sort ??= X.readSort(X.config.sort);
    const tags = new Set(), body = h('tbody'), panel = h('div', {class: 'panel'});
    let rows = [], at = 0, search = null, before = '', total = [];

    const here = () => D.here(), dir = () => { const w = here(); return D.dir(w.drive, w.parts); };
    const path = (n) => { const w = here(); return D.join(w.drive, w.parts, n); };
    const load = (name) => {
      const w = here(), a = X.config.attr, id = `${w.drive}:${w.parts.join('\\')}`;
      total = D.live(dir()).filter((n) => !D.isDir(n));
      const files = total.filter((n) => X.matches(mask, n.n) && !(/R/.test(n.a || '') && !(a & 1)) && !(/H/.test(n.a || '') && !(a & 2)) && !(/S/.test(n.a || '') && !(a & 4)));
      if (sort !== 'none') files.sort(compare(sort));
      if (id !== before) { tags.clear(); before = id; at = 0; }
      for (const t of tags) if (!files.some((n) => n.n === t)) tags.delete(t);
      rows = files.map((node) => ({node, name: node.n}));
      const i = rows.findIndex((r) => r.name === name);
      at = Math.max(0, Math.min(i >= 0 ? i : at, rows.length - 1));
      paint();
    };
    const sum = (l) => X.commas(l.reduce((s, r) => s + D.size(r), 0));
    const date = (t) => `${String(+t.slice(5, 7)).padStart(2)}-${t.slice(8, 10)}-${t.slice(2, 4)}`;
    const time = (t) => { const c = +t.slice(11, 13); return `${String(c % 12 || 12).padStart(2)}:${t.slice(14, 16)} ${c < 12 ? 'am' : 'pm'}`; };
    const marks = (a = '') => [...'RHSA'].map((x) => (a.includes(x) ? x.toLowerCase() : '.')).join('');
    const paint = () => {
      const w = here(), tagged = rows.filter((r) => tags.has(r.name)), one = (label, value, c) => h('p', {class: c}, label, value != null && h('b', null, value));
      view && (view.head = ['Path', D.path(w.drive, w.parts)]);
      panel.replaceChildren(one('FILTER: ', mask), one(`DISK: ${w.drive}: `, D.state.drives[w.drive].label, 'gap'),
        one(' Capacity', null, 'more'), one('   Bytes:', X.commas(D.total(w.drive)), 'more'), one(' Available', null), one('   Bytes:', X.commas(D.free(w.drive))),
        one('DIRECTORY', null, 'gap more'), one(' Total', null, 'more'), one('   Files:', total.length, 'more'), one('   Bytes:', sum(total), 'more'), one(' Matching', null), one('   Files:', rows.length), one('   Bytes:', sum(rows.map((r) => r.node)), 'more'),
        one(' Tagged', null), one('   Files:', tagged.length), one('   Bytes:', sum(tagged.map((r) => r.node))));
      body.replaceChildren(...rows.map((r, i) => {
        const on = i === at, tag = tags.has(r.name), [a, b] = X.split(r.name);
        return h('tr', {class: [on && 'on', tag && 'tagged'].filter(Boolean).join(' '), tabindex: on ? 0 : -1, 'data-focus': on, 'aria-selected': String(tag),
          'aria-label': `${r.name}, ${X.commas(D.size(r.node))} bytes, ${date(r.node.t)}${r.node.a ? `, attributes ${marks(r.node.a)}` : ''}${tag ? ', tagged' : ''}`,
          onclick: () => { at = i; toggle(); }, ondblclick: () => { at = i; enter(); }},
          h('td', {class: 'tag', 'aria-hidden': 'true'}, tag ? '►' : ' '), h('td', {class: 'n'}, `${a.padEnd(8)}.${b.padEnd(3)}`),
          h('td', {class: 's'}, X.commas(D.size(r.node))), h('td', {class: 'd'}, date(r.node.t)), h('td', {class: 't'}, time(r.node.t)), h('td', {class: 'a'}, marks(r.node.a)));
      }));
      empty.hidden = rows.length > 0;
      empty.textContent = total.length ? 'no files matching current mask' : `No files in this directory. C changes to another one: ${D.live(dir()).filter(D.isDir).map((n) => n.n).join(', ') || 'go up the tree'}`;
    };
    const point = (i) => { if (!rows.length) return; at = Math.max(0, Math.min(rows.length - 1, i)); paint(); X.focus(); };
    const cur = () => rows[at];
    const toggle = (down) => { const r = file(); if (tags.has(r.name)) tags.delete(r.name); else tags.add(r.name); if (down && at < rows.length - 1) at++; paint(); X.focus(); };
    const file = () => { const r = cur(); if (!r) throw new X.Oops('There is no file here to do that to.'); return r; };
    // The tagged files. With none tagged, the one the marker is on, which the question that follows names.
    const chosen = () => { const t = rows.filter((r) => tags.has(r.name)); return t.length ? t : [file()]; };
    const words = (l) => (l.length === 1 ? l[0].name : `${l.length} files`);
    const again = (name, say) => { load(name); X.settle(); if (say) X.say(say); };

    const enter = () => X.attempt(() => {
      const r = file();
      if (/^(EXE|COM|BAT)$/.test(X.split(r.name)[1])) { X.runFile(r.name).then(() => { if (view) again(r.name); }); return; }
      look(r);
    });
    const look = (r) => {
      if (X.split(r.name)[1] === 'ZIP' && X.lookInZip) return X.lookInZip(path(r.name));
      return X.edit(path(r.name), {look: true});
    };
    const send = async (move) => {
      const l = chosen(), d = await X.askDrive();
      if (!d) return;
      const p = await X.tree({drive: d});
      if (!p) return;
      const to = D.path(p.drive, p.parts), word = move ? 'Move' : 'Copy';
      const a = await X.letters(word, `${word} the following files to ${to}?`, [
        {key: 'Y', label: 'Yes', value: 'y', help: 'overwrite matching files'}, {key: 'C', label: 'Conditional', value: 'c', help: 'do not overwrite matching files'},
        {key: 'M', label: 'Modified', value: 'm', help: 'overwrite modified matching files'}, {key: 'N', label: 'No', value: 'n', help: 'cancel'}], 'y', l.map((r) => r.name));
      if (!a || a === 'n') return;
      let n = 0, skipped = 0;
      try {
        for (const r of l) {
          const t = D.join(p.drive, p.parts, r.name), there = D.get(t).node;
          if (there && (a === 'c' || (a === 'm' && !(r.node.t > there.t)))) { skipped++; continue; }
          if (move) D.move(path(r.name), t); else D.copy(path(r.name), t);
          tags.delete(r.name); n++; X.fileSaved(t); X.fileSaved(path(r.name));
        }
        again(undefined, `${n} file${n === 1 ? '' : 's'} ${move ? 'moved' : 'copied'} to ${to}${skipped ? `, ${skipped} left alone` : ''}`);
      } catch (e) { again(); X.beep(); X.say(`${n} done, then: ${e.message}`); }
    };
    const erase = async () => {
      if (!X.config.erase) throw new X.Oops('Access denied: erasing is switched off in MENU.BAT');
      const l = chosen(), a = await X.letters('Erase', 'Erase the following files?', [
        {key: 'Y', label: 'Yes', value: 'y', help: 'erase files. <Tab> can bring them back'}, {key: 'W', label: 'Wipe', value: 'w', help: 'wipe files with zeros, then erase them for good'}, {key: 'N', label: 'No', value: 'n', help: 'cancel'}], 'n', l.map((r) => r.name));
      if (a !== 'y' && a !== 'w') return;
      let n = 0;
      const names = l.map((r) => path(r.name));
      try { for (const r of l) { D.erase(dir(), r.node, a === 'w'); tags.delete(r.name); n++; } again(undefined, `${n} file${n === 1 ? '' : 's'} ${a === 'w' ? 'wiped' : 'erased. <Tab> brings them back'}`); }
      catch (e) { again(); X.beep(); X.say(e.message); }
      names.forEach(X.fileSaved);
    };
    const unerase = async () => {
      const w = here(), gone = D.erased(dir());
      if (!gone.length) { X.beep(); X.say('Nothing erased in this directory can be brought back'); return; }
      const o = await X.choose({title: 'Unerase', options: gone.reverse().slice(0, 20).map((n) => ({label: n.n, tail: D.isDir(n) ? '<DIR>' : `${X.commas(D.size(n))}`, help: D.isDir(n) ? 'A removed directory.' : 'An erased file.', n}))});
      if (o) X.attempt(() => { D.unerase(w.drive, dir(), o.n); again(o.n.n, `${o.n.n} is back.`); X.fileSaved(path(o.n.n)); });
    };
    const rename = async () => {
      const r = file(), v = await X.ask({title: 'Rename', label: `Rename ${r.name} to:`, value: r.name, max: 12});
      if (v === null) return;
      X.attempt(() => { const old = path(r.name), t = D.rename(old, v); tags.delete(r.name); again(t, `${r.name} is now ${t}`); X.fileSaved(old); X.fileSaved(path(t)); });
    };
    const bak = async () => {
      const r = file(), v = await X.ask({title: 'Backup', label: `To make a copy of ${r.name} to this directory enter different file name`, value: `${X.split(r.name)[0]}.BAK`, max: 12});
      if (v === null) return;
      X.attempt(() => {
        const n = X.cleanName(v), t = path(n), there = D.get(t).node;
        if (there === r.node) throw new X.Oops('a file cannot be copied onto itself');
        if (there) throw new X.Oops('A file with that name already exists');
        D.copy(path(r.name), t); again(n, `${r.name} is copied as ${n}`);
      });
    };
    const filter = async () => { const v = await X.ask({title: 'Filter', label: 'Enter file mask', value: mask, max: 12}); if (v !== null) { mask = v.trim().toUpperCase() || '*.*'; again(); } };
    const find = () => {
      let typed = '';
      const input = h('input', {id: 'search', size: 14, type: 'text', 'data-focus': true, autocomplete: 'off', spellcheck: 'false', maxlength: 12});
      const next = (from) => { const n = rows.findIndex((r, i) => i >= from && r.name.startsWith(typed)), m = n < 0 ? rows.findIndex((r) => r.name.startsWith(typed)) : n; if (m < 0) { X.beep(); X.say(`No name starts with ${typed}.`); return false; } at = m; paint(); view.el.querySelector('tr.on')?.scrollIntoView?.({block: 'nearest'}); return true; };
      input.addEventListener('input', () => {
        const v = input.value.trim().toUpperCase(), grew = v.length > typed.length, old = typed;
        typed = v; if (!typed) return;
        if (!next(at) && grew) { typed = old; input.value = old; }
      });
      search = {title: 'Name search', el: h('div', {class: 'dock'}, h('div', {class: 'type'}, h('label', {for: 'search'}, 'name search'), input)), help: '',
        buttons: [{key: '<space>', label: '- next match', act: () => typed && next(at + 1)}, {key: '◄┘', label: '- reset', act: () => X.close(search)}],
        keys: (k) => { if (k === ' ') { if (typed) next(at + 1); } else if (/^(Enter|Escape|ArrowUp|ArrowDown)$/.test(k)) X.close(search); else return false; return true; }};
      X.open(search);
    };
    const pickSort = async () => {
      const x = await X.sortMenu(sort === 'none' ? X.readSort(X.config.sort) : sort);
      if (x) { sort = x; again(cur()?.name); }
    };
    const tagMenu = async () => {
      const set = (l) => { tags.clear(); l.forEach((r) => tags.add(r.name)); }, add = (l) => l.forEach((r) => tags.add(r.name));
      const i = at;
      const o = await X.choose({title: 'Tag', options: [
        {key: 'A', label: 'All', help: 'tag all files', go: () => set(rows)}, {key: 'B', label: 'Backwards', help: 'tag files up to the current file', go: () => add(rows.slice(0, i + 1))},
        {key: 'C', label: 'Complement', help: 'untagged files are tagged and vice-versa', go: () => set(rows.filter((r) => !tags.has(r.name)))}, {key: 'F', label: 'Forwards', help: 'tag files beginning with current file', go: () => add(rows.slice(i))},
        {key: 'M', label: 'Mask', help: 'input a mask for tagging', go: async () => { const v = await X.ask({title: 'Tag by mask', label: 'Enter file mask', value: '*.TXT', max: 12}); if (v !== null) add(rows.filter((r) => X.matches(v, r.name))); }},
        {key: 'N', label: 'None', help: 'untag all files', go: () => tags.clear()}]});
      if (o) { await o.go(); paint(); X.focus(); }
    };
    // Writes the list of files into a file, or on paper when the name is PRN.
    const dirPrint = async () => {
      const v = await X.ask({title: 'dIr print', label: 'Enter output file name or PRN', value: 'PRN', max: 12});
      if (!v) return;
      const text = [`Directory of ${D.path(here().drive, here().parts)}`, '', ...rows.map((r) => { const [a, b] = X.split(r.name); return `${a.padEnd(8)}.${b.padEnd(3)} ${X.commas(D.size(r.node)).padStart(10)}  ${date(r.node.t)}  ${time(r.node.t)}  ${marks(r.node.a)}`; }), ''].join('\n');
      if (/^prn$/i.test(v.trim())) X.printText('PRN', text); else X.attempt(() => { const n = X.cleanName(v); D.write(path(n), X.toBytes(text)); again(n, `${n} is written`); });
    };
    const create = async () => { const v = await X.ask({title: 'New file', label: 'Name for the new file', value: 'NEW.TXT', max: 12}); if (v !== null) X.attempt(() => { const n = X.cleanName(v); X.edit(path(n)).then(() => { if (view) again(n); }); }); };
    const logged = async () => { if (await X.pickDrive()) again(); };

    // His two lines of commands. tools.js adds the rest of them, in `X.fileCommands`.
    const api = {file, chosen, path, dir, again, words, here};
    const cmds = [
      {key: 'B', label: 'Bak', act: bak, help: 'make a copy within this directory'},
      {key: 'C', label: 'Chdir', act: async () => { const p = await X.tree(); if (p) X.attempt(() => { D.go(p.drive, p.parts); again(); }); }, help: 'change directory, on the tree'},
      {key: 'Delete', label: 'DEL', act: erase, help: 'erase or wipe files'},
      {key: 'E', label: 'Edit', act: () => X.edit(path(file().name)).then(() => { if (view) again(cur()?.name); }), help: 'edit file'},
      {key: 'F', label: 'Filter', act: filter, help: 'alter file search mask'},
      {key: 'I', label: 'dIr print', act: dirPrint, help: 'print this directory'},
      {key: 'L', label: 'Log disk', act: logged, help: 'change logged drive'},
      {key: 'M', label: 'Move', act: () => send(true), help: 'move files'},
      {key: 'N', label: 'Name', act: find, help: 'name search'},
      {key: 'O', label: 'cOpy', act: () => send(false), help: 'copy files'},
      {key: 'R', label: 'Ren', act: rename, help: 'rename file'},
      {key: 'S', label: 'Sort', act: pickSort, help: 'sort files'},
      {key: 'T', label: 'Tag', act: tagMenu, help: 'tag options'},
      {key: 'V', label: 'View', act: () => look(file()), help: 'view file'},
      {key: 'X', label: 'eXec', act: () => X.dos(), help: 'DOS command interpreter'},
      {key: 'Tab', label: 'Unerase', act: unerase, help: 'unerase a file, unremove a directory'},
      {key: 'Insert', label: 'New file', act: create, help: 'start a new text file here'},
      ...X.fileCommands.map((c) => ({...c, act: () => c.act(api)})),
    ].map((c) => ({...c, act: () => Promise.resolve().then(c.act).catch(X.oops)}));
    const FIRST = ['B', 'C', 'Delete', 'E', 'F', 'H', 'I', 'L', 'M', 'N'], THEN = ['O', 'P', 'R', 'S', 'T', 'U', 'V', 'X', 'Z'], of = (l) => l.map((k) => cmds.find((c) => c.key === k)).filter(Boolean);
    const all = () => X.commands('Commands', [...of(FIRST), ...of(THEN), ...cmds.filter((c) => ![...FIRST, ...THEN].includes(c.key)).map((c) => ({...c, key: {Tab: 'Tab', Insert: 'Ins'}[c.key] || c.key}))]);

    const empty = h('p', {class: 'empty'});
    const box = h('div', {class: 'scroll'}, h('table', {role: 'grid', 'aria-label': 'Files', 'aria-multiselectable': 'true'}, body), empty);
    view = {
      title: 'File manager', full: true, left: true, el: h('section', {class: 'sheet filer', 'aria-label': 'File manager'}, box, panel), right: all,
      help: () => (coarse() ? 'Tap a file to tag it, tap Open to run or read it' : ''), shown: () => load(cur()?.name),
      buttons: () => [{lead: 'FILE    '}, ...of(FIRST), {lead: 'COMMANDS', row: true}, ...of(THEN), {key: '◄┘', label: 'run', say: 'Open or run the file', act: enter}, {key: 'space', label: 'tag', act: () => X.attempt(() => toggle(true))}, {key: '/', label: 'more', act: all}, X.back('Menus')],
      keys: (k, e) => {
        const page = Math.max(1, Math.floor(box.clientHeight / 26) - 1);
        if (k === 'ArrowDown') point(at + 1); else if (k === 'ArrowUp') point(at - 1);
        else if (k === 'Home') point(0); else if (k === 'End') point(rows.length - 1);
        else if (k === 'PageDown') point(at + page); else if (k === 'PageUp') point(at - page);
        else if (k === ' ') X.attempt(() => toggle(true));
        else if (k === 'Enter') enter(); else if (k === '/') all();
        else if (k === 'Escape') X.close(view);
        else { if (k === 'Tab' && e?.shiftKey) return false; const c = cmds.find((x) => x.key === k || x.key === k.toUpperCase()); if (!c) return false; c.act(); }
        return true;
      },
      closed: () => { view = null; X.fileAtMarker = null; },
      go: (name) => { again(name); },
    };
    X.fileAtMarker = () => cur()?.name || '';
    load(start); X.open(view);
  };
  X.fileCommands = [];

  // Sort Options, then Sort Keys, then Direction, and Go. The letters of a macro like spnaseag walk through them.
  X.sortMenu = async (now) => {
    const s = {...now};
    let at = 0;
    for (;;) {
      const o = await X.choose({title: 'Sort Options', at, options: [
        {key: 'P', label: 'Primary key', help: 'select primary sort key'}, {key: 'S', label: 'Secondary key', help: 'select secondary sort key'}, {key: 'R', label: 'Reset', help: 'sort files using default sort keys'},
        {key: 'U', label: 'Unsort', help: 'display files in original DOS order'}, {key: 'G', label: 'Go', help: 'sort files'}]});
      if (!o) return null;
      if (o.key === 'G') return s;
      if (o.key === 'U') return 'none';
      if (o.key === 'R') return X.readSort(X.config.sort);
      const which = o.key.toLowerCase(), all = 'nedsa';
      const k = await X.choose({title: 'Sort Keys', at: all.indexOf(s[which]), options: [['N', 'Name'], ['E', 'Ext'], ['D', 'Date/time'], ['S', 'Size'], ['A', 'Attrib']].map(([key, label]) => ({key, label, help: `sort files by ${{N: 'name', E: 'extension', D: 'date and time', S: 'size', A: 'attribute'}[key]}`}))});
      if (!k) continue;
      const d = await X.choose({title: 'Direction', at: 0, options: [{key: 'A', label: 'Ascending', help: 'sort in ascending order'}, {key: 'D', label: 'Descending', help: 'sort in descending order'}]});
      if (!d) continue;
      s[which] = k.key.toLowerCase(); s[`${which}d`] = d.key.toLowerCase(); at = which === 'p' ? 1 : 4;
    }
  };

  // ---- the tree ----
  const treeFile = (drive) => {
    if (D.tree(drive).length < 2) return; // the manual: none is written on a disk with no directories
    try { D.write(`${drive}:\\${drive}_TREE.DAT`, X.toBytes(`${D.tree(drive).map((d) => d.lines + d.name).join('\n')}\n`)); } catch { /* a full disk still has a tree */ }
  };
  X.rebuild = () => { const d = D.state.drive; treeFile(d); X.settle(); X.say(`The tree of drive ${d}: is rebuilt`); };
  // Gives back the directory that was picked, or null.
  X.tree = ({drive = D.state.drive} = {}) => new Promise((done) => {
    let rows, at = 0, got = null;
    const list = h('ul', {role: 'tree', 'aria-label': 'Directories'}), box = h('div', {class: 'scroll'}, list);
    const load = (parts) => {
      rows = D.tree(drive);
      if (!D.get(`${drive}:\\${drive}_TREE.DAT`).node) treeFile(drive);
      const key = (parts || D.state.cwd[drive]).join('\\');
      at = Math.max(0, rows.findIndex((r) => r.parts.join('\\') === key)); paint();
    };
    const paint = () => {
      const cwd = D.state.cwd[drive].join('\\');
      v.head = ['Path', D.path(drive, rows[at].parts)]; if (X.top() === v) X.drawBar();
      list.replaceChildren(...rows.map((r, i) => h('li', {role: 'treeitem', 'aria-level': r.level, 'aria-selected': String(i === at), tabindex: i === at ? 0 : -1, 'data-focus': i === at, class: i === at ? 'on' : null, 'aria-label': r.name + (r.parts.join('\\') === cwd ? ', the current directory' : ''),
        onclick: (e) => { if (i === at && e.detail !== 0) go(); else point(i); }}, h('span', {'aria-hidden': 'true'}, r.lines), h('em', null, r.name), r.parts.join('\\') === cwd ? h('small', null, '←') : null)));
    };
    const point = (i) => { at = Math.max(0, Math.min(rows.length - 1, i)); paint(); X.focus(); };
    const go = () => { got = {drive, parts: rows[at].parts}; X.close(v); };
    const make = async () => {
      const r = rows[at], n = await X.ask({title: 'Make a directory', label: `Enter name of new directory in ${D.path(drive, r.parts)}`, max: 12});
      if (n) X.attempt(() => { const name = X.cleanName(n); D.mkdir(D.join(drive, r.parts, name)); treeFile(drive); load([...r.parts, name]); X.settle(); X.say(`${name} is made.`); });
    };
    const remove = () => X.attempt(() => { const r = rows[at]; D.rmdir(D.path(drive, r.parts)); treeFile(drive); load(r.parts.slice(0, -1)); X.settle(); X.say(`${r.name} is removed. <Tab> in the file manager brings it back.`); });
    const rename = async () => {
      const r = rows[at]; if (!r.parts.length) { X.beep(); X.say('The root directory keeps its name.'); return; }
      const n = await X.ask({title: 'Rename a directory', label: `Rename ${r.name} to:`, value: r.name, max: 12});
      if (n) X.attempt(() => { const name = D.rename(D.path(drive, r.parts), n); treeFile(drive); load([...r.parts.slice(0, -1), name]); X.settle(); X.say(`${r.name} is now ${name}.`); });
    };
    const v = {title: 'Directory tree', full: true, ctrl: true, el: h('section', {class: 'sheet tree', 'aria-label': 'Directory tree'}, box), help: '', closed: () => done(got),
      buttons: () => [{key: 'Ins', label: 'Make dir', act: make}, {key: 'Del', label: 'Remove dir', act: remove}, {key: 'F2', label: 'reName dir', act: rename}, {lead: 'A..Z-search'}, {key: '◄┘', label: '-select', say: 'Select', class: 'main', act: go}, {key: 'ESC', label: '-quit', say: 'Quit', act: () => X.close(v)}],
      keys: (k, e) => {
        if (e?.ctrlKey) {
          if (k === 'Enter') { X.attempt(() => D.go(drive, rows[at].parts)); paint(); X.focus(); } else if (/^m$/i.test(k)) make(); else if (/^r$/i.test(k)) remove(); else if (/^n$/i.test(k)) rename(); else return false;
          return true;
        }
        const page = Math.max(1, Math.floor(box.clientHeight / 32) - 1);
        if (k === 'ArrowDown' || k === ' ') point(at + 1); else if (k === 'ArrowUp') point(at - 1);
        else if (k === 'Home') point(0); else if (k === 'End') point(rows.length - 1);
        else if (k === 'PageDown') point(at + page); else if (k === 'PageUp') point(at - page);
        else if (k === 'Enter') go(); else if (k === 'Escape') X.close(v);
        else if (k === 'Insert') make(); else if (k === 'Delete') remove(); else if (k === 'F2') rename();
        else if (/^[\w!#$%&@-]$/.test(k)) {
          const l = k.toUpperCase(), hit = (from) => rows.findIndex((r, i) => i >= from && r.parts.length && r.name.startsWith(l));
          let n = hit(at + 1); if (n < 0) n = hit(0);
          if (n < 0) { X.beep(); X.say(`No directory starts with ${l}.`); } else point(n);
        } else return false;
        return true;
      }};
    load(); X.open(v);
  });

  // ---- finding ----
  X.whereis = (mask, drive = D.state.drive) => { const hits = []; D.walk(drive, (node, parts) => { if (!D.isDir(node) && X.matches(mask, node.n)) hits.push({node, parts, drive, path: D.join(drive, parts, node.n)}); }); return hits; };
  X.findFile = async () => {
    const m = await X.ask({title: 'Where is', label: 'Enter file mask for disk search', value: '*.TXT', max: 12});
    if (!m) return;
    const drive = D.state.drive, hits = X.whereis(m), sum = X.commas(hits.reduce((s, x) => s + D.size(x.node), 0));
    const go = (x) => { X.close(v); if (!X.config.files) return; mask = '*.*'; D.go(x.drive, x.parts); X.files(x.node.n); };
    const L = X.list(hits.map((x) => ({label: h('span', null, h('span', {class: 'path'}, x.path.slice(2)), ` ${X.showDate(x.node.t)} ${X.showTime(x.node.t).padStart(8)} ${X.commas(D.size(x.node)).padStart(10)}`), x})), {pick: (o) => go(o.x), turn: false, plain: true});
    const v = {title: 'Where is', full: true, el: h('section', {class: 'sheet found', 'aria-label': 'Where is'}, h('p', {class: 'cyan'}, h('span', null, `Drive ${drive}:`), h('span', null, `Mask=${m.toUpperCase()}`), h('span', null, `Files found: ${hits.length}`), h('span', null, `Total bytes: ${sum}`)), h('div', {class: 'scroll', tabindex: hits.length ? null : 0, 'data-focus': !hits.length}, L.el), h('p', {class: 'cyan', style: 'justify-content:center'}, 'Search completed -- Press ESC to resume')),
      help: hits.length ? 'Enter goes to the file' : '', buttons: [hits.length && {key: '◄┘', label: 'go to it', act: () => go(L.options[L.at].x)}, X.back('resume')], keys: (k) => (k === 'Escape' ? (X.close(v), true) : L.keys(k))};
    X.open(v);
  };

  // ---- reading and changing a text file ----
  X.edit = (path, {look} = {}) => {
    const g = D.get(path);
    if (!g.dir) throw new X.Oops('Path not found');
    if (g.node && D.isDir(g.node)) throw new X.Oops(`${g.name} is a directory.`);
    const name = X.cleanName(g.name), full = D.join(g.drive, g.up, name), raw = g.node?.b ?? '';
    if (g.node && !X.isText(raw)) throw new X.Oops(X.sealed(raw) ? `${name} is encrypted, so there is nothing to read.` : `${name} is not a text file. H opens it in the hex editor.`);
    const stuck = /R/.test(g.node?.a || '');
    const words = X.toText(raw);
    if (look) {
      return new Promise((done) => {
        const v = {title: full, head: ['VIEW', full], full: true, left: true, el: h('section', {class: 'sheet', 'aria-label': full}, h('pre', {tabindex: 0, 'data-focus': true}, words || '(an empty file)')), help: '', closed: done,
          buttons: [{key: 'E', label: 'Edit', act: () => { X.close(v); X.attempt(() => X.edit(full)); }}, {key: 'F10', label: 'Quit', act: () => X.close(v)}], keys: (k) => { if (k === 'Escape' || k === 'Enter' || k === 'F10') X.close(v); else if (/^e$/i.test(k)) v.buttons[0].act(); else return false; return true; }};
        X.open(v);
      });
    }
    return new Promise((done) => {
      const area = h('textarea', {'data-focus': true, 'aria-label': `The text of ${name}`, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', value: words, readonly: stuck});
      let kept = words;
      const save = () => X.attempt(() => { if (stuck) throw new X.Oops(`${name} is read-only. Change its attribute first (U).`); D.write(full, X.toBytes(area.value)); kept = area.value; X.fileSaved(full); const p = X.menus.problems; X.say(`${name} is saved.${X.menus.files.includes(full) && p.length ? ` ${p[0]}` : ''}`); return true; });
      const leave = async () => {
        if (area.value === kept) { X.close(v); return; }
        const a = await X.letters('Save', `Save changes to ${name}?`, [{key: 'Y', label: 'Yes', value: 'y', help: 'save and leave'}, {key: 'N', label: 'No', value: 'n', help: 'leave, and lose the changes'}], 'y');
        if (a === 'n' || (a === 'y' && save())) X.close(v);
      };
      const v = {title: full, head: ['EDIT', full], full: true, left: true, ctrl: true, el: h('section', {class: 'sheet', 'aria-label': full}, area), closed: done,
        help: stuck ? 'This file is read-only, so you can look but not change it' : g.node ? 'F10 saves, Esc leaves' : 'A new file. F10 saves, Esc leaves',
        buttons: [{key: 'F10', label: 'Save', class: 'main', act: save}, {key: 'F2', label: 'Save and leave', act: () => { if (area.value === kept && g.node || save()) X.close(v); }}, X.back('Leave', leave)],
        keys: (k, e) => { if (k === 'F10' || (e?.ctrlKey && /^s$/i.test(k))) save(); else if (k === 'F2') v.buttons[1].act(); else if (k === 'Escape') leave(); else return false; return true; }};
      X.open(v);
      area.setSelectionRange?.(0, 0); if (/AUNTMAY|NEW/.test(name)) area.setSelectionRange?.(words.length, words.length);
    });
  };
})();
