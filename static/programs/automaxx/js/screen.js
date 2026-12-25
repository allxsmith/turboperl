// The screen: a stack of windows on the desk, the title line on top, the message line and the commands below.
// Only the window on top takes keys. Every key has a button, so all of it works by touch.
(() => {
  const X = window.MAXX;
  const $ = (id) => document.getElementById(id);
  const stack = [];
  const top = () => stack[stack.length - 1];
  X.stack = stack; X.top = top;

  // h('p', {class: 'x', onclick: f}, 'words', another) makes an element. Words always go in as plain text.
  const h = X.h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false || k === 'value') continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat(3).filter((x) => x != null && x !== false));
    if (props?.value != null) el.value = props.value;
    return el;
  };

  X.drawClock = () => { $('time').textContent = ` ${new Date().toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit', second: '2-digit'}).toLowerCase()}`; };
  setInterval(X.drawClock, 1000);
  X.say = (text) => { $('message').textContent = text; };
  let sound;
  X.beep = (long) => {
    $('message').classList.remove('beep'); void $('message').offsetWidth; $('message').classList.add('beep');
    try {
      sound ||= new (window.AudioContext || window.webkitAudioContext)();
      const o = sound.createOscillator(), g = sound.createGain();
      o.type = 'square'; o.frequency.value = 880; g.gain.value = 0.04;
      o.connect(g).connect(sound.destination); o.start(); o.stop(sound.currentTime + (long ? 0.35 : 0.12));
    } catch { /* no sound here */ }
  };
  X.oops = (e) => { if (!(e instanceof X.Oops)) console.error(e); X.beep(); X.say(e.message || String(e)); };
  X.attempt = (f) => { try { return f(); } catch (e) { X.oops(e); return undefined; } };

  // A view: {el, title, full, help, keys(k, e), buttons, closed}. The first one opened stays for good.
  X.open = (view) => { stack.push(view); $('desk').append(view.el); X.settle(); return view; };
  X.close = (view = top()) => {
    const i = stack.indexOf(view);
    if (i < 1) return;
    for (const v of stack.splice(i).reverse()) { v.el.remove(); v.closed?.(); }
    X.settle();
  };
  X.settle = () => {
    let full = 0;
    stack.forEach((v, i) => { if (v.full) full = i; });
    stack.forEach((v, i) => { v.el.toggleAttribute('inert', v !== top()); v.el.hidden = i < full; });
    X.drawBar?.(); X.drawKeys(); X.drawClock();
    const v = top();
    v.shown?.();
    X.say((typeof v.help === 'function' ? v.help() : v.help) || '');
    X.focus();
  };
  X.focus = () => {
    const el = top().el, to = el.querySelector('[data-focus]') || el.querySelector('input:not([type=file]), textarea, select, button') || el;
    to.focus({preventScroll: true}); to.scrollIntoView?.({block: 'nearest'});
  };
  // His way of showing a key: the capital in the word, in yellow. "caLendar" is L. Without one, the key goes in front.
  const hot = X.hot = (label, key) => {
    if (/^del/i.test(key) && label === 'DEL') return [h('b', null, label)];
    const i = key && key.length === 1 && /[A-Z]/i.test(key) ? label.indexOf(key.toUpperCase()) : -1;
    return i < 0 ? [key && h('b', {class: 'k'}, key), key && h('span', {class: 'k'}, '\u00a0'), label] : [label.slice(0, i), h('b', null, label[i]), label.slice(i + 1)];
  };
  const button = (b) => h('button', {type: 'button', title: b.help, 'aria-label': b.say || (b.key && b.label), class: b.class, onclick: (e) => {
    const was = top();
    b.act();
    if (top() === was && (document.activeElement === e.currentTarget || !document.activeElement || document.activeElement === document.body)) X.focus();
  }}, hot(b.label, b.key));
  X.button = button;
  let low = 0;
  X.drawKeys = () => {
    const v = top(), list = ((typeof v.buttons === 'function' ? v.buttons() : v.buttons) || []).filter(Boolean);
    const more = v.full && X.stack.length > 1 && !v.alone ? [{label: 'ALT menu', act: () => X.altMenu()}, v.title !== 'Help' && {label: 'Help', act: () => X.help()}].filter(Boolean) : [];
    $('keys').replaceChildren(...[...list, ...more].flatMap((b) => (b.lead ? [b.row && h('i', {class: 'break'}), h('span', {class: 'lead'}, b.lead)] : button(b))).filter(Boolean));
    $('keys').classList.toggle('left', !!v.left);
    // A small window over a view leaves the lines at the bottom as high as they were, so nothing behind it moves.
    const over = !v.full && stack.length > 1;
    if (!over) { $('keys').style.minHeight = ''; } else if (!$('keys').style.minHeight && low) $('keys').style.minHeight = `${low}px`;
    if (!over) low = $('keys').offsetHeight || 0;
  };

  // A window with a title set into its top edge.
  X.frame = (title, ...kids) => h('section', {class: 'window pop', role: 'dialog', 'aria-label': title}, h('h2', null, title), h('div', {class: 'box'}, ...kids));
  X.wide = (el) => { el.classList.add('wide'); return el; };

  // A list with the arrow. Options: {key, label, tail, help, act}.
  X.list = (options, {pick = (o) => o.act(), at = 0, move, turn = true, plain = false} = {}) => {
    const L = {at: Math.min(at, Math.max(0, options.length - 1)), options};
    const items = options.map((o, n) => h('button', {type: 'button', 'data-item': true, onclick: () => { L.to(n); pick(o, n); }, onmousemove: () => { if (L.at !== n && !plain) L.to(n); }},
      h('i', {'aria-hidden': 'true'}), plain && h('span', null, o.key || ''), h('em', null, plain ? o.label : hot(o.label, o.key)), h('small', null, o.tail || '')));
    L.el = h('ol', {class: 'list'}, items.map((b) => h('li', null, b)));
    L.to = (n, focus) => {
      if (!items.length) return;
      L.at = turn ? (n + items.length) % items.length : Math.max(0, Math.min(items.length - 1, n));
      items.forEach((b, i) => {
        const on = i === L.at;
        b.classList.toggle('on', on); b.tabIndex = on ? 0 : -1; b.toggleAttribute('data-focus', on); b.firstChild.textContent = on ? '►' : '\u00a0';
      });
      if (options[L.at].help != null && L.live) X.say(options[L.at].help);
      if (focus) X.focus();
      move?.(options[L.at], L.at);
    };
    L.to(L.at); L.live = true;
    L.help = () => options[L.at]?.help || '';
    L.keys = (k) => {
      if (!items.length) return false;
      if (k === 'ArrowDown' || k === ' ') L.to(L.at + 1, true);
      else if (k === 'ArrowUp') L.to(L.at - 1, true);
      else if (k === 'Home') L.to(0, true);
      else if (k === 'End') L.to(items.length - 1, true);
      else if (k === 'Enter') pick(options[L.at], L.at);
      else {
        const n = options.findIndex((o) => o.key && o.key.toLowerCase() === k.toLowerCase());
        if (n < 0) return false;
        L.to(n); pick(options[n], n);
      }
      return true;
    };
    return L;
  };

  const back = (label = 'Back', act = () => X.close()) => ({key: 'Esc', label, act});
  X.back = back;

  // Shows a list in a window at the right and gives back what was picked, or null.
  // A question goes on the top line of the screen, with the names of the files it is about under it.
  X.choose = ({title, text, names, options, at, cancel = 'Cancel'}) => new Promise((done) => {
    let got = null;
    const L = X.list(options, {at, pick: (o) => { got = o; X.close(view); }}), box = X.frame(title, L.el);
    const view = {title, el: text ? h('div', {class: `asking${names ? ' names' : ''}`}, h('p', {class: 'question'}, text), h('div', {style: 'position:relative;display:grid;min-height:0;flex:1'}, names && h('ul', null, names.slice(0, 18).map((n) => h('li', null, n)), names.length > 18 && h('li', null, `and ${names.length - 18} more`)), box)) : box,
      help: L.help, buttons: [back(cancel)], closed: () => done(got),
      keys: (k) => (k === 'Escape' ? (X.close(view), true) : L.keys(k))};
    X.open(view);
  });
  // A command window: picking something closes it and then does it.
  X.commands = async (title, options, at) => { const o = await X.choose({title, options, at}); if (o) await o.act(); };

  // A question to type an answer to, on the bottom lines of the screen.
  X.ask = ({title, label, value = '', max = 128, secret, help = 'Enter when it is right, Esc to leave it', ok = 'OK'}) => new Promise((done) => {
    let got = null;
    const input = h('input', {id: 'ask', type: 'text', value, maxlength: max, size: Math.min(max, 60), 'data-focus': true, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', class: secret ? 'secret' : null});
    const go = () => { got = input.value; X.close(view); };
    const view = {title, el: h('section', {class: 'dock', role: 'dialog', 'aria-label': title}, h('label', {for: 'ask'}, label), h('div', {class: 'type'}, '>', input)), help, closed: () => done(got),
      buttons: [{key: 'Enter', label: ok, act: go}, back('Cancel')],
      keys: (k) => (k === 'Enter' ? (go(), true) : k === 'Escape' ? (X.close(view), true) : false)};
    X.open(view); input.select();
  });

  X.tell = (title, text, more = []) => new Promise((done) => {
    const body = typeof text === 'string' ? h('div', {class: 'words'}, text) : text;
    body.setAttribute('tabindex', '0'); body.setAttribute('data-focus', '');
    const view = {title, el: X.wide(X.frame(title, body)), help: 'Strike any key to continue', closed: done, buttons: [...more, {key: 'Enter', label: 'OK', act: () => X.close(view)}],
      keys: (k) => ((k === 'Enter' || k === 'Escape' || (!more.length && (k.length === 1 && k !== ' '))) ? (X.close(view), true) : false)};
    X.open(view);
  });
  // The questions with a few set answers, like his Yes, Wipe and No. The marker starts on the safe one.
  X.letters = (title, text, options, def, names) => X.choose({title, text, names, options, at: options.findIndex((o) => o.value === def)}).then((o) => (o ? o.value : null));

  // ---- keys ----
  const typing = (el) => el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !/checkbox|radio|button|file/.test(el.type)));
  X.typing = typing;
  let altAlone = false;
  const onKey = (e) => {
    if (X.wake?.()) { e.preventDefault(); return; }
    if (e.isComposing) return;
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || ''), field = typing(e.target);
    if (e.key === 'Alt') { altAlone = !e.repeat || altAlone; if (!mac) e.preventDefault(); return; }
    altAlone = false;
    const letter = /^Key([A-Z])$/.exec(e.code || '')?.[1];
    let did = false;
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      if (top().alt?.(letter)) did = true;
      else if (letter && !(mac && field)) did = X.altKey(letter);
    } else if (e.ctrlKey && !e.altKey && !e.metaKey && letter && !field && X.macros?.[letter]) { X.play(X.macros[letter]); did = true; }
    if (!did && !e.altKey) {
      const own = (e.key === 'Enter' || e.key === ' ') && /^(BUTTON|A|SUMMARY)$/.test(e.target.tagName) && !e.target.hasAttribute('data-item');
      if (!own && !(e.metaKey || (e.ctrlKey && !top().ctrl))) did = top().keys?.(e.key, e);
      if (!did && !field && !e.ctrlKey && !e.metaKey && e.key === '`') { X.altMenu(); did = true; }
    }
    if (did) { e.preventDefault(); e.stopPropagation(); }
  };
  document.addEventListener('keydown', onKey);
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Alt' && altAlone) { altAlone = false; e.preventDefault(); X.altMenu(); }
  });

  // His right mouse button: it opens the commands, and closes whatever is open. A long press with a finger is left alone.
  $('desk').addEventListener('contextmenu', (e) => {
    if (typing(e.target) || e.target.closest('a') || String(getSelection()) || !window.matchMedia?.('(pointer: fine)').matches || e.pointerType === 'touch') return;
    e.preventDefault();
    const v = top(); if (v.right) v.right(); else v.keys?.('Escape', e);
  });

  // ---- macros: plays keys as if they were typed ----
  const NAMED = {enter: 'Enter', esc: 'Escape', tab: 'Tab', space: ' ', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', home: 'Home', end: 'End', pgup: 'PageUp', pgdn: 'PageDown', del: 'Delete', ins: 'Insert'};
  // His own sequences, from MACROS.DOC. The names in braces are extra, for keys DOS macros could not hold.
  const HIS = {'[': 'Escape', i: 'Insert', g: 'Delete', b: 'Backspace', t: 'Tab', '|': 'Enter', '\\': '\\', e: 'ArrowUp', s: 'ArrowLeft', d: 'ArrowRight', x: 'ArrowDown', w: 'Home', z: 'End', r: 'PageUp', c: 'PageDown', a: 'beep', '%': 'file'};
  X.readMacro = (s) => {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const m = /^\{(?:(alt\+)([a-z])|([a-z]+))\}/i.exec(s.slice(i));
      if (s[i] === '\\' && /\d/.test(s[i + 1])) { out.push({key: `F${+s[++i] || 10}`}); }
      else if (s[i] === '\\' && HIS[s[i + 1]]) {
        const k = HIS[s[++i]];
        if (k === 'file') for (const c of X.fileAtMarker?.() || '') out.push({key: c}); else out.push({key: k});
      }
      else if (m && (m[1] || NAMED[m[3].toLowerCase()])) { out.push(m[1] ? {key: m[2], alt: true} : {key: NAMED[m[3].toLowerCase()]}); i += m[0].length - 1; }
      else out.push({key: s[i]});
    }
    return out;
  };
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  let playing = false;
  X.play = async (s) => {
    if (playing) return;
    playing = true;
    try {
      for (const {key, alt} of X.readMacro(s)) {
        await pause(45);
        if (key === 'beep') { X.beep(); continue; }
        const to = document.activeElement || document.body;
        const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : '';
        const free = to.dispatchEvent(new KeyboardEvent('keydown', {key, code, altKey: !!alt, bubbles: true, cancelable: true}));
        if (!free) continue;
        if (typing(to) && key.length === 1) { to.setRangeText?.(key, to.selectionStart, to.selectionEnd, 'end'); to.dispatchEvent(new Event('input', {bubbles: true})); }
        else if (to.tagName === 'TEXTAREA' && key === 'Enter') { to.setRangeText('\n', to.selectionStart, to.selectionEnd, 'end'); to.dispatchEvent(new Event('input', {bubbles: true})); }
      }
    } finally { playing = false; }
  };
})();
