---
title: Add a program
description: How to put a new program on this site.
---

# Add a program

A new program is one new page. The front page, the shelves and the timeline pick it up by themselves.

## The quick way

In the site's folder, run this and answer the questions:

```
npm run new
```

It asks for the name, one line about it, the year and the shelf. Then it asks for the program itself. You can give it:

- **A web page:** any `.html` file, or a folder with an `index.html`. It runs as it is.
- **A DOS program:** a `.zip` file and the command that starts it. It runs in a DOS emulator.
- **Nothing:** press Enter, and the page is just the story.

## By hand

Make a file such as `docs/games/my-game.mdx` with this in it:

```
---
title: "My game"
description: "One line that says what it does."
slug: /my-game
year: "2027"
lang: "JavaScript"
---

<Facts />

Write the story here.
```

These go in the text wherever you want them:

- **A program:** `<Program src="my-game" name="My game" />` runs `static/programs/my-game/index.html`. Add `runs: true` at the top so the front page marks it.
- **A picture:** `<Shot src="/img/shots/my-game.png" caption="What it shows" />` shows a file from `static/img/shots`.
- **Code:** put it between two lines of three backticks.

## See it, then keep it

`npm start` shows the site on your own computer and updates as you type. When it looks right, commit the change.
