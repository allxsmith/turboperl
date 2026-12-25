// The pretend DOS: a prompt with the common commands, batch files, and the programs that open in a window.
(() => {
  const X = window.MAXX, D = X.disk, {h} = X;
  const stop = (m) => { throw new X.Oops(m); };
  const seen = []; // what DOS has printed. It is still there the next time the screen opens.
  const past = [];
  let view = null, busy = null;

  // Programs an .EXE or .COM on the disk can stand for. Each gets its words, and may wait for a window to close.
  X.programs = {
    ED: (a) => X.edit(a[0] || stop('ED needs the name of a file, like ED LETTER.TXT')),
    AUTOMAXX: () => 'menu',
    COMMAND: () => print('You are already at the DOS prompt. Type MENU to go back to AUTOMAXX.'),
    PEGS: () => X.site('The peg puzzle solver', 'pegs/index.html'),
    NOTEPAD: () => X.site('The notepad in a tab', 'notepad/index.html'),
    WEBTOY: () => X.site('TRI Webtoy', 'webtoy/index.html'),
    ENCRYPT: (a) => {
      if (a.length !== 2) stop('ENCRYPT needs two names: the menu file, and what to call the encrypted one.');
      const b = D.read(a[0]);
      if (X.sealed(b)) stop('That one is encrypted already.');
      D.write(a[1], X.seal(b)); X.datChanged(); print(`${a[1].toUpperCase()} is encrypted. Only AUTOMAXX can read it now, so keep the original.`);
    },
  };
  // One of the site's own programs, in a window.
  X.site = (title, src) => new Promise((done) => {
    const base = document.querySelector('meta[name=programs]')?.content || '../';
    const v = {title, full: true, el: h('section', {class: 'sheet', 'aria-label': title}, h('iframe', {src: base + src, title, 'data-focus': true})),
      help: '', buttons: [X.back('Close the program')], closed: done, keys: (k) => (k === 'Escape' ? (X.close(v), true) : false)};
    X.open(v);
  });

  const paint = () => {
    if (!view) return;
    view.out.replaceChildren(...seen.map((l) => (l.cmd != null ? h('button', {type: 'button', class: 'typed', title: 'Put this command back on the line', onclick: () => { view.input.value = l.cmd; view.input.focus(); }}, l.text) : h('div', null, l.text || '\u00a0'))));
    view.out.scrollTop = view.out.scrollHeight;
  };
  const trim = () => { let n = 0; for (let i = seen.length - 1; i >= 0; i--) { n += seen[i].text.length + 2; if (n > X.config.buffer * 1024) { seen.splice(0, i + 1); break; } } };
  let into = null; // where > is sending the output
  const print = X.print = (text = '') => {
    if (into) { into.push(text); return; }
    for (const t of String(text).split('\n')) seen.push({text: t});
    trim(); paint();
  };
  const prompt = () => { const w = D.here(); return `${D.path(w.drive, w.parts)}>`; };

  const files = (path) => { // the files a name with wildcards stands for
    let g = D.get(path);
    if (g.node && D.isDir(g.node)) g = {...g, up: g.parts, dir: g.node, name: '*.*'};
    if (!g.dir) stop('Path not found');
    return {...g, all: D.live(g.dir).filter((n) => !D.isDir(n) && X.matches(g.name, n.n))};
  };
  const pad = (n, w) => X.commas(n).padStart(w);
  const each = (from, to, act) => { // for COPY and REN, which can take many files at once
    const f = files(from);
    if (!f.all.length) stop('File not found');
    const t = D.get(to || '.'), whole = !t.parts.length || (t.node && D.isDir(t.node));
    const mix = (mask, name) => { // *.BAK and REPORT.TXT make REPORT.BAK
      const [ma, mb] = X.split(mask), [a, b] = X.split(name), one = (m, s) => { let out = ''; for (let i = 0; i < m.length; i++) { if (m[i] === '*') return out + s.slice(i); out += m[i] === '?' ? s[i] || '' : m[i]; } return out; };
      const e = one(mb, b); return e ? `${one(ma, a)}.${e}` : one(ma, a);
    };
    let n = 0;
    for (const node of f.all) { act(D.join(f.drive, f.up, node.n), whole ? D.join(t.drive, t.parts, node.n) : D.join(t.drive, t.up, mix(t.name, node.n)), node, f); n++; }
    return n;
  };
  const wait = () => new Promise((r) => {
    const v = view;
    if (!v) { r(); return; }
    print('Press any key to continue . . .');
    v.waiting = () => { v.waiting = null; X.drawKeys(); r(); };
    X.settle(); X.say('Press any key, or tap Continue.');
  });

  const C = {
    DIR: (a) => {
      const wide = a.some((x) => /^\/w$/i.test(x)), f = a.find((x) => !x.startsWith('/')) || '.';
      let g = D.get(f), mask = '*.*';
      if (!g.node || !D.isDir(g.node)) { mask = g.name; g = {...g, parts: g.up, node: g.dir}; }
      if (!g.node) stop('Path not found');
      const list = D.live(g.node).filter((n) => X.matches(mask, n.n)), only = list.filter((n) => !D.isDir(n) && !/H/.test(n.a || ''));
      print(`\n Volume in drive ${g.drive} is ${D.state.drives[g.drive].label || '(no label)'}\n Directory of  ${D.path(g.drive, g.parts)}\n`);
      if (!list.length) return print('File not found');
      const shown = list.filter((n) => !/H/.test(n.a || ''));
      if (wide) for (let i = 0; i < shown.length; i += 4) print(shown.slice(i, i + 4).map((n) => (D.isDir(n) ? `[${n.n}]` : n.n).padEnd(15)).join(''));
      else for (const n of shown) { const [x, y] = X.split(n.n); print(`${x.padEnd(8)} ${y.padEnd(3)} ${D.isDir(n) ? '<DIR>    ' : pad(n.b.length, 9)} ${X.showDate(n.t)} ${X.showTime(n.t)}`); }
      return print(`${pad(only.length, 9)} file(s) ${pad(only.reduce((s, n) => s + n.b.length, 0), 10)} bytes\n${' '.repeat(19)}${pad(D.free(g.drive), 10)} bytes free`);
    },
    CD: (a) => { if (!a[0]) return print(prompt().slice(0, -1)); const p = D.parse(a[0]); if (!D.dir(p.drive, p.parts)) stop('Invalid directory'); D.state.cwd[p.drive] = p.parts; return D.save(); },
    MD: (a) => D.mkdir(a[0] || stop('Required parameter missing')),
    RD: (a) => D.rmdir(a[0] || stop('Required parameter missing')),
    COPY: (a) => { const w = a.filter((x) => !x.startsWith('/')); if (!w[0]) stop('Required parameter missing'); print(`${pad(each(w[0], w[1], (from, to, n) => { print(n.n); D.copy(from, to); }), 9)} file(s) copied`); },
    MOVE: (a) => { if (a.length < 2) stop('Required parameter missing'); print(`${pad(each(a[0], a[1], (from, to, n) => { print(n.n); D.move(from, to); }), 9)} file(s) moved`); },
    REN: (a) => { if (a.length < 2) stop('Required parameter missing'); if (/[\\:]/.test(a[1])) stop('The new name can\'t have a path in it.'); const f = D.get(a[0]); if (!f.dir) stop('Path not found'); each(a[0], D.join(f.drive, f.up, a[1]), (from, to) => D.rename(from, to.slice(to.lastIndexOf('\\') + 1))); },
    DEL: async (a) => {
      if (!X.config.erase) stop('Erasing is switched off in MENU.BAT.');
      const f = files(a[0] || stop('Required parameter missing'));
      if (!f.all.length) stop('File not found');
      if (f.name === '*.*' && await X.letters('Erase', `All files in ${D.path(f.drive, f.up)} will be erased. Are you sure?`, [{key: 'Y', label: 'Yes', value: 'y'}, {key: 'N', label: 'No', value: 'n'}], 'n') !== 'y') return;
      f.all.forEach((n) => D.erase(f.dir, n)); print(`${pad(f.all.length, 9)} file(s) erased. <Tab> in the file manager can bring them back.`);
    },
    TYPE: (a) => { const b = D.read(a[0] || stop('Required parameter missing')); if (!X.isText(b)) stop('That is a program, not words. Try the hex editor on it.'); print(X.toText(b).replace(/\n$/, '')); },
    ECHO: (a, rest) => { if (/^(on|off)$/i.test(rest.trim())) return; print(rest.trim() ? rest.replace(/^[ .]/, '') : rest.startsWith('.') ? '' : 'ECHO is on'); },
    CLS: () => { seen.length = 0; paint(); },
    VER: () => print('\nPretend DOS for AUTOMAXX on the web'),
    DATE: () => print(`Current date is ${new Date().toDateString()}`),
    TIME: () => print(`Current time is ${new Date().toLocaleTimeString()}`),
    VOL: () => print(` Volume in drive ${D.state.drive} is ${D.state.drives[D.state.drive].label || '(no label)'}`),
    LABEL: (a, rest) => { D.state.drives[D.state.drive].label = rest.trim().toUpperCase().slice(0, 11); D.save(); C.VOL(); },
    TREE: (a) => { const p = D.parse(a[0] || D.state.drive + ':\\'), all = D.tree(p.drive), at = '\\' + p.parts.join('\\'); if (!D.dir(p.drive, p.parts)) stop('Invalid path'); if (p.parts.length) print(at); all.filter((d) => p.parts.every((x, i) => d.parts[i] === x) && (!p.parts.length || d.parts.length > p.parts.length)).forEach((d) => print(d.lines + d.name)); },
    ATTRIB: (a) => {
      const set = a.filter((x) => /^[+-][rhsa]$/i.test(x)), f = files(a.find((x) => !/^[+-]/.test(x)) || '*.*');
      if (!f.all.length) stop('File not found');
      for (const n of f.all) {
        for (const s of set) { const c = s[1].toUpperCase(); n.a = [...'RHSA'].filter((x) => (x === c ? s[0] === '+' : (n.a || '').includes(x))).join(''); }
        if (!set.length) print(`${(n.a || '').padEnd(6)}${D.join(f.drive, f.up, n.n)}`);
      }
      D.save();
    },
    WHEREIS: (a) => { const hits = X.whereis(a[0] || stop('WHEREIS needs a name, like WHEREIS *.TXT')); hits.forEach((x) => print(`${X.showDate(x.node.t)} ${X.showTime(x.node.t)} ${pad(D.size(x.node), 9)}  ${x.path}`)); print(`${pad(hits.length, 9)} found on drive ${D.state.drive}`); },
    PATH: () => print('PATH=C:\\MAXX;C:\\PROGRAMS;C:\\'),
    PAUSE: () => wait(),
    BEEP: () => X.beep(true),
    REM: () => {},
    PROMPT: () => {},
    START: (a) => {
      let u; try { u = new URL(a[0]); } catch { stop('START needs a web address, like START https://example.com'); }
      if (!/^https?:$/.test(u.protocol)) stop('START opens web addresses only.');
      return X.tell('A web address', h('div', {class: 'words'}, h('p', null, 'This goes to another page, in a new tab:'), h('p', null, h('a', {href: u.href, target: '_blank', rel: 'noopener noreferrer'}, u.href))));
    },
    EXIT: () => 'menu',
    AUTOTEMP: () => {},
    HELP: () => print(`Commands: ${Object.keys(C).filter((x) => !/^(ERASE|RENAME|CHDIR|MKDIR|RMDIR|AUTOTEMP|PROMPT|REM)$/.test(x)).join(' ')}\nPrograms: ${Object.keys(X.programs).filter((x) => !/COMMAND|AUTOMAXX/.test(x)).join(' ')}\nMENU goes back to AUTOMAXX.`),
  };
  Object.assign(C, {CHDIR: C.CD, MKDIR: C.MD, RMDIR: C.RD, ERASE: C.DEL, RENAME: C.REN});
  X.dosCommands = C;

  const programAt = (word) => {
    const tries = X.split(word)[1] ? [''] : ['.COM', '.EXE', '.BAT'];
    const w = D.here(), where = /[\\:]/.test(word) ? [''] : [`${D.path(w.drive, w.parts)}\\`, 'C:\\MAXX\\', 'C:\\PROGRAMS\\', 'C:\\'];
    for (const p of where) for (const t of tries) { try { const g = D.get(p + word + t); if (g.node && !D.isDir(g.node)) return g; } catch { /* not there */ } }
    return null;
  };
  // Runs one line. Gives back 'menu' when it is time to go back to AUTOMAXX.
  const exec = async (line, depth = 0) => {
    line = line.trim().replace(/^@/, '');
    if (!line || line.startsWith(':')) return undefined;
    const send = /^echo/i.test(line) ? /^(.*?)\s*(>>?)\s*([\w.\\:!#$%&'()@^`{}~-]+)\s*$/.exec(line) : /^(.*?)\s*(>>?)\s*(\S+)\s*$/.exec(line);
    if (send) line = send[1];
    const m = /^([^\s\\/.]+(?=[.\\/]))?/.exec(line);
    let [word] = line.split(/\s+/), rest = line.slice(word.length);
    if (m?.[1] && C[m[1].toUpperCase()] && !programAt(word)) { word = m[1]; rest = line.slice(word.length); } // CD\ and ECHO. and DIR/W
    const args = rest.trim() ? rest.trim().split(/\s+/) : [], name = word.toUpperCase();
    if (send) into = [];
    try {
      if (/^[A-Z]:$/.test(name)) { if (!D.state.drives[name[0]]) stop('Invalid drive specification'); D.state.drive = name[0]; D.save(); return undefined; }
      if (/^MENU(\.BAT)?$/.test(name)) return 'menu';
      if (C[name]) return await C[name](args, rest);
      const g = programAt(word);
      if (!g) { print('Bad command or file name'); return undefined; }
      const ext = X.split(g.node.n)[1];
      if (ext === 'BAT') {
        if (depth > 5) stop('Batch files are nested too deep.');
        if (/^\s*automaxx\b/im.test(X.toText(g.node.b))) return 'menu';
        for (const l of X.toText(g.node.b).split('\n')) {
          if (/^\s*@?(if|goto|for|call|shift)\b/i.test(l)) { print(`This pretend DOS leaves out: ${l.trim()}`); continue; }
          if (await exec(l.replace(/%(\d)/g, (s, i) => args[i - 1] || ''), depth + 1) === 'menu') return 'menu';
        }
        return undefined;
      }
      const run = X.programs[g.node.r];
      if (/^(EXE|COM)$/.test(ext) && run) return await run(args);
      print(/^(EXE|COM)$/.test(ext) ? 'Real DOS programs can\'t run on this pretend disk.' : 'Bad command or file name');
    } catch (e) {
      if (!(e instanceof X.Oops)) console.error(e);
      into = send ? null : into; print(e.message);
    } finally {
      if (send) { const text = into; into = null; if (text) try { const old = send[2] === '>>' && D.get(send[3]).node?.b || ''; D.write(send[3], old + X.toBytes(`${text.join('\n')}\n`)); X.fileSaved(send[3]); } catch (e) { print(e.message); } }
    }
    return undefined;
  };

  const HELLO = ['AUTOMAXX v3.41 (c) Copyright 1986-90 The Computer Enhancement Group.', '', 'You are in the command interpreter.  Enter any DOS executable command, or', 'use the UP and DOWN keys to recall previous commands.  Full editing', 'and reentry of DOS commands is supported.  Use PgUp and PgDn to scroll and', 'recall screen output.  To exit press ESC.', ''];
  const show = (help, quiet) => {
    if (view) return view;
    const input = h('input', {id: 'dos', type: 'text', 'data-focus': true, 'aria-label': 'DOS command', maxlength: 128, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go'});
    const mark = h('label', {for: 'dos'}, '>'), path = h('p', {class: 'path'}), out = h('div', {class: 'out', role: 'log', 'aria-label': 'What DOS printed', tabindex: '-1'});
    let at = past.length, homes = 0;
    const line = h('div', {class: 'line'}, mark, input);
    const recall = (n) => { at = Math.max(0, Math.min(past.length, at + n)); input.value = past[at] || ''; input.setSelectionRange(input.value.length, input.value.length); };
    const send = async () => {
      if (view.waiting) return view.waiting();
      if (busy) return undefined;
      const cmd = input.value.trim();
      if (!cmd) return X.close(view);
      seen.push({text: prompt() + cmd, cmd}); past.push(cmd); at = past.length; input.value = '';
      paint();
      if (await job([cmd]) === 'menu') X.close(view);
      return undefined;
    };
    if (!seen.length && !quiet) seen.push(...HELLO.map((text) => ({text})));
    view = {
      title: 'DOS', head: ['AUTOMAXX', 'command interpreter'], full: true, left: true, out, input, el: h('section', {class: 'sheet dos', 'aria-label': 'DOS', onclick: (e) => { if (view?.waiting) view.waiting(); else if (e.target === out && !String(getSelection())) input.focus(); }}, out, path, line),
      help: help || 'HELP lists the commands',
      shown: () => { path.textContent = `Path: ${prompt().slice(0, -1)}`; path.hidden = line.hidden = !!view.waiting; paint(); },
      buttons: () => (view.waiting ? [{key: 'Enter', label: 'Continue', act: () => view?.waiting?.()}] : [
        {key: 'Enter', label: 'Run', act: send}, {key: '↑', label: 'Last command', act: () => recall(-1)}, {key: '↓', label: 'Next', act: () => recall(1)},
        {key: 'Alt W', label: 'Save the output', act: () => keep()}, X.back(X.config.quit ? 'Back to AUTOMAXX' : 'Back')]),
      alt: (l) => (l === 'W' ? (keep(), true) : false),
      keys: (k, e) => {
        if (view.waiting) { if (/^(Shift|Control|Meta)$/.test(k)) return false; view.waiting(); return true; }
        if (k !== 'Home' && k !== 'End') homes = 0;
        if (k === 'Enter') send();
        else if (k === 'Escape') X.close(view);
        else if (k === 'ArrowUp' || (k === '-' && e.location === 3)) recall(-1);
        else if (k === 'ArrowDown' || (k === '+' && e.location === 3)) recall(1);
        else if (k === 'PageUp') out.scrollTop -= out.clientHeight * 0.9;
        else if (k === 'PageDown') out.scrollTop += out.clientHeight * 0.9;
        else if (k === 'Home') { if (homes < 0 || ++homes < 2) return false; out.scrollTop = 0; homes = 0; }
        else if (k === 'End') { homes = homes > 0 ? 0 : homes; if (--homes > -2) return false; out.scrollTop = out.scrollHeight; homes = 0; }
        else return false;
        return true;
      },
      closed: () => { const w = view.waiting; view = null; w?.(); },
    };
    X.open(view);
    return view;
  };
  const keep = () => X.attempt(() => { D.write('SAVE-DOS.TXT', X.toBytes(`${seen.map((l) => l.text).join('\n')}\n`)); X.say(`Saved in ${prompt().slice(0, -1).replace(/\\$/, '')}\\SAVE-DOS.TXT`); });

  // Runs commands one after another on the DOS screen, and says how the last one ended.
  const job = async (lines) => {
    busy = true;
    let end;
    try { for (const l of lines) { end = await exec(l); if (end === 'menu' || !view) break; if (view) view.shown(); } } finally { busy = null; }
    if (view && X.top() === view) X.settle();
    return end;
  };
  X.dosBusy = () => !!busy;
  X.dos = () => { if (!X.config.dos) { X.beep(); X.say('Access denied: DOS is switched off in MENU.BAT'); return; } show(); };
  // For a menu option: what comes up on the screen starts clean, and MENU at the end comes straight back.
  X.runCommands = async (lines, {stay} = {}) => {
    if (busy) { X.beep(); X.say('DOS is still busy with something else.'); return; }
    show('Working', true); C.CLS();
    let end = await job(lines);
    if (stay && end !== 'menu' && view) { await wait(); end = 'menu'; }
    if (!view) return;
    if (end === 'menu') { X.close(view); return; }
    view.help = 'Type MENU, or press Esc, to go back to AUTOMAXX'; X.settle();
  };
  X.goodbye = (words) => { if (!X.config.dos) { X.beep(); X.say('Access denied: DOS is switched off in MENU.BAT'); return; } show('Type MENU, or press Esc, to go back to AUTOMAXX', true); C.CLS(); print(words); X.settle(); };
  X.runFile = (path) => X.runCommands([path], {stay: true});
})();
