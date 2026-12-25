// Lays out the AUTOMAXX 3.41 manual as pages. The text is his own, from static/automaxx/manual-3.41.txt, and nothing in it is
// reworded here: this only works out what is a heading, a paragraph, a list, a table of keys or a drawing.
const fs = require('fs');
const path = require('path');

// Eight pages, like a full AUTOMAXX menu. Each part starts at the heading it has in the manual.
const pages = [
  ['start', 'Installing it, and what it does', [['INSTALLATION INSTRUCTIONS', 'Installation'], ['INTRODUCTION', 'Introduction'], ['AUTOMAXX DESCRIPTION', 'Software description'], ['FILES BELONGING TO AUTOMAXX', 'Files on disk'], ['HARDWARE AND SOFTWARE REQUIREMENTS', 'Hardware and software requirements'], ['WHAT AUTOMAXX DOES', 'What AUTOMAXX does']]],
  ['menus', 'The menus', [['HOW AUTOMAXX MENU SYSTEM WORKS', 'The menu system'], ['GETTING STARTED', 'Getting started'], ['MENU CHARACTERISTICS', 'Menu characteristics'], ['MENU SYSTEM COMMANDS', 'Menu system commands']]],
  ['alt-menu', 'The Alt menu and the tree', [['The ALT-Menu', 'The Alt menu'], ['USING THE GRAPHICAL TREE', 'Using the directory tree'], ['SHELL CHARACTERISTICS', 'Shell characteristics']]],
  ['setup', 'Setting it up and locking it down', [['CONFIGURING AUTOMAXX', 'Configuring AUTOMAXX'], ['SECURITY FEATURES', 'Security features'], ['ENCRYPTING MENU DEFINITION FILES', 'Encrypting menu definition files']]],
  ['shell', 'The DOS shell', [['INTRODUCTION TO THE DOS SHELL', 'The DOS shell'], ['MISCELLANEOUS UTILITIES', 'DOS utilities']]],
  ['macros', 'Macros, companions and the mouse', [['KEYBOARD MACROS', 'Keystroke macros'], ['COMPANION SOFTWARE (GOODIES)', 'Companion software'], ['EDITOR COMMANDS', 'Editor commands'], ['MOUSE SUPPORT', 'Mouse support']]],
  ['help', 'Errors, tips and support', [['ERROR MESSAGES', 'Error messages'], ['TIPS, QUESTIONS & ANSWERS', 'Tips, questions and answers'], ['TECHNICAL SUPPORT', 'Technical support']]],
  ['ordering', 'Ordering, license and more software', [['ORDERING INFORMATION', 'Ordering information'], ['AUTOMAXX LICENSE', 'License'], ['****  $OFTWARE for $ale  ****', '$oftware for $ale'], ['ORDER & REGISTRATION FORM', 'Order and registration form']]],
];

const setting = /^ *(?:[a-z]=\S+|!macro|%n)$/; // "k=n" on a line of its own

const depth = (l) => l.length - l.trimStart().length;
const row = /^( *)(\S(?:.{0,26}?\S)?)( {2,})(\S.*)$/;
const sign = /^ *(?:[%*+>?@;&$^!]\S.{0,40}|Step \d)$/; // "%title" or "Step 1", with the explanation set in under it
const bullet = /^( *)(\d{1,2}\.|\(\d\)|[o*])( +)(\S.*)$/;
const drawing = /[│║═─]|[=\-_]{12,}/;
const flow = (lines) => lines.map((l) => l.trim()).join(' ').replace(/ {2,}/g, ' ').replace('manage- ment', 'management');
const flush = (lines) => { const d = Math.min(...lines.map(depth)); return lines.map((l) => l.slice(d)).join('\n'); };

function cells(line, b) {
  if (b && line[b - 1] === ' ' && line[b] && line[b] !== ' ' && line.slice(0, b).trim() && depth(line) < b - 3) return {a: depth(line), b, term: line.slice(0, b).trim(), text: line.slice(b)};
  const m = row.exec(line);
  return m && {a: m[1].length, b: line.length - m[4].length, term: m[2], text: m[4].replace(/^\| /, '')};
}

function chunks(lines) {
  const all = [];
  let now = [];
  for (const l of [...lines, '']) {
    if (l.trim()) now.push(l);
    else if (now.length) { all.push(now); now = []; }
  }
  return all;
}

// Rows of "key    what it does", where longer text carries on under the second column.
function rows(chunk, was) {
  const first = cells(chunk[0], was?.b);
  if (!first || first.text.startsWith('--') || first.b - first.a < 4 || first.b > 45) return null;
  const b = was && Math.abs(was.b - first.b) < 3 ? was.b : first.b;
  const out = [];
  let split = 0;
  for (const l of chunk) {
    const c = cells(l, was && b);
    if (c && Math.abs(c.b - b) < 2 && c.a < b - 3) { out.push({term: c.term, lines: [' '.repeat(b) + c.text]}); split++; }
    else if (out.length && depth(l) >= b - 1) out[out.length - 1].lines.push(l);
    else return null;
  }
  return split > 1 || chunk.length > 1 || was || first.b - first.a - first.term.length > 4 ? {b, out} : null;
}

