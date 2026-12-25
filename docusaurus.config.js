// @ts-check
import {themes} from 'prism-react-renderer';

// The address of the repository on GitHub. Once it is filled in, every page gets an Edit link.
const repo = 'https://github.com/allxsmith/turboperl';

// PREVIEW=1 builds a copy that runs from any folder (hash links, relative files).
const preview = !!process.env.PREVIEW;

/** @type {import('@docusaurus/types').Config} */
export default {
  title: 'Computer Enhancement Group',
  tagline: 'The software of turboperl',
  favicon: 'img/favicon.svg',
  url: 'https://turboperl.com',
  baseUrl: '/',
  trailingSlash: false,
  future: preview ? {experimental_router: 'hash'} : {},
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  i18n: {defaultLocale: 'en', locales: ['en']},
  headTags: preview ? [{tagName: 'script', attributes: {}, innerHTML: "if(!location.hash)history.replaceState(null,'','#/')"}, {tagName: 'meta', attributes: {name: 'claude:search', content: 'Preview of a website about one programmer\'s software, from a 1990 DOS shell to a Connect Four engine, with several of the programs running in the page. The front page looks like a blue DOS file manager; pick a program to read its page, or open the timeline. Also a software museum, tribute site or portfolio.'}}] : [],
  plugins: ['./plugins/software.js', './plugins/manual.js', ...(preview ? ['./plugins/one-file.js'] : [])],
  presets: [
    ['classic', /** @type {import('@docusaurus/preset-classic').Options} */ ({
      docs: {routeBasePath: 'software', sidebarPath: './sidebars.js', editUrl: repo ? `${repo}/edit/main/` : undefined},
      blog: false,
      theme: {customCss: './src/css/custom.css'},
      sitemap: preview ? false : {},
    })],
  ],
  themeConfig: /** @type {import('@docusaurus/preset-classic').ThemeConfig} */ ({
    colorMode: {respectPrefersColorScheme: true},
    navbar: {
      title: 'Computer Enhancement Group',
      logo: {alt: '', src: 'img/cube.svg'},
      items: [
        {to: '/software', label: 'Software', position: 'left'},
        {to: '/timeline', label: 'Timeline', position: 'left'},
        {to: '/about', label: 'About', position: 'left'},
        {to: '/add', label: 'Add a program', position: 'right'},
        // Opens the AUTOMAXX style menu on any page (src/theme/Root.js).
        {type: 'html', position: 'right', value: '<button type="button" class="maxx-open">Menu</button>'},
      ],
    },
    footer: {
      copyright: 'Made by his family, with a lot of pride. The software is his.',
    },
    prism: {
      // vsLight with its bright red a shade darker, so it reads on the grey behind it.
      theme: {...themes.vsLight, styles: themes.vsLight.styles.map((x) => (x.style.color === 'rgb(255, 0, 0)' ? {...x, style: {color: '#c00000'}} : x))},
      darkTheme: themes.vsDark,
      additionalLanguages: ['perl'],
    },
  }),
};
