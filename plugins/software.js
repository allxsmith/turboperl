// Reads every page in docs/ and hands the front page, the shelf and the timeline their lists.
// So a new program is one new page and nothing else.
const fs = require('fs');
const path = require('path');
const {parseMarkdownFile, DEFAULT_PARSE_FRONT_MATTER} = require('@docusaurus/utils');

module.exports = function software({siteDir}) {
  const docs = path.join(siteDir, 'docs');
  return {
    name: 'software',
    getPathsToWatch: () => [`${docs}/**/*.{md,mdx,json}`],
    async loadContent() {
      const groups = [], items = [];
      for (const folder of fs.readdirSync(docs, {withFileTypes: true})) {
        if (!folder.isDirectory()) continue;
        const dir = path.join(docs, folder.name);
        const c = JSON.parse(fs.readFileSync(path.join(dir, '_category_.json'), 'utf8'));
        groups.push({id: folder.name, title: c.label, text: c.link.description, at: c.position});
        for (const file of fs.readdirSync(dir)) {
          if (!/\.mdx?$/.test(file)) continue;
          const filePath = path.join(dir, file);
          const {frontMatter: f} = await parseMarkdownFile({
            filePath, fileContent: fs.readFileSync(filePath, 'utf8'), parseFrontMatter: DEFAULT_PARSE_FRONT_MATTER,
          });
          for (const need of ['title', 'description', 'slug', 'year']) {
            if (!f[need]) throw new Error(`${folder.name}/${file} needs a "${need}" line at the top.`);
          }
          items.push({
            id: f.slug.replace(/^\//, ''), title: f.title, line: f.description, year: String(f.year), when: f.when || String(f.year),
            lang: f.lang || 'Not recorded', runs: Boolean(f.runs), group: folder.name, at: f.sidebar_position ?? parseInt(f.year, 10),
          });
        }
      }
      groups.sort((a, b) => a.at - b.at);
      items.sort((a, b) => a.at - b.at);
      return {groups, items};
    },
    contentLoaded: ({content, actions}) => actions.setGlobalData(content),
  };
};
