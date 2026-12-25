# turboperl.com

A site in honor of the original Computer Enhancement Group and the software of turboperl.

Changing something? `AGENTS.md` is the guide: the look, how to add a program, how to test, and what stays private. `GEMINI.md` leads Gemini to it.

    npm install
    npm start        # look at it locally
    npm run new      # add a program: answers a few questions, writes the page
    npm run build    # makes build/, ready to host at turboperl.com

- One page per program in `docs/`. The front page, shelves and timeline build themselves from those pages.
- Programs that run in a page live in `static/programs/`, one folder each. DOS programs are zips in `static/programs/dos/`.
- `src/pages/add.md` is the how-to for adding a program.
- `npm run build:preview` makes a copy that opens from any folder.

The DOS emulator in `static/programs/dos/engine` is js-dos (DOSBox), under the GPL. Its licence is beside it.

## Hosting

`wrangler.jsonc` is set up for Cloudflare Workers static assets, project name `turboperl`. Build command `npm run build`, deploy command `npx wrangler deploy`. A push to `main` goes live by itself.
