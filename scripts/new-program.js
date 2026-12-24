// npm run new
// Asks a few questions, then writes the page for a new program. Give it a file and it puts the program on the page too:
//   an .html file or a folder with an index.html runs as it is, a .zip runs in the DOS emulator.
const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');

const root = path.join(__dirname, '..');
const shelves = fs.readdirSync(path.join(root, 'docs'), {withFileTypes: true}).filter((d) => d.isDirectory())
  .map((d) => ({id: d.name, ...JSON.parse(fs.readFileSync(path.join(root, 'docs', d.name, '_category_.json'), 'utf8'))}))
  .sort((a, b) => a.position - b.position);

(async () => {
  const io = readline.createInterface({input: process.stdin, output: process.stdout});
  const lines = io[Symbol.asyncIterator]();
  const ask = async (q, otherwise = '') => {
    process.stdout.write(`${q}${otherwise ? ` [${otherwise}]` : ''}: `);
    const {value} = await lines.next();
    return (value || '').trim() || otherwise;
  };
  const title = await ask('What is it called?');
  if (!title) throw new Error('It needs a name.');
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) throw new Error('The name needs a letter or a number in it.');
  const taken = shelves.some((s) => fs.existsSync(path.join(root, 'docs', s.id, `${slug}.mdx`)));
  if (taken) throw new Error(`There is already a page called ${slug}.`);
  const line = await ask('What does it do, in one line?', title);
  const year = await ask('What year?', String(new Date().getFullYear()));
  if (!/^\d{4}$/.test(year)) throw new Error('The year should be four digits.');
  const lang = await ask('Written in?', 'Not recorded');
  shelves.forEach((s, i) => console.log(`  ${i + 1}. ${s.label}`));
  const shelf = shelves[Number(await ask('Which shelf?', String(shelves.length))) - 1];
  if (!shelf) throw new Error('Pick one of the numbers.');
  const file = (await ask('Path to the program, or Enter to skip')).replace(/^~(?=\/)/, process.env.HOME || '~').replace(/^["']|["']$/g, '');

  let run = '';
  if (file) {
    if (!fs.existsSync(file)) throw new Error(`I can't find ${file}.`);
    const programs = path.join(root, 'static', 'programs');
    if (/\.zip$/i.test(file)) {
      const command = await ask('Which DOS command starts it? For example GAME.EXE');
      const disk = path.basename(file);
      if (/[,'"\s]/.test(disk)) throw new Error('Rename the zip so it has no spaces, commas or quotes.');
      if (fs.existsSync(path.join(programs, 'dos', disk))) throw new Error(`There is already a disk called ${disk}.`);
      fs.copyFileSync(file, path.join(programs, 'dos', disk));
      run = `<Program dos=${JSON.stringify(disk)} run={${JSON.stringify(command)}} name={${JSON.stringify(title)}} />`;
    } else {
      const to = path.join(programs, slug);
      if (fs.existsSync(to)) throw new Error(`static/programs/${slug} is already there.`);
      if (fs.statSync(file).isDirectory()) {
        if (!fs.existsSync(path.join(file, 'index.html'))) throw new Error('That folder has no index.html.');
        fs.cpSync(file, to, {recursive: true});
      } else {
        if (!/\.html?$/i.test(file)) throw new Error('Give me an .html file, a folder with an index.html, or a .zip of a DOS program.');
        fs.mkdirSync(to);
        fs.copyFileSync(file, path.join(to, 'index.html'));
      }
      run = `<Program src="${slug}" name={${JSON.stringify(title)}} />`;
    }
  }
  const page = path.join('docs', shelf.id, `${slug}.mdx`);
  fs.writeFileSync(path.join(root, page), `---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(line)}
slug: /${slug}
year: "${year}"
sidebar_position: ${year}.99
lang: ${JSON.stringify(lang)}
${run ? 'runs: true\n' : ''}---

<Facts />

${run ? `${run}\n\n` : ''}Write the story here.
`);
  io.close();
  console.log(`\nDone. Your page is ${page}. Open it in any editor and write the story.`);
})().catch((e) => { console.error(`\n${e.message}`); process.exit(1); });