// A few short lines set in further than the text around them are an example: keep them as they stand.
function text(chunk) {
  const gaps = chunk.filter((l) => / {4,}/.test(l.trim())).length;
  if (gaps > 1 || chunk.every((l) => /^ *<\w>/.test(l))) return [{t: 'pre', x: flush(chunk)}];
  const base = Math.min(...chunk.slice(1).map(depth), depth(chunk[0]));
  const out = [];
  let kind;
  chunk.forEach((l, i) => {
    const k = i && depth(l) >= base + 4 && l.trim().length < 48 && depth(chunk[0]) < base + 4 && !(kind === 'p' && /,$/.test(chunk[i - 1])) && !(/,$/.test(chunk[0]) && i) ? 'pre' : 'p';
    if (k !== kind) out.push({t: k, lines: []});
    kind = k;
    out[out.length - 1].lines.push(l);
  });
  return out.map(({t, lines}) => ({t, x: t === 'p' ? flow(lines) : flush(lines)}));
}

// Set a drawing apart from the words above and below it.
function apart(chunk) {
  const a = chunk.findIndex((l) => /[╔║╚]/.test(l));
  if (a < 0 || chunk.some((l) => /^ *\+/.test(l))) return [chunk];
  let z = chunk.length;
  while (!/[╔║╚]/.test(chunk[z - 1])) z--;
  return [chunk.slice(0, a), chunk.slice(a, z), chunk.slice(z)].filter((x) => x.length);
}

function blocks(lines, inside, features) {
  const out = [];
  const last = () => out[out.length - 1];
  for (let c of chunks(lines).flatMap(apart)) {
    if (c.length === 1 && /^ *_+$/.test(c[0])) continue;
    if (/^ *_+$/.test(c[0]) && c.length > 1) c = c.slice(1).map((l) => l.replace('  Please', ' Please'));
    const least = Math.min(...c.map(depth));
    const p = last();
    // more text that belongs to the row or the list item above it
    if (p?.t === 'dl' && least >= p.b - 1) { p.rows[p.rows.length - 1].lines.push('', ...c); continue; }
    if (p?.t === 'list' && least > p.a + 1 && !/^ *\*{3}/.test(c[0]) && !(c.length === 1 && least > 24)) { p.items[p.items.length - 1].lines.push('', ...c); continue; }
    if (/FUNCTION +PRIMARY KEY/.test(c[0])) {
      const groups = [[]];
      for (const l of c.slice(1)) { if (/^ *[-=]+$/.test(l)) groups.push([]); else groups[groups.length - 1].push([l.slice(4, 31), l.slice(31, 53), l.slice(53)].map((x) => x.trim())); }
      out.push({t: 'keys', groups: groups.filter((g) => g.length)});
      continue;
    }
    if (c.some((l) => l.includes('<--'))) {
      const files = [];
      for (const l of c) {
        const [name, text] = l.split('<--');
        if (text) files.push({term: name.trim(), lines: [text.trim()]});
        else files[files.length - 1].lines[0] += ` ${l.trim()}`;
      }
      out.push({t: 'dl', b: 99, rows: files});
      continue;
    }
    if (c.some((l) => drawing.test(l))) { out.push({t: 'pre', x: flush(c)}); continue; }
    const m = bullet.exec(c[0]);
    if (m) {
      const a = m[1].length;
      const items = [];
      for (const l of c) {
        const n = bullet.exec(l);
        if (n && n[1].length === a) items.push({mark: n[2], lines: [' '.repeat(l.length - n[4].length) + n[4]]});
        else items[items.length - 1].lines.push(l);
      }
      if (p?.t === 'list' && p.a === a && /\d/.test(p.items[0].mark) === /\d/.test(m[2])) p.items.push(...items);
      else out.push({t: 'list', a, items});
      continue;
    }
    if (setting.test(c[0])) { out.push({t: 'term', x: c[0].trim()}, ...text(c.slice(1))); continue; }
    if (c.length > 2 && c.every((l) => l.trim().split(' ')[0] === c[0].trim().split(' ')[0])) { out.push({t: 'list', a: least, items: c.map((l) => ({mark: '*', lines: [l]}))}); continue; }
    if (/^ *(A>|MENU !|automaxx %)/.test(c[0]) && c.length === 1) { out.push({t: 'pre', x: flush(c)}); continue; }
    if (c.length > 1 && sign.test(c[0]) && c.slice(1).every((l) => depth(l) >= depth(c[0]) + 4)) {
      const b = depth(c[1]);
      if (p?.t === 'dl' && p.b === b) p.rows.push({term: c[0].trim(), lines: c.slice(1)}); else out.push({t: 'dl', b, rows: [{term: c[0].trim(), lines: c.slice(1)}]});
      continue;
    }
    // a heading with a list of features under it, one to a line
    if (features && c.length > 8 && c.slice(1).every((l) => depth(l) >= depth(c[0]) + 4)) {
      const base = depth(c[1]);
      const items = [];
      for (const l of c.slice(1)) { if (depth(l) > base) items[items.length - 1].lines.push(l); else items.push({mark: '*', lines: [l], plain: true}); }
      out.push({t: 'h', x: c[0].trim()}, {t: 'list', a: base, items});
      continue;
    }
    const r = rows(c, p?.t === 'dl' ? p : null);
    if (r) { if (p?.t === 'dl' && p.b === r.b) p.rows.push(...r.out); else out.push({t: 'dl', b: r.b, rows: r.out}); continue; }
    const short = c.every((l) => l.trim().length < 52);
    if ((!inside || /^ *\*{3}/.test(c[0])) && c.length === 1 && short && !/[.,:;]$/.test(c[0].trim()) && (least >= 14 || features || /^[^a-z]+$/.test(c[0])) && !/[>\\+]|Enhancement Group/.test(c[0])) { out.push({t: 'h', x: c[0].trim().replace(/^\*+ *| *\*+$/g, '')}); continue; }
    const wordy = c.some((l) => l.trim().split(/ +/).length > 5) || /[.:,]$/.test(c[c.length - 1]);
    if (c.length > 1 && short && !wordy) { out.push({t: 'pre', x: flush(c)}); continue; }
    out.push(...text(c));
  }
  const inner = (x) => { const {lines: l, plain, ...rest} = x; const b = plain ? text(l) : blocks(l, true); return {...rest, blocks: b}; };
  return out.map((x) => (x.t === 'dl' ? {t: 'dl', rows: x.rows.map(inner)} : x.t === 'list' ? {t: 'list', items: x.items.map(inner)} : x));
}

