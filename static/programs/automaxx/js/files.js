// The file manager, the directory tree, the finder and the editor (manual, pages 16, 17 and 25 to 28).
(() => {
  const X = window.MAXX, D = X.disk, {h} = X;
  let mask = '*.*', sort = null, view = null;

  // t=spnaseag in MENU.BAT: Sort, Primary, Name, Ascending, Secondary, Ext, Ascending, Go.
  const KEYS = {n: 'name', e: 'extension', d: 'date and time', s: 'size', a: 'attribute'};
  X.readSort = (s) => { const m = /^s?p([nedsa])([ad])(?:s([nedsa])([ad]))?g?$/.exec(s || ''); return m ? {p: m[1], pd: m[2], s: m[3] || 'n', sd: m[4] || 'a'} : {p: 'n', pd: 'a', s: 'e', sd: 'a'}; };
  const compare = (x) => {
    const of = {n: (f) => X.split(f.n)[0], e: (f) => X.split(f.n)[1], d: (f) => f.t, s: (f) => D.size(f), a: (f) => f.a || ''};
    const by = (k, d) => (a, b) => { const u = of[k](a), v = of[k](b); return (u < v ? -1 : u > v ? 1 : 0) * (d === 'd' ? -1 : 1); };
    const one = by(x.p, x.pd), two = by(x.s, x.sd);
    return (a, b) => one(a, b) || two(a, b);
  };

  X.files = (start) => {
    if (!X.config.files) { X.beep(); X.say('The file manager is switched off in MENU.BAT.'); return; }
    if (view) { const above = X.stack[X.stack.indexOf(view) + 1]; if (above) X.close(above); view.go(start); return; }
    sort ??= X.readSort(X.config.sort);
    const tags = new Set(), body = h('tbody'), head = h('p', {class: 'where'}), foot = h('p', {class: 'count'});
    let rows = [], at = 0, search = null, before = '';

    const here = () => D.here(), dir = () => { const w = here(); return D.dir(w.drive, w.parts); };
    const path = (n) => { const w = here(); return D.join(w.drive, w.parts, n); };
    const isFile = (r) => r && !r.up && !D.isDir(r.node);
    const load = (name) => {
      const w = here(), a = X.config.attr, all = D.live(dir());
      const files = all.filter((n) => !D.isDir(n) && X.matches(mask, n.n) && !(/R/.test(n.a || '') && !(a & 1)) && !(/H/.test(n.a || '') && !(a & 2)) && !(/S/.test(n.a || '') && !(a & 4)));
      if (sort !== 'none') files.sort(compare(sort));
      const id = `${w.drive}:${w.parts.join('\\')}`;
      if (id !== before) { tags.clear(); before = id; at = 0; }
      for (const t of tags) if (!files.some((n) => n.n === t)) tags.delete(t);
      rows = [...(w.parts.length ? [{up: true, name: '..'}] : []), ...all.filter(D.isDir).sort((x, y) => (x.n < y.n ? -1 : 1)).map((node) => ({node, name: node.n})), ...files.map((node) => ({node, name: node.n}))];
      const i = rows.findIndex((r) => r.name === name);
      at = Math.max(0, Math.min(i >= 0 ? i : at, rows.length - 1));
      if (id !== '' && name === undefined && at === 0 && rows.length) { const f = rows.findIndex(isFile); if (f >= 0) at = f; }
      paint();
    };
    const paint = () => {
      const w = here(), files = rows.filter(isFile), tagged = files.filter((r) => tags.has(r.name));
      const by = sort === 'none' ? 'DOS order' : `by ${KEYS[sort.p]}${sort.pd === 'd' ? ', high to low' : ''}`;
      head.replaceChildren(h('b', null, D.path(w.drive, w.parts)), h('span', null, `Mask ${mask}`), h('span', null, `Sorted ${by}`));
      foot.replaceChildren(h('span', null, `${files.length} file${files.length === 1 ? '' : 's'}`), h('span', null, `${tagged.length} tagged, ${X.commas(tagged.reduce((s, r) => s + D.size(r.node), 0))} bytes`), h('span', null, `${X.commas(D.free(w.drive))} bytes free`));
      body.replaceChildren(...rows.map((r, i) => {
        const on = i === at, tag = tags.has(r.name), file = isFile(r), [a, b] = r.up || !file ? [r.name, ''] : X.split(r.name);
        return h('tr', {class: [on && 'on', tag && 'tagged', !file && 'dir'].filter(Boolean).join(' '), tabindex: on ? 0 : -1, 'data-focus': on, 'aria-selected': file ? String(tag) : null,
          'aria-label': r.up ? 'Up to the directory above' : file ? `${r.name}, ${X.commas(D.size(r.node))} bytes, ${X.showDate(r.node.t)}${r.node.a ? `, attributes ${r.node.a}` : ''}${tag ? ', tagged' : ''}` : `${r.name}, directory`,
          onclick: (e) => { if (e.target.closest('.tag') && file) { at = i; toggle(); } else if (at === i && e.detail !== 0) enter(); else point(i); }},
          h('td', {class: 'tag', title: file ? 'Tag or untag' : null}, file ? (tag ? '√' : '·') : ' '),
          h('td', {class: 'n'}, h('i', {'aria-hidden': 'true'}, on ? '►' : '\u00a0'), a), h('td', {class: 'e'}, b),
          h('td', {class: 's'}, r.up ? '<UP>' : file ? X.commas(D.size(r.node)) : '<DIR>'), h('td', {class: 'd'}, r.up ? '' : X.showDate(r.node.t)), h('td', {class: 't'}, r.up ? '' : X.showTime(r.node.t)), h('td', {class: 'a'}, r.node?.a || ''));
      }));
      empty.hidden = files.length > 0;
      empty.textContent = mask === '*.*' ? 'There are no files in this directory.' : 'No files matching current mask.';
    };
    const point = (i, wrap) => { at = wrap ? (i + rows.length) % rows.length : Math.max(0, Math.min(rows.length - 1, i)); paint(); X.focus(); };
    const cur = () => rows[at];
    const toggle = () => { const r = cur(); if (!isFile(r)) { X.beep(); X.say('Only files can be tagged.'); return; } if (tags.has(r.name)) tags.delete(r.name); else tags.add(r.name); paint(); X.focus(); };
    const file = () => { const r = cur(); if (!isFile(r)) throw new X.Oops('Point at a file first.'); return r; };
    // The tagged files. With none tagged, the one the marker is on, which the question that follows names.
    const chosen = () => { const t = rows.filter((r) => isFile(r) && tags.has(r.name)); return t.length ? t : [file()]; };
    const words = (l) => (l.length === 1 ? l[0].name : `${l.length} files`);
    const again = (name, say) => { load(name); X.settle(); if (say) X.say(say); };

    const enter = () => X.attempt(() => {
      const r = cur(), w = here();
      if (!r) return;
      if (r.up) { const was = w.parts[w.parts.length - 1]; D.go(w.drive, w.parts.slice(0, -1)); again(was); return; }
      if (D.isDir(r.node)) { D.go(w.drive, [...w.parts, r.name]); again(); return; }
      if (/^(EXE|COM|BAT)$/.test(X.split(r.name)[1])) { X.runFile(r.name).then(() => { if (view) again(r.name); }); return; }
      look(r);
    });
    const look = (r) => {
      if (X.split(r.name)[1] === 'ZIP' && X.lookInZip) return X.lookInZip(path(r.name));
      return X.edit(path(r.name), {look: true});
    };
    const send = async (move) => {
      const l = chosen(), p = await X.tree({title: `${move ? 'Move' : 'Copy'} ${words(l)} to`, ok: move ? 'Move here' : 'Copy here'});
      if (!p) return;
      const to = D.path(p.drive, p.parts);
      const a = await X.letters(move ? 'Move' : 'Copy', `${move ? 'Move' : 'Copy'} ${words(l)} to ${to} (ynp)? [y]`, [
        {key: 'Y', label: 'Yes', value: 'y', help: `${move ? 'Move' : 'Copy'} them, over any files there with the same names.`}, {key: 'N', label: 'No', value: 'n', help: 'Leave everything as it is.'}, {key: 'P', label: 'Protect', value: 'p', help: 'Skip any file whose name is there already.'}], 'y');
      if (a !== 'y' && a !== 'p') { X.say('Nothing was changed.'); return; }
      let n = 0, skipped = 0;
      try {
        for (const r of l) {
          const t = D.join(p.drive, p.parts, r.name);
          if (a === 'p' && D.get(t).node) { skipped++; continue; }
          if (move) D.move(path(r.name), t); else D.copy(path(r.name), t);
          tags.delete(r.name); n++; X.fileSaved(t); X.fileSaved(path(r.name));
        }
        again(undefined, `${n} file${n === 1 ? '' : 's'} ${move ? 'moved' : 'copied'} to ${to}${skipped ? `, ${skipped} left alone` : ''}.`);
      } catch (e) { again(); X.beep(); X.say(`${n} done, then: ${e.message}`); }
    };
    const erase = async () => {
      if (!X.config.erase) throw new X.Oops('Erasing is switched off in MENU.BAT.');
      const l = chosen(), a = await X.letters('Erase', `Erase ${words(l)} (ynw)? [n]`, [
        {key: 'Y', label: 'Yes', value: 'y', help: '<Tab> can bring an erased file back.'}, {key: 'N', label: 'No', value: 'n', help: 'Leave them alone.'}, {key: 'W', label: 'Wipe', value: 'w', help: 'Overwritten with zeros first. A wiped file can\'t come back.'}], 'n');
      if (a !== 'y' && a !== 'w') { X.say('Nothing was erased.'); return; }
      let n = 0;
      const names = l.map((r) => path(r.name));
      try { for (const r of l) { D.erase(dir(), r.node, a === 'w'); tags.delete(r.name); n++; } again(undefined, `${n} file${n === 1 ? '' : 's'} ${a === 'w' ? 'wiped' : 'erased. <Tab> brings them back'}.`); }
      catch (e) { again(); X.beep(); X.say(e.message); }
      names.forEach(X.fileSaved);
    };
    const unerase = async () => {
      const w = here(), gone = D.erased(dir());
      if (!gone.length) { X.beep(); X.say('Nothing erased in this directory can be brought back.'); return; }
      const o = await X.choose({title: 'Bring back', options: gone.reverse().slice(0, 20).map((n) => ({label: n.n, tail: D.isDir(n) ? '<DIR>' : `${X.commas(D.size(n))}`, help: D.isDir(n) ? 'A removed directory.' : 'An erased file.', n}))});
      if (o) X.attempt(() => { D.unerase(w.drive, dir(), o.n); again(o.n.n, `${o.n.n} is back.`); X.fileSaved(path(o.n.n)); });
    };
    const rename = async () => {
      const r = cur(); if (!r || r.up) throw new X.Oops('Point at a file or a directory first.');
      const v = await X.ask({title: 'Rename', label: `New name for ${r.name}`, value: r.name, max: 12});
      if (v === null) return;
      X.attempt(() => { const old = path(r.name), t = D.rename(old, v); tags.delete(r.name); again(t, `${r.name} is now ${t}.`); X.fileSaved(old); X.fileSaved(path(t)); });
    };
    const bak = async () => {
      const r = file(), v = await X.ask({title: 'Backup', label: `Name for the copy of ${r.name}`, value: `${X.split(r.name)[0]}.BAK`, max: 12});
      if (v === null) return;
      X.attempt(() => {
        const n = X.cleanName(v), t = path(n), there = D.get(t).node;
        if (there && there !== r.node) throw new X.Oops(`There is already a file called ${n}. Pick another name.`);
        D.copy(path(r.name), t); again(n, `${r.name} is copied as ${n}.`);
      });
    };
    const filter = async () => { const v = await X.ask({title: 'Filter', label: 'File mask, like *.TXT. *.* shows everything.', value: mask, max: 12}); if (v !== null) { mask = v.trim().toUpperCase() || '*.*'; again(); } };
    const find = () => {
      let typed = '';
      const input = h('input', {id: 'search', type: 'text', 'data-focus': true, autocomplete: 'off', spellcheck: 'false', maxlength: 12});
      const next = (from) => { const n = rows.findIndex((r, i) => i >= from && r.name.startsWith(typed)), m = n < 0 ? rows.findIndex((r) => r.name.startsWith(typed)) : n; if (m < 0) { X.beep(); X.say(`No name starts with ${typed}.`); return false; } at = m; paint(); view.el.querySelector('tr.on')?.scrollIntoView?.({block: 'nearest'}); X.say(`${rows[m].name}. Space goes to the next one.`); return true; };
      input.addEventListener('input', () => {
        const v = input.value.trim().toUpperCase(), grew = v.length > typed.length, old = typed;
        typed = v; if (!typed) return;
        if (!next(at) && grew) { typed = old; input.value = old; }
      });
      search = {title: 'Name search', el: h('div', {class: 'dock'}, h('label', {for: 'search'}, 'Name search'), input), help: 'Type the start of a name. Space goes to the next match, Enter ends the search.',
        buttons: [{key: 'Space', label: 'Next match', act: () => typed && next(at + 1)}, {key: 'Enter', label: 'Done', act: () => X.close(search)}],
        keys: (k) => { if (k === ' ') { if (typed) next(at + 1); } else if (/^(Enter|Escape|ArrowUp|ArrowDown)$/.test(k)) X.close(search); else return false; return true; }};
      X.open(search);
    };
    const pickSort = async () => {
      const x = await X.sortForm(sort === 'none' ? X.readSort(X.config.sort) : sort);
      if (x) { sort = x; again(cur()?.name, x === 'none' ? 'Files are in the order DOS keeps them.' : 'Sorted.'); }
    };
    const tagMenu = async () => {
      const f = () => rows.filter(isFile), set = (l) => { tags.clear(); l.forEach((r) => tags.add(r.name)); };
      const i = at;
      const o = await X.choose({title: 'Tag', options: [
        {key: 'A', label: 'All', help: 'Tag all files.', go: () => set(f())}, {key: 'B', label: 'Backwards', help: 'Tag files up to the current file.', go: () => rows.slice(0, i + 1).filter(isFile).forEach((r) => tags.add(r.name))},
        {key: 'C', label: 'Complement', help: 'Untagged files are tagged and vice versa.', go: () => set(f().filter((r) => !tags.has(r.name)))}, {key: 'F', label: 'Forwards', help: 'Tag files beginning with the current file.', go: () => rows.slice(i).filter(isFile).forEach((r) => tags.add(r.name))},
        {key: 'M', label: 'Mask', help: 'Tag the files that fit a mask, like *.TXT.', go: async () => { const v = await X.ask({title: 'Tag by mask', label: 'Mask', value: '*.TXT', max: 12}); if (v !== null) f().filter((r) => X.matches(v, r.name)).forEach((r) => tags.add(r.name)); }},
        {key: 'N', label: 'None', help: 'Untag all files.', go: () => tags.clear()}]});
      if (o) { await o.go(); paint(); X.focus(); X.say(`${tags.size} tagged.`); }
    };
    const create = async () => { const v = await X.ask({title: 'New file', label: 'Name for the new file', value: 'NEW.TXT', max: 12}); if (v !== null) X.attempt(() => { const n = X.cleanName(v); X.edit(path(n)).then(() => { if (view) again(n); }); }); };
    const logged = async () => { if (await X.pickDrive()) again(); };

    // His letters. tools.js adds more, in `X.fileCommands`.
    const api = {file, chosen, path, dir, again, words, here};
    const cmds = [
      {key: ' ', name: 'Space', label: 'Tag', main: true, act: toggle, help: 'Tag or untag the file at the marker.'},
      {key: 'B', label: 'Bak', act: bak, help: 'Make a backup copy in this directory.'},
      {key: 'C', label: 'Chdir', act: async () => { const p = await X.tree(); if (p) X.attempt(() => { D.go(p.drive, p.parts); again(); }); }, help: 'Change directory, on the tree.'},
      {key: 'Delete', name: 'Del', label: 'Erase', main: true, act: erase, help: 'Erase or wipe the tagged files.'},
      {key: 'E', label: 'Edit', act: () => X.edit(path(file().name)).then(() => { if (view) again(cur()?.name); }), help: 'Change a text file.'},
      {key: 'F', label: 'Filter', act: filter, help: 'Show only the files that fit a mask.'},
      {key: 'L', label: 'Logged', act: logged, help: 'Change the current drive.'},
      {key: 'M', label: 'Move', main: true, act: () => send(true), help: 'Move the tagged files somewhere else.'},
      {key: 'N', label: 'Name', act: find, help: 'Find a name by typing the start of it.'},
      {key: 'O', label: 'cOpy', main: true, act: () => send(false), help: 'Copy the tagged files somewhere else.'},
      {key: 'R', label: 'Ren', act: rename, help: 'Rename a file or directory.'},
      {key: 'S', label: 'Sort', main: true, act: pickSort, help: 'Choose the order of the files.'},
      {key: 'T', label: 'Tag menu', act: tagMenu, help: 'Tag many files at once.'},
      {key: 'V', label: 'View', main: true, act: () => look(file()), help: 'Read a file without changing it.'},
      {key: 'X', label: 'eXecute', act: () => X.dos(), help: 'Run a DOS command.'},
      {key: 'Tab', name: 'Tab', label: 'Unerase', act: unerase, help: 'Bring back an erased file or a removed directory.'},
      {key: 'Insert', name: 'Ins', label: 'New file', act: create, help: 'Start a new text file here.'},
      ...X.fileCommands.map((c) => ({...c, act: () => c.act(api)})),
    ].map((c) => ({...c, act: () => Promise.resolve().then(c.act).catch(X.oops)}));
    const by = (c) => c.name || c.key;
    const all = () => X.commands('File commands', cmds.slice().sort((a, b) => (by(a) < by(b) ? -1 : 1)).map((c) => ({...c, key: by(c)})));

    const empty = h('p', {class: 'empty'});
    const box = h('div', {class: 'scroll'}, h('table', {role: 'grid', 'aria-label': 'Files', 'aria-multiselectable': 'true'}, h('thead', null, h('tr', null, ['Tag', 'Name', 'Ext', 'Size', 'Date', 'Time', 'Attr'].map((t) => h('th', {scope: 'col', class: t.toLowerCase()}, t)))), body), empty);
    view = {
      title: 'File manager', full: true, el: h('section', {class: 'sheet filer', 'aria-label': 'File manager'}, head, box, foot),
      help: 'Enter runs a program or opens a file. Space tags. / lists every command.', shown: () => load(cur()?.name),
      buttons: () => [{key: 'Enter', label: 'Open', act: enter}, ...cmds.filter((c) => c.main).map((c) => ({key: by(c), label: c.label, help: c.help, act: c.act})), {key: '/', label: 'All commands', class: 'main', act: all}, X.back('Menus')],
      keys: (k, e) => {
        const page = Math.max(1, Math.floor(box.clientHeight / 28) - 1);
        if (k === 'ArrowDown') point(at + 1); else if (k === 'ArrowUp') point(at - 1);
        else if (k === 'Home') point(0); else if (k === 'End') point(rows.length - 1);
        else if (k === 'PageDown') point(at + page); else if (k === 'PageUp') point(at - page);
        else if (k === 'Enter') enter(); else if (k === '/') all();
        else if (k === 'Escape') X.close(view);
        else { if (k === 'Tab' && e?.shiftKey) return false; const c = cmds.find((x) => x.key === k || x.key === k.toUpperCase()); if (!c) return false; c.act(); }
        return true;
      },
      closed: () => { view = null; },
      go: (name) => { again(name); },
    };
    load(start); X.open(view);
  };
  X.fileCommands = [];

  X.sortForm = (now) => new Promise((done) => {
    const s = {...now}; let got = null, on = 'p', want = 'which';
    const pick = (name, key, options) => h('fieldset', null, h('legend', null, name), Object.entries(options).map(([v, l]) => h('label', null, h('input', {type: 'radio', name: key, value: v, checked: s[key] === v, onchange: () => { s[key] = v; }}), ` ${l}`)));
    const el = h('div', {class: 'sorts'}), dirs = {a: 'ascending', d: 'descending'};
    const paint = () => { el.replaceChildren(pick('Primary key', 'p', KEYS), pick('Primary order', 'pd', dirs), pick('Secondary key', 's', KEYS), pick('Secondary order', 'sd', dirs)); };
    paint();
    const go = () => { got = s; X.close(v); };
    const v = {title: 'Sort', el: X.frame('Sort', el), help: 'By keys: P or S, then N E D S or A, then A or D, then G.', closed: () => done(got),
      buttons: [{key: 'G', label: 'Go', act: go}, {key: 'U', label: 'Unsort', help: 'The order DOS keeps them in', act: () => { got = 'none'; X.close(v); }}, {key: 'R', label: 'Reset', help: 'The order set in MENU.BAT', act: () => { got = X.readSort(X.config.sort); X.close(v); }}, X.back('Cancel')],
      keys: (k) => {
        const l = k.toLowerCase();
        if (k === 'Escape') X.close(v);
        else if (k === 'Enter') go();
        else if (want === 'key' && KEYS[l]) { s[on] = l; want = 'dir'; paint(); X.focus(); }
        else if (want === 'dir' && dirs[l]) { s[`${on}d`] = l; want = 'which'; paint(); X.focus(); }
        else if (l === 'p' || l === 's') { on = l; want = 'key'; X.say(`${l === 'p' ? 'Primary' : 'Secondary'}: N name, E extension, D date, S size, A attribute.`); }
        else if ('gur'.includes(l)) v.buttons['gur'.indexOf(l)].act();
        else return false;
        return true;
      }};
    X.open(v);
  });

  // ---- the tree ----
  const treeFile = (drive) => {
    if (D.tree(drive).length < 2) return; // the manual: none is written on a disk with no directories
    try { D.write(`${drive}:\\${drive}_TREE.DAT`, X.toBytes(`${D.tree(drive).map((d) => d.lines + d.name).join('\n')}\n`)); } catch { /* a full disk still has a tree */ }
  };
  X.rebuild = () => { const d = D.state.drive; treeFile(d); X.settle(); X.say(`The tree of drive ${d}: is built again, ${D.tree(d).length} directories.`); };
  // Gives back the directory that was picked, or null.
  X.tree = ({title = 'Change directory', ok = 'Select'} = {}) => new Promise((done) => {
    let drive = D.state.drive, rows, at = 0, got = null, last = '';
    const list = h('ul', {role: 'tree', 'aria-label': 'Directories'}), head = h('p', {class: 'where'}), box = h('div', {class: 'scroll'}, list);
    const load = (parts) => {
      rows = D.tree(drive);
      if (!D.get(`${drive}:\\${drive}_TREE.DAT`).node) treeFile(drive);
      const key = (parts || D.state.cwd[drive]).join('\\');
      at = Math.max(0, rows.findIndex((r) => r.parts.join('\\') === key)); paint();
    };
    const paint = () => {
      const cwd = D.state.cwd[drive].join('\\');
      head.replaceChildren(h('b', null, D.path(drive, rows[at].parts)), h('span', null, `Volume ${D.state.drives[drive].label || 'has no label'}`));
      list.replaceChildren(...rows.map((r, i) => h('li', {role: 'treeitem', 'aria-level': r.level, 'aria-selected': String(i === at), tabindex: i === at ? 0 : -1, 'data-focus': i === at, class: i === at ? 'on' : null, 'aria-label': r.name + (r.parts.join('\\') === cwd ? ', the current directory' : ''),
        onclick: (e) => { if (i === at && e.detail !== 0) go(); else point(i); }}, h('span', {'aria-hidden': 'true'}, r.lines), h('em', null, r.name), r.parts.join('\\') === cwd ? h('small', null, '◄ here') : null)));
    };
    const point = (i) => { at = Math.max(0, Math.min(rows.length - 1, i)); paint(); X.focus(); };
    const go = () => { got = {drive, parts: rows[at].parts}; X.close(v); };
    const make = async () => {
      const r = rows[at], n = await X.ask({title: 'Make a directory', label: `Name of the new directory in ${D.path(drive, r.parts)}`, max: 12});
      if (n) X.attempt(() => { const name = X.cleanName(n); D.mkdir(D.join(drive, r.parts, name)); treeFile(drive); load([...r.parts, name]); X.settle(); X.say(`${name} is made.`); });
    };
    const remove = () => X.attempt(() => { const r = rows[at]; D.rmdir(D.path(drive, r.parts)); treeFile(drive); load(r.parts.slice(0, -1)); X.settle(); X.say(`${r.name} is removed. <Tab> in the file manager brings it back.`); });
    const rename = async () => {
      const r = rows[at]; if (!r.parts.length) { X.beep(); X.say('The root directory keeps its name.'); return; }
      const n = await X.ask({title: 'Rename a directory', label: `New name for ${r.name}`, value: r.name, max: 12});
      if (n) X.attempt(() => { const name = D.rename(D.path(drive, r.parts), n); treeFile(drive); load([...r.parts.slice(0, -1), name]); X.settle(); X.say(`${r.name} is now ${name}.`); });
    };
    const other = () => { const d = D.drives(); drive = d[(d.indexOf(drive) + 1) % d.length]; load(); X.settle(); X.say(`Drive ${drive}:`); };
    const v = {title, full: true, ctrl: true, el: h('section', {class: 'sheet tree', 'aria-label': title}, h('h2', null, title), head, box), help: 'Arrows move, a letter jumps to a name, Enter selects.', closed: () => done(got),
      buttons: () => [{key: 'Enter', label: ok, class: 'main', act: go}, {key: 'Tab', label: 'Other drive', act: other}, {key: 'Ins', label: 'Make', act: make}, {key: 'Del', label: 'Remove', act: remove}, {key: 'F2', label: 'Rename', act: rename}, X.back('Cancel')],
      keys: (k, e) => {
        if (e?.ctrlKey) {
          if (k === 'Enter') { X.attempt(() => D.go(drive, rows[at].parts)); paint(); X.focus(); X.say('This is the current directory now.'); } else if (/^m$/i.test(k)) make(); else return false;
          return true;
        }
        const page = Math.max(1, Math.floor(box.clientHeight / 32) - 1);
        if (k === 'ArrowDown' || k === ' ') point(at + 1); else if (k === 'ArrowUp') point(at - 1);
        else if (k === 'Home') point(0); else if (k === 'End') point(rows.length - 1);
        else if (k === 'PageDown') point(at + page); else if (k === 'PageUp') point(at - page);
        else if (k === 'Enter') go(); else if (k === 'Escape') X.close(v);
        else if (k === 'Tab' && !e?.shiftKey) other(); else if (k === 'Insert') make(); else if (k === 'Delete') remove(); else if (k === 'F2') rename();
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
    const m = await X.ask({title: 'Where is', label: `File to look for on drive ${D.state.drive}: You can use * and ?`, value: '*.TXT', max: 12});
    if (!m) return;
    const hits = X.whereis(m);
    if (!hits.length) { X.beep(); X.say(`Nothing on drive ${D.state.drive}: fits ${m.toUpperCase()}.`); return; }
    const o = await X.choose({title: `${hits.length} found for ${m.toUpperCase()}`, options: hits.map((x) => ({label: x.path, tail: X.commas(D.size(x.node)), help: `${X.commas(D.size(x.node))} bytes, ${X.showDate(x.node.t)} ${X.showTime(x.node.t)}. Enter goes there.`, x})), cancel: 'Close'});
    if (!o || !X.config.files) return;
    mask = '*.*';
    D.go(o.x.drive, o.x.parts); X.files(o.x.node.n);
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
        const v = {title: full, full: true, el: h('section', {class: 'sheet', 'aria-label': full}, h('h2', null, full), h('pre', {tabindex: 0, 'data-focus': true}, words || '(an empty file)')), help: 'The arrow keys scroll. E changes the file.', closed: done,
          buttons: [{key: 'E', label: 'Edit', act: () => { X.close(v); X.attempt(() => X.edit(full)); }}, X.back()], keys: (k) => { if (k === 'Escape' || k === 'Enter') X.close(v); else if (/^e$/i.test(k)) v.buttons[0].act(); else return false; return true; }};
        X.open(v);
      });
    }
    return new Promise((done) => {
      const area = h('textarea', {'data-focus': true, 'aria-label': `The text of ${name}`, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', value: words, readonly: stuck});
      let kept = words;
      const save = () => X.attempt(() => { if (stuck) throw new X.Oops(`${name} is read-only. Change its attribute first (U).`); D.write(full, X.toBytes(area.value)); kept = area.value; X.fileSaved(full); const p = X.menus.problems; X.say(`${name} is saved.${X.menus.files.includes(full) && p.length ? ` ${p[0]}` : ''}`); return true; });
      const leave = async () => {
        if (area.value === kept) { X.close(v); return; }
        const a = await X.letters('Save', `Save changes to ${name} (yn)? [y]`, [{key: 'Y', label: 'Yes', value: 'y', help: 'Save and leave.'}, {key: 'N', label: 'No', value: 'n', help: 'Leave, and lose the changes.'}], 'y');
        if (a === 'n' || (a === 'y' && save())) X.close(v);
      };
      const v = {title: full, full: true, ctrl: true, el: h('section', {class: 'sheet', 'aria-label': full}, h('h2', null, full), area), closed: done,
        help: stuck ? 'This file is read-only, so you can look but not change it.' : g.node ? 'Type away. F10 saves, Esc leaves.' : 'A new file. F10 saves, Esc leaves.',
        buttons: [{key: 'F10', label: 'Save', class: 'main', act: save}, {key: 'F2', label: 'Save and leave', act: () => { if (area.value === kept && g.node || save()) X.close(v); }}, X.back('Leave', leave)],
        keys: (k, e) => { if (k === 'F10' || (e?.ctrlKey && /^s$/i.test(k))) save(); else if (k === 'F2') v.buttons[1].act(); else if (k === 'Escape') leave(); else return false; return true; }};
      X.open(v);
      area.setSelectionRange?.(0, 0); if (/AUNTMAY|NEW/.test(name)) area.setSelectionRange?.(words.length, words.length);
    });
  };
})();
