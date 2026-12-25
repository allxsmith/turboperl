# Working on turboperl.com

This is the guide for anyone, person or AI helper, who changes this site. Read it before the first edit. `GEMINI.md` points here, so there is one guide to keep up to date.

The site honors the original Computer Enhancement Group and the software of turboperl. It should feel like his 1990 DOS shell, AUTOMAXX, and work like a good site of today. When the two pull apart, being easy to read and use wins.

## Start here

    npm install
    npm start        # see it on your own computer, it updates as you type
    npm run new      # add a program: answers a few questions, writes the page
    npm run build    # the test: it must finish without an error

It is a Docusaurus 3 site, so pages are Markdown and the moving parts are React. It needs Node 20 or newer. There is no server and no database.

| Where | What |
| --- | --- |
| `docs/<shelf>/<program>.mdx` | One page per program. A shelf is a folder with a `_category_.json`. |
| `src/pages/` | The front page, timeline, about, how to add a program, AUTOMAXX on the web |
| `src/components/` | `Menu` (the AUTOMAXX style menu), `Frame` (its windows), `Manual` (the 1990 manual), `Notice` (testimonials), `Program`, `Shot`, `Facts` |
| `src/theme/Root.js` | Opens the menu from the Menu button on every page |
| `src/css/custom.css` | Every color and every style of the site |
| `static/programs/<name>/` | Programs that run in a page, one folder each with an `index.html` |
| `static/programs/dos/` | Zips of DOS programs, and the emulator that runs them. `scripts/automaxx-disk.js` makes the hard disk that AUTOMAXX runs on |
| `plugins/manual.js` | Turns `static/automaxx/manual-3.41.txt` into the pages under `/manual` |
| `plugins/software.js` | Reads the pages in `docs/` and builds the menus, shelves and timeline from them |

## Adding a program

`npm run new` is the easy way. By hand, make `docs/<shelf>/<name>.mdx`:

    ---
    title: "My program"
    description: "One line that says what it does."
    slug: /my-program
    year: "2027"
    lang: "Perl"
    runs: true
    ---

    <Facts />

    The story goes here.

    <Program src="my-program" name="My program" />

- `title`, `description`, `slug` and `year` are needed. Leave out `runs` when nothing runs on the page.
- `when: "March 2027"` gives a finer date. `sidebar_position: 2027.03` sets the order.
- Never list the program anywhere else. The front page, menus, shelves and timeline find it.
- Keep `description` under about 80 characters. It is also the help line at the bottom of the menu.
- `<Program dos="GAME.ZIP" run="GAME.EXE" />` runs a DOS program. `<Shot src="/img/shots/x.png" caption="..." />` shows a picture.
- Show old code as it was written. When something had to change so that it runs today, say on the page what changed. Label a rebuilt version as rebuilt.
- End with what we have and what we are still looking for.

## The AUTOMAXX look

The menu is drawn after the screens of version 3.41. To see the real thing, run it on its page, `/software/automaxx`. Colors, borders and fonts live in one place, the top of `src/css/custom.css`. Use the variables and never type a color into a component. AUTOMAXX on the web has its own set at the top of `static/programs/automaxx/style.css`.

**Colors.** These come from the 16 colors a DOS screen had.

| Name | Value | For |
| --- | --- | --- |
| `--dos` | `#0000aa` blue | Window edges, title and date lines, the hero, the footer, links in light mode |
| `--dos-text` | `#ffffff` white | Text on blue, the picked option |
| `--dos-cyan` | `#00aaaa` cyan | The panel inside a window, the picked command, testimonial titles. Text on it is black |
| `--dos-yellow` | `#ffff55` yellow | The help line, the first letter of a command, the main button. Text on it is black |
| `--dos-red` | `#ff5555` light red | Window titles, on black |
| `--dos-dark-red` | `#aa0000` red | The clock |
| `--dos-green` | `#55ff55` light green | The date line |
| `--dos-light-cyan` | `#55ffff` light cyan | The title line at the top |
| black | `#000000` | Commands, the help lines, the ground of the desktop |

**The real screens.** AUTOMAXX on the web (`/demo`) follows version 3.41 as it looks in an emulator. These are its exact colors, for anything that should look like the original:

| Part | Color |
| --- | --- |
| The desk | black with white dots, the DOS `░` pattern |
| Top line and date line | `#0000aa` blue, with `#55ffff` and `#55ff55` words. The clock is black on `#aa0000` |
| A menu | black words on `#00aaaa` cyan, a wide `#0000aa` border, `[ Title ]` in `#ff5555` on black, set into the edges |
| The picked option | the same line in white, with a `►`. No bar behind it |
| Messages | `#ffff55` yellow on black |
| Command windows and the file manager | black with thin `#00aaaa` lines. The picked line is black on cyan, and hot letters are yellow |

**Windows**

