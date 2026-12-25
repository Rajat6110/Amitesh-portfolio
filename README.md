# Amitesh Soni, portfolio

One 3D mountain, seen twice. **Professional** is the mountain before dawn: points of data become a wireframe, then
rock at sunrise, and a glowing trail climbs to the summit. **Personal** is the same mountain in daylight.

<p>
  <img src="public/share/professional.jpg" width="49%" alt="The professional side: a mountain before dawn">
  <img src="public/share/personal.jpg" width="49%" alt="The personal side: the same mountain in daylight">
</p>

## Start

You need [Node.js](https://nodejs.org) 22.18 to 26.

```bash
npm install
```

```bash
npm run dev
```

Then open <http://localhost:3000>. The page updates while you type.

## Change the content

Every word on the site lives in `content/`. You never have to touch a component to change what the site says.

| To change | Open | Good to know |
|---|---|---|
| Name, headline, story, photo, email, phone, links | `profile.ts` | The headline is a list of lines, so you decide where it breaks |
| Resume | `public/Amitesh-Soni-Resume.pdf` | Put the new file in its place, with the same name |
| The six roles | `roles.ts` | `featured` holds the three projects a role shows first, `categories` and `skills` the order of the rest |
| Projects and case studies | `projects.ts` | See [Add a project](#add-a-project) |
| My learnings | `learnings.ts` | Notebooks and lines were counted from the repositories. The totals add themselves up |
| Jobs and degree | `experience.ts` | From the first camp to the latest. The last one is open when the page loads |
| Skills | `skills.ts` | A project names its skills, and the map grows from that. `also` is for skills without a project |
| Certificates | `certifications.ts` | Paste a link into `proof` and "Verify" appears on the card |
| Books | `books.ts` | See [Books, articles, treks and hobbies](#books-articles-treks-and-hobbies) |
| Articles | `articles.ts` | `status` is Idea, Drafting or Published. Add `href` once it is out |
| Treks | `treks.ts` | `at` is the place of the pin on the map, in percent across and down |
| Hobbies and side projects | `hobbies.ts` | A side project can bring a thing for the desk: `object: 'map'` or `'book'`. Without one it gets a hill of its own |

Your editor underlines anything that is missing or misspelt. `npm test` finds the rest, such as a role that features
a project that does not exist.

### Add a project

1. Copy a block in `content/projects.ts` and change it. `slug` becomes the address, `/projects/<slug>`.
2. In `diagram`, each box has a place: 0 to 100 across, and row 0, 1 or 2. `path` lists the boxes the orange line
   passes, `side` the dashed connections.
3. In `skills`, use the ids from `content/skills.ts`. The skill map and its counts follow by themselves.
4. Leave out a link you do not have. Its button disappears.
5. Run `npm run share`, so the project gets a picture for shared links. It uses a browser, which
   `npx playwright install chromium` fetches once.

### Add a picture

A photo for the About section or a trek:

```bash
npm run photo -- ~/Pictures/me.jpg
```

A screenshot for a project:

```bash
npm run screenshot -- ~/Desktop/wafer.png
```

Both make small, sharp files in the right place and print the line to paste into `content/`. They also drop the hidden
notes a phone saves, such as where a photo was taken.

The first screenshot of a project stands at the top of its case study, and appears in the project list when a mouse is on
the row. A project without one gets a hill in both places. Its shape comes from the name, so every hill is different.

### Books, articles, treks and hobbies

The entries you see while working are samples from the design, marked `sample: true`. **They are never published.**
Replace one and delete that word, and it goes live. A section without real entries is left out, together with its
place in the menu.

```ts
{ shelf: 'read', title: 'Into Thin Air', author: 'Jon Krakauer', spine: { color: 'white', width: 46, height: 204 }, idea: 'The one thing you kept from it.' },
```

Spines come in ink, red, cream, wine, white, plum, yellow, slate, orange and pale. Books on the `next` shelf look best in
pale, and get their colour once you have read them.

### Still to add

Nothing is broken without these. A missing link, photo or section is simply not shown.

| What | Where |
|---|---|
| A photo for the About section. Until then the map with the gradient descent stands there. It moves below the story when there is a photo | `profile.ts`, `photo` |
| Links to the four certificates | `certifications.ts`, `proof` |
| Your own books, articles, treks and hobbies | `books.ts`, `articles.ts`, `treks.ts`, `hobbies.ts` |
| A link or a screenshot for Wafer Fault Detection and for the Spotify Listening Dashboard | `projects.ts` |
| The final address of the site | `NEXT_PUBLIC_SITE_URL`, see [Settings](#settings) |

## Settings

Copy `.env.example` to `.env.local`, or enter the same names where the site is hosted.

| Name | What it does |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | The final address, for example `https://amitesh.dev`. Shared links, their pictures and search engines need it |
| `NEXT_PUBLIC_INTRO` | What the home screen opens with, every time it is loaded: `live` (the default), `video` (plays `public/intro.mp4`) or `off` |
| `NEXT_PUBLIC_SHOW_SAMPLES` | `true` shows the samples in a build as well |

To look at one thing on its own, add it to the address: `/?intro=off` leaves out the intro, `/?role=fde` opens with a
role chosen, and `/?scene=still` keeps the still pictures.

## Publish

```bash
npm run build
```

This writes the whole site to `out/` as plain files, so any web host can serve it. Use this command and not `next build` alone:
its last step, `scripts/ahead.mjs`, lets the home page load the intro at once. `npm run preview` shows that folder at
<http://localhost:4173>.

- **Render:** new static site from this repository, build command `npm ci && npm run build`, publish directory `out`. It
  needs no settings until you add a domain of your own.
- **Vercel:** import the repository. It needs no settings until you add a domain of your own.
- **Cloudflare:** import the repository as a Worker, build command `npm run build`, deploy command `npx wrangler deploy`.
  `wrangler.jsonc` tells it to serve `out/`. Its `name` has to match the name of the Worker. Set `NEXT_PUBLIC_SITE_URL` as a build variable.
- **Anywhere else:** upload `out/` and use `404.html` for addresses that do not exist.

## Check your work

| Command | What it checks |
|---|---|
| `npm run typecheck` | That the code and the content fit together |
| `npm test` | Content, the shape of the mountain, scenes and timing. Takes a few seconds |
| `npm run test:browser` | The built site in a real browser: widths from 320 to 3840 pixels, keyboard, contrast, less motion, the switch and the intro. Needs the same browser |

## How it is put together

```
app/          the pages, their titles, the sitemap and the styles (globals.css)
components/   professional/ and personal/ hold the sections, site/ the header and menu,
              ui/ the shared pieces, stage/ the live mountain, the intro and the switch
content/      everything the site says
lib/          small helpers: sorting for a role, samples, addresses
motion/       the shared easing curves and the scroll scenes
three/        the mountain and the core sample, as data and shaders
public/       the resume and all pictures
scripts/      make the pictures, the mountain and the icons
tests/        unit/ and browser/
```

- Text and buttons load first. The live mountain follows and takes over from a still picture without a jump. Without a
  graphics card, or if anything goes wrong, the still picture stays.
- Pinned scenes use `position: sticky`. The page never moves on its own, and scrolling always belongs to the visitor.
- Without a working graphics card, or when the 3D scene is late or gives up, the intro is drawn on a plain canvas instead
  (`components/stage/sketch.ts`), so it always plays.
- With "reduce motion" switched on, every scene shows its last picture, the intro is skipped and the switch is a short fade.
- The mountain is made by the scripts in `scripts/terrain`, painted by `scripts/stills` and packed by
  `scripts/encode.mjs`. You only need them for a different mountain.