function read(text) {
  // Take out the line at the top of every sheet, and close the gap it leaves in the middle of a sentence.
  const lines = [];
  let sheet = 0;
  let turned = false;
  const from = new Map();
  for (const l of text.split('\n')) {
    const head = /^\f?\s*AUTOMAXX v3\.4 \(c\) .*?(?:PAGE +(\d+)|CONTENTS)\s*$/.exec(l);
    if (head) { sheet = Number(head[1] || 0); while (lines.length && !lines[lines.length - 1].trim()) lines.pop(); turned = true; continue; }
    const line = l.replace(/\f/g, '');
    if (turned && !line.trim()) continue;
    if (turned) { if (setting.test(line) || !/^ *[a-z\d]/.test(line) || /[.:?!]$/.test((lines[lines.length - 1] || '').trim())) lines.push(''); turned = false; }
    from.set(lines.length, sheet);
    lines.push(line);
  }
  const wanted = pages.flatMap(([, , parts]) => parts.map(([heading]) => heading));
  const at = [];
  let start = 0;
  for (const heading of wanted) {
    const i = lines.findIndex((l, n) => n >= start && l.trim() === heading);
    if (i < 0) throw new Error(`The manual has no heading "${heading}".`);
    at.push(i);
    start = i + 1;
  }
  let n = 0;
  return pages.map(([id, title, parts], number) => ({
    id, title, number: number + 1,
    parts: parts.map(([heading, name]) => {
      const a = at[n], b = at[n + 1] ?? lines.length;
      n++;
      let z = b - 1;
      while (!lines[z].trim()) z--;
      const body = lines.slice(a + 1, b);
      return {
        id: name.replace(/\$/g, 's').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), title: name, from: from.get(a), to: from.get(z),
        blocks: /ORDER &/.test(heading) ? [{t: 'pre', x: flush(body.filter((l, i) => i || l.trim())).replace(/^\s*\n|\s+$/g, '').replace(/\n{3,}/g, '\n\n')}] : blocks(body, false, /DESCRIPTION|ale {2}/.test(heading)),
      };
    }),
  }));
}

module.exports = function manual({siteDir}) {
  const file = path.join(siteDir, 'static', 'automaxx', 'manual-3.41.txt');
  return {
    name: 'manual',
    getPathsToWatch: () => [file],
    loadContent: async () => read(fs.readFileSync(file, 'utf8')),
    async contentLoaded({content, actions}) {
      const list = await actions.createData('contents.json', content.map(({parts, ...page}) => ({...page, parts: parts.map(({blocks: _, ...x}) => x)})));
      actions.addRoute({path: '/manual', component: '@site/src/components/Manual.js', exact: true, modules: {contents: list}});
      for (const page of content) {
        const data = await actions.createData(`${page.id}.json`, page);
        actions.addRoute({path: `/manual/${page.id}`, component: '@site/src/components/Manual.js', exact: true, modules: {contents: list, page: data}});
      }
    },
  };
};
module.exports.read = read;