- `Frame` in `src/components/Frame.js` draws one: a blue edge with a double line in it, a cyan panel, black text. Square corners, no rounding.
- The title sits in the top line as `[ Main menu ]`, light red on black. The bottom line says `[ Menu 1 of 9 ]`.
- The desktop is black with a fine weave of white dots, the way DOS drew grey. No gradients, glows, glass or emoji.
- Testimonials keep their own blue window, with `4px double #fff` and a solid shadow, never a blurred one.

**Fonts.** IBM Plex Mono for anything AUTOMAXX: menus, bars, labels, years. IBM Plex Sans for reading. Both come with the site. No script or cursive fonts.

**How the menu works**

- Up to eight options in a window, numbered 1 to 8. More than eight carry on in a second window.
- The picked option turns white and gets a `►`. Only one option is ever picked, whether by mouse, keys or touch.
- `»` marks an option that opens another menu. A year marks a program.
- The help line at the bottom says what the picked option does, in one short sentence.
- Keys: up and down move, Enter chooses, 1 to 8 choose by number, left and right turn the menus, Home and End go to the first and last, `/` goes up to the commands, a command's first letter opens it, Esc goes back.
- Everything works with a mouse, with keys alone and by touch.

**The window never changes size or place** while somebody uses it. A help line that wraps, or a menu with fewer options, once made it jump under the mouse. Now invisible copies of every window and every help line (`maxx-size` in `Menu.js`) hold the room for the biggest one. Add new lines and windows to those copies. Never let a border, bold text, a scrollbar or a button that comes and goes change the size of anything on hover.

**Testimonials** are plain and traditional: a square picture, big quotation marks, the words, then who printed them and when. They sit in a blue window with a cyan title bar. `<Notice about="..." icon="..." from="..." when="..." link="...">Their exact words.</Notice>` makes one. The pictures are drawn for this site and are nobody's logo.

**The rest of the page** is a normal Docusaurus site: white, or charcoal in dark mode, with its own top bar and footer. Keep those. The blue is for the hero, menus, windows, program bars and footer.

## Every screen, light and dark

Look at each change at 320, 390, 768, 1024, 1440 and 1920 pixels wide, in light and in dark.

- Nothing sticks out past the edge or scrolls sideways, except wide code and tables inside their own box.
- Text is 14px or bigger. Anything to press is at least 44px high.
- Text stands out from its background by 4.5 to 1 or better.
- The yellow ring that shows where the keyboard is stays visible.
- AUTOMAXX windows look the same in both modes. Everything else follows the mode through the variables.

## Words

- Warm, plain and short. He is the hero, so say what he made and why it was clever.
- On the site he is turboperl, or "he".
- Quotes are real, word for word, with who printed them and when. Never make one up, tidy one or add to one.
- Say "we do not know" when we do not. No guessed dates, numbers or stories.
- Kind about everybody.

## Privacy

The site and this repository can be read by anybody, and so can old commits. Check before you commit, because taking something out later does not take it out of the history.

- No personal names of him, family, friends or coworkers.
- No street addresses, email addresses, birthdays, account numbers, passwords or keys.
- No family matters, and nothing copied from private mail or documents.
- Old manuals, screens, source files and zips often have a name or an address inside. Look through all of it, blank those parts, and add only the cleaned copy.
- Look at pictures too, and at what is saved inside the picture file.
- Link to a page elsewhere only after reading it with these rules in mind. Otherwise name the source in words.
- Issues, pull requests and commit messages follow the same rules.

If you are an AI helper and you are not sure whether something is private, leave it out and ask.

## Testing a change

1. `npm run build` finishes. It stops at a broken link or a page with a missing line at the top.
2. `npm run serve` shows the built site. Open the pages you changed, and the menu from the Menu button.
3. Run the arrow through every option by mouse and by keys. The window should not move at all.
4. Start any program you touched and use it.
5. Read the change once more for the privacy rules.

## Going live

- A push to `main` goes live at turboperl.com by itself, in a minute or two. Cloudflare runs `npm run build` and then `npx wrangler deploy`.
- So work on a branch and open a pull request. Cloudflare gives each branch a trial address, to look at before merging. Anyone with that address can open it, so the privacy rules hold there too.
- `wrangler.jsonc` holds the settings. Leave the project name `turboperl` alone, because the domain is tied to it.
- Do not commit `build/`, `node_modules/` or `.docusaurus/`.
- If a change goes wrong, revert the commit and push. The old site comes back.

## Things we learned

- Docusaurus brings its own styles for `.hero`, buttons and headings, and some are stronger on small screens. When a style does not take, make the selector a little more exact, and leave `!important` for last.
- Programs run in a frame of their own, so their styles and the site's never mix.
- Old browser features go away. The TRI Webtoy used a database that browsers have dropped, so SQLite stands in for it now, and his own code hardly changed.
- Keep it light. No new package when a few lines will do. He would do it in one file.
