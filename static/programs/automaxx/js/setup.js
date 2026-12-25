// Your setup: keeping it, moving it and starting over. Also the colors, the settings, the help and the version screen.
(() => {
  const X = window.MAXX, D = X.disk, {h} = X;

  // The sixteen colors a PC could show.
  const PC = [['Black', '#000000'], ['Blue', '#0000aa'], ['Green', '#00aa00'], ['Cyan', '#00aaaa'], ['Red', '#aa0000'], ['Magenta', '#aa00aa'], ['Brown', '#aa5500'], ['Light gray', '#aaaaaa'],
    ['Dark gray', '#555555'], ['Light blue', '#5555ff'], ['Light green', '#55ff55'], ['Light cyan', '#55ffff'], ['Light red', '#ff5555'], ['Light magenta', '#ff55ff'], ['Yellow', '#ffff55'], ['White', '#ffffff']];
  // Which color each part of the screen starts with: the ones the 1990 program came with.
  const PARTS = {desk: ['Dots on the desk top', 15], bar: ['Top line and date line', 1], clock: ['The clock', 4], edge: ['Border of a menu', 1], head: ['Title of a menu', 12], win: ['Inside a menu', 3], pick: ['The option at the arrow', 15], text: ['File names and messages', 14], trim: ['Lines, frames and commands', 3]};
  const BW = {desk: 7, bar: 0, clock: 7, edge: 7, head: 0, win: 0, pick: 15, text: 7, trim: 7};
  const SCHEMES = [['As it was in 1990', {}], ['Night watch', {desk: 2, bar: 0, clock: 2, edge: 2, head: 10, win: 0, pick: 15, text: 10, trim: 2}], ['Amber', {desk: 6, bar: 6, clock: 14, edge: 6, head: 14, win: 0, pick: 15, text: 14, trim: 6}], ['Red alert', {desk: 4, bar: 4, clock: 14, edge: 4, head: 14, win: 7, pick: 4, text: 15, trim: 12}], ['Plum', {desk: 13, bar: 5, clock: 11, edge: 5, head: 11, win: 7, pick: 5, text: 15, trim: 13}]];
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ink = (hex) => (light(hex) > 0.18 ? '#000000' : '#ffffff');
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  X.applyLook = () => {
    const look = D.state.look, bw = look.mode === 'bw' || !X.config.color, s = document.documentElement.style;
    const c = Object.fromEntries(Object.entries(PARTS).map(([k, [, d]]) => [k, PC[bw ? BW[k] : +(look[k] ?? d)][1]]));
    const on = (color, ground, least = 4.5) => (contrast(color, ground) >= least ? color : ink(ground)); // words nobody could read are never drawn
    const set = {'--bar': c.bar, '--clock': c.clock, '--edge': c.edge, '--win': c.win, '--trim': c.trim, '--ink': ink(c.win), '--pick': on(c.pick, c.win, 2.5), '--text': on(c.text, '#000000'), '--trim-ink': ink(c.trim),
      '--bar-ink': on(bw ? '#aaaaaa' : '#55ffff', c.bar), '--date': on(bw ? '#aaaaaa' : '#55ff55', c.bar), '--line': on(bw ? '#555555' : '#5555ff', c.edge, 1.5), '--head': on(bw ? '#aaaaaa' : c.head, '#000000')};
    if (contrast(c.trim, '#000000') < 3) set['--trim'] = '#aaaaaa';
    for (const [k, v] of Object.entries(set)) s.setProperty(k, v);
    const dots = (d, w, tall, color) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${tall}' shape-rendering='crispEdges'><path d='${d}' fill='${color}'/></svg>`)}")`;
    s.setProperty('--dither', dots('M0 0h1v1H0zM2 1h1v1H2z', 4, 2, c.desk)); s.setProperty('--shade', dots('M0 0h2v2H0zM2 2h2v2H2z', 4, 4, set['--trim']));
  };
  // A small copy of the two screens, so the colors can be seen while they are picked.
  X.preview = () => h('div', {class: 'preview', 'aria-hidden': 'true'},
    h('div', {class: 'menus'}, h('section', {class: 'window menu'}, h('h2', null, '[ MENU of MENUs ]'), h('div', {class: 'box'}, h('ol', {class: 'list'}, ['APPLICATION PROGRAMS', 'COMMUNICATION', 'DOS COMMANDS'].map((t, i) => h('li', null, h('span', {class: `row${i ? '' : ' on'}`}, h('i', null, i ? ' ' : '►'), h('span', null, `F${i + 1}`), h('em', null, t)))))), h('p', {class: 'edge'}, '[ Menu 1 of 7 ]'))),
    h('p', null, 'AUTOMAXX.DAT    8,178  11-10-90'));
  X.colors = () => new Promise((done) => {
    const old = {...D.state.look}; let ok = false;
    const el = h('div', {class: 'body'});
    const paint = () => {
      const look = D.state.look;
      el.replaceChildren(h('p', {class: 'actions'}, SCHEMES.map(([n, c], i) => h('button', {type: 'button', 'data-focus': i === 0, onclick: () => { D.state.look = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, String(v)])); X.applyLook(); paint(); X.focus(); X.say(n); }}, n))), X.preview(),
        h('div', {class: 'swatches'}, Object.entries(PARTS).map(([k, [label, d]]) => {
          const s = h('select', {id: `c-${k}`, value: +(look[k] ?? d), onchange: () => { look[k] = s.value; X.applyLook(); X.say(`${label}: ${PC[s.value][0]}.`); }}, PC.map(([n], i) => h('option', {value: i}, n)));
          return h('p', {class: 'field'}, h('label', {for: `c-${k}`}, label), s);
        })), h('p', {class: 'note'}, 'If two colors are too close to read, the words turn black or white instead.'));
    };
    delete D.state.look.mode; X.applyLook(); paint();
    const v = {title: 'AUTOMAXX SETUP: colors', full: true, left: true, el: h('section', {class: 'sheet form', 'aria-label': 'Colors'}, el), help: 'F10 keeps the colors, Esc puts the old ones back',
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
      line('macro', 'Keys to press when AUTOMAXX starts', '!f in MENU.BAT, so f here, starts it as a file manager. \\0 goes to the second menu.', 'text', {maxlength: 60}), line('dat', 'The menu file', null, 'text', {maxlength: 80}),
      h('p', {class: 'note'}, 'This writes the automaxx line in C:\\MAXX\\MENU.BAT, which you can also change by hand.'));
    const save = () => X.attempt(() => { if (/\s/.test(c.macro)) throw new X.Oops('Use {space} for a space in the keys.'); X.writeConfig(c); X.datChanged(); X.close(v); X.say('The settings are kept.'); });
    const v = {title: 'Settings, kept in MENU.BAT', full: true, left: true, el: h('section', {class: 'sheet form', 'aria-label': 'Settings'}, body), help: 'F10 keeps the settings, Esc leaves them as they were.',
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
    const v = {title: 'Export', el: X.wide(X.frame('Export your setup', h('p', null, 'This is everything: menus, files, macros and colors. Save it as a file, or copy it and paste it into Import somewhere else.'), h('label', {for: 'pack'}, 'Your setup'), area)), help: 'If saving a file does nothing here, use Copy.',
      buttons: [{key: 'S', label: 'Save as a file', act: () => { X.download('automaxx-setup.json', text, 'application/json'); X.say('Saving automaxx-setup.json. If nothing happens here, use Copy.'); }}, {key: 'C', label: 'Copy', act: copy}, X.back('Close')],
      keys: (k, e) => { if (k === 'Escape') X.close(v); else if (e.ctrlKey || e.metaKey) return false; else if (/^s$/i.test(k)) v.buttons[0].act(); else if (/^c$/i.test(k)) copy(); else return false; return true; }};
    X.open(v);
  };
  X.importSetup = () => {
    const area = h('textarea', {id: 'pack', rows: 5, 'data-focus': true, spellcheck: 'false'});
    const v = {title: 'Import', el: X.wide(X.frame('Import a setup', h('label', {for: 'pack'}, 'Choose the file you exported, or paste what you copied here'), area)), help: 'Nothing changes until you say yes.',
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
  X.fileCommands.push({key: 'K', label: 'Keep a copy of a file from my computer', help: 'Put a copy of a file from your computer on the pretend disk.', act: () => X.bringIn()},
    {key: 'G', label: 'Get out to my computer', help: 'Save the file at the marker to your computer.', act: (f) => { const r = f.file(); X.download(r.name, bytesOf(r.node.b), 'application/octet-stream'); X.say(`Saving ${r.name} to your computer, if this browser allows it here.`); }});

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
      {key: 'T', label: 'sTart over', help: 'Put the sample menus and files back.', act: () => X.reset()}]);
    const v = {title: 'Your setup', el: X.wide(X.frame('Your setup', h('p', null, X.savedWords()), L.el)), help: L.help, buttons: [X.back('Close')], keys: (k) => (k === 'Escape' ? (X.close(v), true) : L.keys(k))};
    X.open(v);
  };

  // ---- help: his manual, and a few pages about what is different here ----
  X.helpTopics = [
    ['The menus', ['↑ ↓ and Space move the arrow. Enter runs the option, and so does a click or a tap. 1 to 8 and F1 to F8 run one directly.', '← → , PgUp PgDn, F9 and F10 turn to the other menus. Home goes to the first and End to the last.', '/ opens the commands. C, F, L and X work without it: change directory, files, drive and DOS. The right mouse button opens the commands too, and closes whatever is open.', 'Alt with a letter works anywhere: Alt H is help. Where the browser or a Mac keeps Alt for itself, press ` for the same list, or use ALT menu at the bottom.', 'By touch, everything along the bottom is a button.']],
    ['Making your own menus', ['Choose Change the menus. Pick a menu, then add an option: give it a name and say what it does. An option can open a program, go to another menu, open a file or run DOS commands.', 'The form writes C:\\MAXX\\AUTOMAXX.DAT, in his own format. Menu_Creation, above, explains it.', 'His own sample menus are on the disk as SAMPLE.DAT, and "The sample menus from 1990" shows them. Most of their options run programs that aren\'t on this disk.', 'Options with a time (@) run only while this page is open.', 'Passwords are here to show how it worked. Anyone using this browser can read them, so don\'t use a real one.']],
    ['The file manager', ['With no file tagged, a command works on the file at the marker. The 1990 one asked you to tag it first.', 'A click or a tap tags a file, and a double click runs or reads it.', 'Extra commands, behind /:', 'Tab  unerase           Ins  new file\nK    a file from your computer\nG    a file to your computer', 'Erased files can be brought back with Tab, until newer ones push them out. Wiped files can\'t.', 'In the tree, Ins, Del and F2 do the work of Ctrl with M, R and N, because browsers keep some of those.']],
    ['DOS', ['DIR, CD, MD, RD, COPY, MOVE, REN, DEL, TYPE, ECHO, CLS, VER, TREE, ATTRIB, VOL, LABEL, DATE, TIME and WHEREIS work, and so do batch files. HELP lists them.', '↑ and ↓ bring back what you typed, like the grey - and + keys. PgUp and PgDn scroll. Alt and W saves the output in SAVE-DOS.TXT.', 'It is a pretend DOS on a pretend disk. It can\'t run real DOS programs or reach your computer.', 'Encryption is there to show how it worked, so don\'t trust it with real secrets.']],
    ['Keeping your setup', ['Everything you make is kept in this browser, on this device. Private windows forget it, and so does clearing the browser\'s data.', 'Your setup has Export and Import, to keep a copy or move it to another computer, and Start over, to put the samples back.']],
  ];
  X.help = () => {
    if (X.top().title === 'Help') return;
    const topics = [...X.manual, ['This web version', X.helpTopics]], ours = topics.length - 1;
    const words = h('div', {class: 'scroll', tabindex: -1}), count = h('span'), tabs = [];
    let at = 0, page = 0;
    const marked = (t) => t.split(/([\u0001-\u0003])/).reduce((a, x) => { if (/^[\u0001-\u0003]$/.test(x)) a.now = x; else if (x) a.push(a.now === '\u0002' ? h('b', null, x) : a.now === '\u0003' ? h('u', null, x) : x); return a; }, []);
    // On a phone his paragraphs are set again to fit. Tables and drawings keep their lines, and slide sideways.
    const narrow = (p) => {
      let mode = '\u0001';
      return p.split(/\n[ \u0001]*\n/).map((block) => {
        const start = mode, all = block.match(/[\u0001-\u0003]/g), plain = block.replace(/[\u0001-\u0003]/g, '').split('\n').filter((l) => l.trim());
        if (all) mode = all[all.length - 1];
        const drawn = plain.length > 1 && (/[│║╟┌└╔╚]/.test(block) || plain.some((l) => /\S {3,}\S/.test(l) || /^\s*[*•-] /.test(l)));
        if (!plain.length) return null;
        return h('p', {class: drawn ? 'drawn' : null}, ...marked(start + (drawn ? block.replace(new RegExp(`^ {0,${Math.min(...plain.map((l) => /^ */.exec(l)[0].length))}}`, 'gm'), '') : block.trim().replace(/\s*\n\s*/g, ' '))));
      }).filter(Boolean);
    };
    const paint = () => {
      const p = topics[at][1][page];
      words.replaceChildren(at === ours ? h('pre', {class: 'ownwords'}, h('u', null, ` ${p[0]} `), '\n\n', p[1].join('\n\n')) : h('pre', null, ...(innerWidth <= 760 ? narrow(p) : marked(p))));
      words.scrollTop = 0; count.textContent = `screen ${page + 1} of ${topics[at][1].length}`;
      tabs.forEach((b, n) => { b.classList.toggle('on', n === at); b.tabIndex = n === at ? 0 : -1; b.toggleAttribute('data-focus', n === at); if (n === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    };
    const pick = (i, n = 0) => { at = (i + topics.length) % topics.length; page = n; paint(); tabs[at].focus({preventScroll: true}); tabs[at].scrollIntoView?.({block: 'nearest', inline: 'nearest'}); };
    const turn = (n) => { const all = topics[at][1].length; if (page + n < 0 || page + n >= all) { X.beep(); return; } page += n; paint(); };
    topics.forEach(([t], i) => tabs.push(h('button', {type: 'button', onclick: () => pick(i)}, t)));
    const v = {title: 'Help', full: true, el: h('section', {class: 'sheet helps', 'aria-label': 'Help'}, h('nav', {'aria-label': 'Topics'}, tabs.slice(0, ours)), h('p', {class: 'ours'}, 'New: ', tabs[ours]), words,
        h('p', {class: 'cyan'}, h('button', {type: 'button', 'data-page': true, onclick: () => turn(-1)}, 'PgUp-previous'), count, h('button', {type: 'button', 'data-page': true, onclick: () => turn(1)}, 'PgDn-next'))),
      help: '', buttons: [X.back('Quit help')],
      keys: (k) => { if (k === 'Escape') X.close(v); else if (k === 'ArrowDown') pick(at + 1); else if (k === 'ArrowUp') pick(at - 1); else if (k === 'ArrowRight') pick(at === ours ? 0 : Math.min(ours, at + 5)); else if (k === 'ArrowLeft') pick(Math.max(0, at - 5)); else if (k === 'PageDown') turn(1); else if (k === 'PageUp') turn(-1); else if (k === 'Home') pick(0); else if (k === 'End') pick(ours); else return false; return true; }};
    paint(); X.open(v);
  };
  // His license screen, without the address it gave, and with a word on what this is.
  X.version = () => new Promise((done) => {
    const v = {title: 'Version', full: true, el: h('section', {class: 'sheet info', 'aria-label': 'Version', tabindex: 0, 'data-focus': true},
      h('section', null, h('h3', null, '< This web version >'), h('p', null, 'A new program that looks and works like AUTOMAXX 3.41. It was drawn from the screens of the real one. None of the original\'s code is in it. The help pages, the sample menus and the printer files are his own.')),
      h('section', null, h('h3', null, '< The original, 1990 >'), h('pre', null, h('strong', null, 'AUTOMAXX (R) v3.41 (c) Copyright 1986-1990 The Computer Enhancement Group.'), `
All rights reserved Worldwide.

You may use AUTOMAXX for "a THIRTY day evaluation period." This software is being marketed as shareware which means that each user must pay a license fee for use beyond the evaluation period. Licensed users receive the latest version, a printed manual, and a custom install program. Site licenses are available. The license fee is based on the following table:
`), h('pre', {class: 'art'}, `
   1 -  10 copies  $45 ea.     151 - 250 copies  $30 ea.
  11 -  50 copies  $40 ea.     251 - 500 copies  $25 ea.
  51 - 150 copies  $35 ea.     501 -     copies  $17 ea.
`), h('p', null, 'That was 1990. Nothing here is for sale.'))),
      help: 'press any key to resume', closed: done, buttons: [X.back('resume')], keys: (k) => { if (/^(Tab|Shift|Arrow|Page)/.test(k)) return false; X.close(v); return true; }};
    X.open(v);
  });
})();
