// The screen: a stack of windows on the desk, the bar on top, the keys and the message line below.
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
    X.drawBar?.(); X.drawKeys();
    const v = top();
    v.shown?.();
    X.say((typeof v.help === 'function' ? v.help() : v.help) || '');
    X.focus();
  };
  X.focus = () => {
    const el = top().el, to = el.querySelector('[data-focus]') || el.querySelector('input:not([type=file]), textarea, select, button') || el;
    to.focus({preventScroll: true}); to.scrollIntoView?.({block: 'nearest'});
  };
  const button = (b) => h('button', {type: 'button', title: b.help, 'aria-label': b.say, class: b.class, onclick: (e) => {
    const was = top();
    b.act();
    if (top() === was && (document.activeElement === e.currentTarget || !document.activeElement || document.activeElement === document.body)) X.focus();
  }}, b.key && h('b', null, b.key), b.key && ' ', b.label);
  X.button = button;
  X.drawKeys = () => { const v = top(); $('keys').replaceChildren(...((typeof v.buttons === 'function' ? v.buttons() : v.buttons) || []).filter(Boolean).map(button)); };

  // A window with a title set into its top edge.
  X.frame = (title, ...kids) => h('section', {class: 'window', role: 'dialog', 'aria-label': title}, h('h2', null, title), ...kids);

  // A list with the arrow. Options: {key, label, tail, help, act}.
  X.list = (options, {pick = (o) => o.act(), at = 0, move, turn = true} = {}) => {
    const L = {at: Math.min(at, Math.max(0, options.length - 1)), options};
    const items = options.map((o, n) => h('button', {type: 'button', 'data-item': true, onclick: () => { L.to(n); pick(o, n); }, onmousemove: () => { if (L.at !== n) L.to(n); }},
      h('i', {'aria-hidden': 'true'}), h('span', null, o.key || ''), h('em', null, o.label), h('small', null, o.tail || '')));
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

  // Shows a list in a window and gives back what was picked, or null.
  X.choose = ({title, text, options, at, cancel = 'Cancel'}) => new Promise((done) => {
    let got = null;
    const L = X.list(options, {at, pick: (o) => { got = o; X.close(view); }});
    const view = {title, el: X.frame(title, text && h('p', null, text), L.el), help: L.help, buttons: [back(cancel)], closed: () => done(got),
      keys: (k) => (k === 'Escape' ? (X.close(view), true) : L.keys(k))};
    X.open(view);
  });
  // A command window: picking something closes it and then does it.
  X.commands = async (title, options, at) => { const o = await X.choose({title, options, at}); if (o) await o.act(); };

  X.ask = ({title, label, value = '', max = 128, secret, help = 'Press Enter when it is right, or Esc to leave it.', ok = 'OK'}) => new Promise((done) => {
    let got = null;
    const input = h('input', {id: 'ask', type: 'text', value, maxlength: max, 'data-focus': true, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', class: secret ? 'secret' : null});
    const go = () => { got = input.value; X.close(view); };
    const view = {title, el: X.frame(title, h('label', {for: 'ask'}, label), input), help, closed: () => done(got),
      buttons: [{key: 'Enter', label: ok, act: go}, back('Cancel')],
      keys: (k) => (k === 'Enter' ? (go(), true) : k === 'Escape' ? (X.close(view), true) : false)};
    X.open(view); input.select();
  });

  X.tell = (title, text, more = []) => new Promise((done) => {
    const body = typeof text === 'string' ? h('div', {class: 'words'}, text) : text;
    body.setAttribute('tabindex', '0'); body.setAttribute('data-focus', '');
    const view = {title, el: X.frame(title, body), help: 'Press Enter or Esc to go on.', closed: done, buttons: [...more, {key: 'Enter', label: 'OK', act: () => X.close(view)}],
      keys: (k) => ((k === 'Enter' || k === 'Escape') ? (X.close(view), true) : false)};
    X.open(view);
  });
  // The one-letter questions the manual shows, like "Erase files (ynw)? [n]". Enter gives the answer in brackets.
  X.letters = (title, text, options, def) => X.choose({title, text, options, at: options.findIndex((o) => o.value === def)}).then((o) => (o ? o.value : null));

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

  // ---- macros: plays keys as if they were typed ----
  const NAMED = {enter: 'Enter', esc: 'Escape', tab: 'Tab', space: ' ', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', home: 'Home', end: 'End', pgup: 'PageUp', pgdn: 'PageDown', del: 'Delete', ins: 'Insert'};
  X.readMacro = (s) => {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const m = /^\{(?:(alt\+)([a-z])|([a-z]+))\}/i.exec(s.slice(i));
      if (s[i] === '\\' && /\d/.test(s[i + 1])) { out.push({key: `F${+s[++i] || 10}`}); }
      else if (s[i] === '\\' && s[i + 1] === '\\') { out.push({key: '\\'}); i++; }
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
