// Your setup: keeping it, moving it and starting over. Also the colors, the settings, the help and the version screen.
(() => {
  const X = window.MAXX, D = X.disk, {h} = X;

  // The sixteen colors a PC could show.
  const PC = [['Black', '#000000'], ['Blue', '#0000aa'], ['Green', '#00aa00'], ['Cyan', '#00aaaa'], ['Red', '#aa0000'], ['Magenta', '#aa00aa'], ['Brown', '#aa5500'], ['Light gray', '#aaaaaa'],
    ['Dark gray', '#555555'], ['Light blue', '#5555ff'], ['Light green', '#55ff55'], ['Light cyan', '#55ffff'], ['Light red', '#ff5555'], ['Light magenta', '#ff55ff'], ['Yellow', '#ffff55'], ['White', '#ffffff']];
  const PARTS = {desk: ['Desk top', 1], win: ['Windows', 1], text: ['Words in windows', 15], title: ['Titles and keys', 14], bar: ['Bar and keys', 3], pick: ['The picked line', 15]};
  const BW = {desk: 0, win: 0, text: 7, title: 15, bar: 7, pick: 7};
  const SCHEMES = [['Blue, as it was', {}], ['Night watch', {desk: 0, win: 0, text: 10, title: 14, bar: 2, pick: 10}], ['Amber', {desk: 0, win: 6, text: 15, title: 14, bar: 14, pick: 14}], ['Red alert', {desk: 0, win: 4, text: 15, title: 14, bar: 7, pick: 15}], ['Plum', {desk: 5, win: 5, text: 15, title: 11, bar: 11, pick: 15}]];
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ink = (hex) => (light(hex) > 0.18 ? '#000000' : '#ffffff');
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  X.applyLook = () => {
    const look = D.state.look, bw = look.mode === 'bw' || !X.config.color, s = document.documentElement.style;
    const c = Object.fromEntries(Object.entries(PARTS).map(([k, [, d]]) => [k, PC[bw ? BW[k] : +(look[k] ?? d)][1]]));
    // Words nobody could read are never drawn, whatever was picked.
    if (contrast(c.text, c.win) < 4.5) c.text = ink(c.win);
    if (contrast(c.title, c.win) < 4.5) c.title = ink(c.win);
    for (const [k, v] of Object.entries(c)) s.setProperty(`--${k}`, v);
    s.setProperty('--bar-ink', ink(c.bar)); s.setProperty('--pick-ink', ink(c.pick)); s.setProperty('--desk-ink', ink(c.desk));
  };
  X.colors = () => new Promise((done) => {
    const old = {...D.state.look}; let ok = false;
    const el = h('div', {class: 'body'});
    const paint = () => {
      const look = D.state.look;
      el.replaceChildren(h('p', {class: 'actions'}, SCHEMES.map(([n, c], i) => h('button', {type: 'button', 'data-focus': i === 0, onclick: () => { D.state.look = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, String(v)])); X.applyLook(); paint(); X.focus(); X.say(n); }}, n))),
        ...Object.entries(PARTS).map(([k, [label, d]]) => {
          const s = h('select', {id: `c-${k}`, value: +(look[k] ?? d), onchange: () => { look[k] = s.value; X.applyLook(); X.say(`${label}: ${PC[s.value][0]}.`); }}, PC.map(([n], i) => h('option', {value: i}, n)));
          return h('p', {class: 'field'}, h('label', {for: `c-${k}`}, label), s);
        }), h('p', {class: 'note'}, 'If two colors are too close to read, the words turn black or white instead.'));
    };
    delete D.state.look.mode; X.applyLook(); paint();
    const v = {title: 'Colors', full: true, el: h('section', {class: 'sheet form', 'aria-label': 'Colors'}, h('h2', null, 'Pick your own colors'), el), help: 'The screen changes as you pick. F10 keeps the colors, Esc puts the old ones back.',
      closed: () => { if (!ok) { D.state.look = old; X.applyLook(); } D.save(); done(); },
      buttons: [{key: 'F10', label: 'Keep these', class: 'main', act: () => { ok = true; X.close(v); }}, X.back('Cancel')], keys: (k) => { if (k === 'F10') { ok = true; X.close(v); } else if (k === 'Escape') X.close(v); else return false; return true; }};
    X.open(v);
  });
  X.programs.SETUP = () => X.colors();

  // ---- the switches in MENU.BAT, as a form ----
  X.settings = () => {
    const c = X.readConfig(), body = h('div', {class: 'body'});
    const tick = (k, label, flip) => { const i = h('input', {type: 'checkbox', id: `s-${k}`, onchange: () => { c[k] = flip ? !i.checked : i.checked; }}); i.checked = flip ? !c[k] : c[k]; return h('p', {class: 'tick'}, h('label', null, i, ` ${label}`)); };
    const line = (k, label, note, type = 'text', more) => { const i = h('input', {type, id: `s-${k}`, value: c[k], autocomplete: 'off', spellcheck: 'false', oninput: () => { c[k] = type === 'number' ? Math.min(more.max, Math.max(more.min, +i.value || more.min)) : i.value.trim(); }, ...more}); return h('p', {class: 'field'}, h('label', {for: `s-${k}`}, label), i, note && h('small', null, note)); };
    body.append(
      h('h3', null, 'Switches'), tick('color', 'Show it in color'), tick('menu', 'Show the menus'), tick('files', 'Allow the file manager'), tick('erase', 'Allow erasing in the file manager'), tick('dos', 'Allow the way to DOS'), tick('quit', 'Allow quitting to DOS'),
      tick('clock', 'Show the clock when the screen goes dark'), tick('secure', 'Security mode: reach other menus only through options'), tick('log', 'Write down which options are used, in AUTOMAXX.LOG'),
      h('h3', null, 'Settings'), line('blank', 'Minutes before the screen goes dark', '60 means never.', 'number', {min: 1, max: 60}), line('sort', 'Starting order of the files', 'spnaseag: sort, primary name ascending, secondary extension ascending, go.', 'text', {maxlength: 8}),
      line('macro', 'Keys to press when AUTOMAXX starts', 'f opens the file manager. \\0 goes to the second menu.', 'text', {maxlength: 60}), line('dat', 'The menu file', null, 'text', {maxlength: 80}),
      h('p', {class: 'note'}, 'This writes the automaxx line in C:\\MAXX\\MENU.BAT, which you can also change by hand.'));
    const save = () => X.attempt(() => { if (/\s/.test(c.macro)) throw new X.Oops('Use {space} for a space in the keys.'); X.writeConfig(c); X.datChanged(); X.close(v); X.say('The settings are kept.'); });
    const v = {title: 'Settings', full: true, el: h('section', {class: 'sheet form', 'aria-label': 'Settings'}, h('h2', null, 'Settings'), body), help: 'F10 keeps the settings, Esc leaves them as they were.',
      buttons: [{key: 'F10', label: 'Keep these', class: 'main', act: save}, X.back('Cancel')], keys: (k) => { if (k === 'F10') save(); else if (k === 'Escape') X.close(v); else return false; return true; }};
    X.open(v);
  };

  // ---- keeping it ----
  X.download = (name, data, type) => { const a = h('a', {href: URL.createObjectURL(new Blob([data], {type})), download: name}); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000); };
  const bytesOf = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  X.bytesOf = bytesOf;
  X.textOf = (buf) => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };
  const chooseFile = (accept, many) => new Promise((done) => { const i = h('input', {type: 'file', accept, multiple: many, hidden: true, onchange: () => { done([...i.files]); i.remove(); }, oncancel: () => { done([]); i.remove(); }}); document.body.append(i); i.click(); });
  const packed = () => JSON.stringify({automaxx: 'setup', made: X.now(), ...D.state});

  const take = async (text) => {
    const s = X.attempt(() => { let o; try { o = JSON.parse(text); } catch { throw new X.Oops('That is not an AUTOMAXX setup.'); } return D.check(o); });
    if (!s) return;
    if (await X.letters('Import', 'This takes the place of your menus, files and colors here. Go on?', [{key: 'Y', label: 'Yes, use the one I chose', value: 'y'}, {key: 'N', label: 'No, keep what I have', value: 'n'}], 'n') !== 'y') return;
    D.state = s; D.save(); begin('Your setup is in.');
  };
  const begin = (words) => { while (X.stack.length > 1) X.close(X.stack[1]); X.datChanged(); X.showMenu(0); X.say(words); };
  X.exportSetup = () => {
    const text = packed(), area = h('textarea', {id: 'pack', readonly: true, rows: 5, 'data-focus': true, value: text});
    const copy = async () => { try { await navigator.clipboard.writeText(text); X.say('Copied. Paste it somewhere safe.'); } catch { area.focus(); area.select(); X.say('It is all selected. Copy it with your browser.'); } };
    const v = {title: 'Export', el: X.frame('Export your setup', h('p', null, 'This is everything: menus, files, macros and colors. Save it as a file, or copy it and paste it into Import somewhere else.'), h('label', {for: 'pack'}, 'Your setup'), area), help: 'If saving a file does nothing here, use Copy.',
      buttons: [{key: 'S', label: 'Save as a file', act: () => { X.download('automaxx-setup.json', text, 'application/json'); X.say('Saving automaxx-setup.json. If nothing happens here, use Copy.'); }}, {key: 'C', label: 'Copy', act: copy}, X.back('Close')],
      keys: (k, e) => { if (k === 'Escape') X.close(v); else if (e.ctrlKey || e.metaKey) return false; else if (/^s$/i.test(k)) v.buttons[0].act(); else if (/^c$/i.test(k)) copy(); else return false; return true; }};
    X.open(v);
  };
  X.importSetup = () => {
    const area = h('textarea', {id: 'pack', rows: 5, 'data-focus': true, spellcheck: 'false'});
    const v = {title: 'Import', el: X.frame('Import a setup', h('label', {for: 'pack'}, 'Choose the file you exported, or paste what you copied here'), area), help: 'Nothing changes until you say yes.',
      buttons: [{label: 'Choose a file', act: async () => { const [f] = await chooseFile('.json,application/json'); if (f) take(await f.text()); }}, {key: 'F10', label: 'Use what I pasted', act: () => { if (area.value.trim()) take(area.value); else { X.beep(); X.say('Paste a setup first.'); } }}, X.back('Cancel')],
      keys: (k) => { if (k === 'Escape') X.close(v); else if (k === 'F10') v.buttons[1].act(); else return false; return true; }};
    X.open(v);
  };
  X.bringIn = async () => {
    const list = await chooseFile('', true); let n = 0;
    try {
      for (const f of list) {
        if (f.size > D.free(D.state.drive)) throw new X.Oops(`${f.name} is too big for drive ${D.state.drive}:`);
        let b = X.textOf(await f.arrayBuffer());
        if (/[\x80-\xff]/.test(b) || /\.txt$/i.test(f.name)) try { const t = new TextDecoder('utf-8', {fatal: true}).decode(bytesOf(b)); if (X.isText(b)) b = X.toBytes(t.replace(/^\ufeff/, '')); } catch { /* not words: keep the bytes */ }
        const [a, e] = X.split(X.fitName(f.name)); let name = e ? `${a}.${e}` : a;
        for (let i = 1; D.get(name).node; i++) name = `${a.slice(0, 7 - String(i).length)}~${i}${e ? `.${e}` : ''}`;
        D.write(name, b); n++;
      }
    } catch (e) { X.oops(e); return; }
    if (n) { X.settle(); X.say(`${n} file${n === 1 ? '' : 's'} brought in to ${D.path(D.state.drive, D.state.cwd[D.state.drive])}`); }
  };
  X.fileCommands.push({key: 'I', label: 'bring In', help: 'Put a copy of a file from your computer on the pretend disk.', act: () => X.bringIn()},
    {key: 'G', label: 'Get out', help: 'Save the file at the marker to your computer.', act: (f) => { const r = f.file(); X.download(r.name, bytesOf(r.node.b), 'application/octet-stream'); X.say(`Saving ${r.name} to your computer, if this browser allows it here.`); }});

  X.reset = async () => {
    if (await X.letters('Start over', 'Put everything back the way it was the first time? Your menus, files, macros and colors here will be gone.', [{key: 'Y', label: 'Yes, start over', value: 'y'}, {key: 'N', label: 'No, keep it all', value: 'n'}], 'n') !== 'y') return;
    D.state = X.fresh(); D.saveNow(); begin('Everything is back the way it started.');
  };
  X.savedWords = () => (D.saved ? 'Your menus, files and colors are kept in this browser as you go. They stay on this device, and nobody else sees them.' : `Nothing can be kept right now, because ${D.why}. Everything works until you close the page. Export keeps a copy.`);
  X.savedChanged = () => { if (!D.saved) { X.beep(); X.say(`This can't be kept, because ${D.why}. Your setup has an Export.`); } };
  X.setup = () => {
    const L = X.list([
      {key: 'S', label: 'Settings', help: 'What to switch on or off, the dark screen and the starting order.', act: () => X.settings()},
      {key: 'C', label: 'Colors', help: 'Pick your own colors.', act: () => X.colors()},
      {key: 'E', label: 'Export', help: 'Save all of it as one file, or copy it.', act: () => X.exportSetup()},
      {key: 'I', label: 'Import', help: 'Bring in a setup you exported.', act: () => X.importSetup()},
      {key: 'R', label: 'Start over', help: 'Put the sample menus and files back.', act: () => X.reset()}]);
    const v = {title: 'Your setup', el: X.frame('Your setup', h('p', null, X.savedWords()), L.el), help: L.help, buttons: [X.back('Close')], keys: (k) => (k === 'Escape' ? (X.close(v), true) : L.keys(k))};
    X.open(v);
  };

  // ---- help ----
  X.helpTopics = [
    ['The menus', ['Each window is a menu of up to eight options, and you can have fifty menus. The arrow points at the current option.', '↑ ↓ and Space move the arrow. Enter runs the option. 1 to 8 and F1 to F8 run one directly.', '← → , PgUp PgDn, F9 and F10 turn to the other menus. Home goes to the first and End to the last.', '+ runs an option and comes straight back afterwards.', '/ opens the commands. C, F, L and X are the quick ones: change directory, files, drive and DOS.', 'By touch, tap an option. The keys along the bottom do the rest.']],
    ['Making your own menus', ['Choose Change the menus. Pick a menu, then add an option: give it a name and say what it does. An option can open a program, go to another menu, open a file or run DOS commands.', 'The form writes a plain text file, C:\\MAXX\\AUTOMAXX.DAT, in the format of the 1990 manual. The first character of a line says what it is:', '%  a menu title\n*  an option\n+  a DOS command to run\n>  the menu to go to\n?  a password to ask for\n&  a question to ask; the answers are &1, &2\n@  times to run at, like @13:15\n!  keys to press\n^  a macro, like ^A "keys"\n$  another menu file to load\n;  a comment', 'A line with +menu at the end brings you back to the menu. Without it, you stay at the DOS prompt.', 'Options with a time run only while this page is open.', 'Passwords are here to show how it worked. Anyone using this browser can read them, so don\'t use a real one.']],
    ['The file manager', ['Press F on the menu. Enter opens a directory, runs a program or shows a text file.', 'Space tags a file. Copy, move and erase work on the tagged files, or on the one at the marker when none is tagged.', 'B backup copy     C change directory\nDel erase or wipe  E edit\nF filter by mask   L change drive\nM move             N find a name\nO copy             R rename\nS sort             T tag many\nV view             X DOS command\nTab unerase        Ins new file\nI bring a file in  G get a file out', '/ lists every command.', 'Erased files can be brought back with Tab, until newer ones push them out. Wiped files can\'t.']],
    ['The directory tree', ['C opens it. The arrows move, and a letter jumps to the next directory that starts with it. Enter selects.', 'Ins makes a directory inside the current one, Del removes an empty one, F2 renames it and Tab changes the drive. The 1990 program used Ctrl with M, R and N, but browsers keep most of those.', 'Ctrl and Enter selects a directory without leaving the tree.']],
    ['DOS', ['X opens a prompt. DIR, CD, MD, RD, COPY, MOVE, REN, DEL, TYPE, ECHO, CLS, VER, TREE, ATTRIB, VOL, LABEL, DATE, TIME and WHEREIS work, and so do batch files. HELP lists them.', '↑ and ↓ bring back what you typed. PgUp and PgDn scroll. Tap an old command to put it back on the line. Alt and W saves the output in SAVE-DOS.TXT.', 'Enter on an empty line, or Esc, goes back.', 'It is a pretend DOS on a pretend disk. It can\'t run real DOS programs or reach your computer.']],
    ['The Alt menu', ['Hold Alt and press a letter, or press Alt by itself to see the list. Where the browser or a Mac keeps Alt for itself, use ` or the button at the top.']],
    ['Keeping your setup', ['Everything you make is kept in this browser, on this device. Private windows forget it, and so does clearing the browser\'s data.', 'Your setup has Export and Import, to keep a copy or move it to another computer, and Start over, to put the samples back.']],
  ];
  X.help = () => {
    if (X.top().title === 'Help') return;
    const words = h('div', {class: 'words help'}), tabs = [];
    const pick = (i) => { const [t, ps] = X.helpTopics[i]; words.replaceChildren(h('h3', null, t), ...ps.map((p) => (p.includes('\n') ? h('pre', null, p) : h('p', null, p)))); tabs.forEach((b, n) => { b.classList.toggle('on', n === i); if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); words.scrollTop = 0; at = i; };
    let at = 0;
    X.helpTopics.forEach(([t], i) => tabs.push(h('button', {type: 'button', 'data-focus': i === 0, onclick: () => pick(i)}, t)));
    const step = (n) => { pick((at + n + tabs.length) % tabs.length); tabs[at].focus(); };
    const v = {title: 'Help', full: true, el: h('section', {class: 'sheet helps', 'aria-label': 'Help'}, h('h2', null, 'Help'), h('nav', {'aria-label': 'Topics'}, tabs), words), help: 'Pick a topic. PgUp and PgDn scroll. Esc goes back.',
      buttons: [X.back()], keys: (k) => { if (k === 'Escape') X.close(v); else if (k === 'ArrowDown' || k === 'ArrowRight') step(1); else if (k === 'ArrowUp' || k === 'ArrowLeft') step(-1); else if (k === 'PageDown') words.scrollTop += words.clientHeight * 0.9; else if (k === 'PageUp') words.scrollTop -= words.clientHeight * 0.9; else return false; return true; }};
    pick(0); X.open(v);
  };
  X.version = () => X.tell('Version', h('div', {class: 'words'},
    h('p', null, h('strong', null, 'AUTOMAXX on the web')), h('p', null, 'A new program that works the way the 3.41 manual says the original did. None of the original\'s code is in it.'),
    h('p', null, 'AUTOMAXX, "The Ultimate DOS Environment", is copyright 1986 to 1990 by The Computer Enhancement Group.')));
})();
