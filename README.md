# Design Friend

An interior style quiz laid out like a magazine.

1. **Swipe** through 20 rooms: keep, pass or not sure.
2. **Circle** what you loved and what put you off in seven of them.
3. **Check** your clippings and take out anything that isn't you.
4. **Read** five short paragraphs on your taste, under a blend of two style
   names you can search for, with three moves and a shopping list.

They can then download the read as a PDF and look back through every room they saw.

No accounts and no tracking. Swipes and marks stay in the person's browser.

## Who pays for the AI

Not the owner, in either version:

- **The public site** (`npm run build`) has no AI connection. Reads come from the
  app's own standard notes, built on what the person circled.
- **The version on claude.ai** (`npm run build:preview`) asks Claude through the
  visitor's own Claude account, with their permission. Someone who isn't signed in
  gets the standard notes.

`server/` can add AI-written reads to the public site. It is off, because the owner
would pay for every visitor.

## Run it

```bash
npm install
npm run dev            # http://localhost:5173/design-friend/
npm run test:run       # all tests
npm run check:deck     # are the photos ready to show?
npm run build          # production build in dist/
npm run build:preview  # dist-preview/design-friend.html, with its rooms/ folder
```

Pushing to `main` tests, checks the photos, builds and deploys to GitHub Pages.
A failed test or an unready photo stops the release.

## Where things are

| Path | What it does |
|---|---|
| `src/screens/` | Cover, Plate (swiping), Invite, Mark (circling), Clippings, Feature and WrittenRead (results) |
| `src/lib/tasteProfile.js` | Scores swipes and marks, and picks the next room |
| `src/lib/items.js` | The objects in a room, their names, and the lines drawn around them |
| `src/lib/matchDrawing.js` | Works out which object a circle or tap means, and when to ask |
| `src/lib/marks.js` | What the circled items say about taste, and which rooms to revisit |
| `src/lib/evidence.js` | The facts the read is based on, and the blended style name |
| `src/lib/editor.js` | **The AI's brief, its tone rules and the checks on its answer** |
| `src/lib/standardRead.js` | The five paragraphs when there is no AI |
| `src/lib/readPdf.js` | Lays out the PDF. Its fonts are in `src/assets/pdf/` |
| `src/components/RoomsSeen.jsx`, `Carousel.jsx` | Looking back through the rooms |
| `server/` | Optional and off: a server that asks Claude |
| `src/lib/composeRead.js` | Joins the pre-written guidance: moves, search terms, studios |
| `src/lib/session.js` | Quiz state, saving on the device, share links |
| `src/data/deck.json` | The 26 rooms: photo, photographer (kept for your records, not shown), scores and every named object |
| `src/data/outlines.json` | Which object fills each small square of each photo. Made by `tools/outlines/` |
| `tools/outlines/` | Traces and names the objects in a photo, and blurs any art |
| `public/rooms/` | The room photos |
| `public/demo/` | The shareable demo video and its page, at `/design-friend/demo/` |
| `src/test/plannedDeck.json` | The original 30 planned rooms, kept only for tests |
| `src/data/guidance.js` | All the advice text |
| `src/index.css` | The Cobalt design; colors are at the top |

## Before release

`npm run check:deck` lists what is left. As of December 27, 2026:

- Someone should check the scores and fill in `approvedBy`. This doesn't hold back a release.

Art inside picture frames is blurred, because the Unsplash license covers the photo
and not the art in it.

Also retouched, so do the same if you ever replace these files: a name sign on the
wall in c34, a book title in c57 and a name on a ukulele in c59.

## Add a photo

Then trace it, or people's circles can't be named: see `tools/outlines/README.md`.

1. Put the file in `public/rooms/`, for example `public/rooms/c64.jpg`.
   Portrait, exactly 5:7 (about 900 x 1260 px or larger), under 400 KB. Pick photos with at
   least three clear, separate objects.
2. Add an entry in `src/data/deck.json`, with an id that has never been used:
   - `photo`: `"rooms/c64.jpg"`
   - `alt`: what is visible, in plain words, without naming a style
   - `style`: a style name people can search for
   - `items`: leave empty, `[]`. The next step fills it in
   - `photographer` and `sourcePage`
   - `rights`: `"cleared"`, only once you have permission or a suitable license
   - `scores`: re-score from the real photo, -1 to 1 on each quality
   - `approvedBy`: who checked the scores
3. Run `npm run check:deck`.

| Score | -1 | +1 |
|---|---|---|
| `density` | spare | full |
| `color` | muted | saturated |
| `depth` | light | dark |
| `era` | contemporary | historic |
| `formality` | relaxed | formal |
| `pattern` | plain | patterned |
| `finish` | rustic | polished |

The current scores were set by eye from the photos.
