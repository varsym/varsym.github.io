# Kids' Games

A small collection of friendly learning games for kids, built as a plain
static website: HTML, CSS and JavaScript, no build step. Put these files in
a git repo, host the folder anywhere that serves static files (GitHub Pages,
Netlify, Cloudflare Pages, your own web server…), and kids can play from
anywhere, on any screen size.

The home page shows each game as a big tappable picture card (with words
underneath), so kids who can't read yet can still pick a game by its icon.
Every game is geared towards **English and maths skills** — the foundations
for maths olympiads later on: arithmetic fluency, spotting patterns,
reasoning about what things have in common, vocabulary, spelling and
sentence sense. Each card carries an **age badge** and a **subject badge**,
and the home page can filter games by age group (5–6, 7–8, 9–10).

## Games

| Game | Subject | Ages | What it trains |
| --- | --- | --- | --- |
| 🧮 Mental Arithmetic | Maths | 6–10 | + − × ÷ fluency, speed, accuracy |
| 🔤 Word Builder | English | 6–8 | Spelling from pictures, letter sounds |
| 💬 Sentence Builder | English | 7–10 | Word order, grammar, listening |
| 🧩 Pattern Quest | Maths | 7–10 | Sequences and rules — olympiad thinking |
| 🔍 Odd One Out | Thinking | 6–9 | Categories, reasoning, explaining why |

**Mental Arithmetic** lets you choose a number range (presets like 1–10 or
custom), one or more operations (+, −, ×, ÷), the number of questions, and a
per-question countdown timer (or no timer). Questions appear one at a time
with a big answer box and an on-screen number pad (keyboard + Enter works
too). A correct answer celebrates and moves on; a wrong answer gives a
bigger/smaller nudge, then a worked hint, and shows the answer after three
tries. Division always has a whole-number answer, and subtraction stays at
zero or above unless you allow below-zero answers. Live stats track stars,
streak, progress and time, and the results screen shows a star rating,
first-try score, accuracy, best streak, average time, a review of every
question, and a "practice tricky ones" replay.

## Run it locally

Any static file server works. From this folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk mostly works too, but a local server
behaves exactly like the real hosting (folder links, saved settings).

## Deploy

Copy the whole folder to your host as-is — there is nothing to build.
For GitHub Pages: push to a repo, then Settings → Pages → deploy from the
branch/folder containing `index.html`.

## Project layout

```
index.html                              Home page: pick a game
assets/
  css/site.css                          Shared look: background, header, cards, buttons
  css/game.css                          Shared in-game styles (tiles, choices, results)
  js/games.js                           The list of games (icon, ages, subject, link)
  js/home.js                            Age filter + game cards on the home page
  js/game-shell.js                      Shared game engine: screens, stats, results
  img/favicon.svg
games/
  mental-arithmetic/                    index.html + own CSS/JS (has a countdown timer)
  word-builder/                         index.html + word-builder.js
  sentence-builder/                     index.html + sentence-builder.js
  pattern-quest/                        index.html + pattern-quest.js
  odd-one-out/                          index.html + odd-one-out.js
```

## Adding a new game

1. Copy an existing game folder (e.g. `games/pattern-quest/`) to
   `games/your-game/`. The shared shell in `assets/js/game-shell.js` already
   handles screens, progress, stars/streak/time, feedback, confetti, sound,
   results and "practice tricky ones" — your game's JS only supplies
   settings, question generation, and how each question is rendered and
   answered (`api.correct()` / `api.wrong(hint)` / `api.reveal(why)`).
   See the comment at the top of `game-shell.js`.
2. Add one entry to `assets/js/games.js` with a big friendly `icon` (emoji
   work great), a title, a one-line blurb, `subject`, `minAge`/`maxAge`,
   and `ready: true`.
3. That's it — the home page picks it up, badges it, and files it under the
   right age groups automatically.

## Tech notes

- **No build step, no framework.** Plain HTML/CSS/JS so it stays easy to
  read, tweak and host anywhere. Pages follow HTML5 Boilerplate conventions
  (doctype, charset/viewport meta, semantic landmarks, skip link, favicon).
- **Bootstrap 5** (CDN) provides the responsive grid and utilities; the
  visual design is custom CSS in `assets/css/site.css`. If the CDN is ever
  unreachable the pages still work, just with plainer layout.
- **Fonts:** Baloo 2 + Nunito from Google Fonts, with rounded system-font
  fallbacks.
- **Responsive:** fluid type with `clamp()`, Bootstrap breakpoints, big
  touch targets (48px+), and an on-screen number pad on touch devices so
  the software keyboard doesn't cover the game.
- **Accessible:** labelled controls, `aria-live` feedback, visible focus
  rings, progress bar semantics, and `prefers-reduced-motion` support
  (animations and confetti turn off).
- **Settings** for Mental Arithmetic are remembered in `localStorage`.
- Sound effects are generated with the Web Audio API — no audio files.

## Customising

- Colours live in the `:root` variables at the top of `assets/css/site.css`.
- Game list, icons and "coming soon" cards: `assets/js/games.js`.
- Word lists, sentences, pattern rules and puzzles live at the top of each
  game's JS file — add your own entries in the same shape.
- Age groups shown in the filter: `assets/js/games.js` (`KIDS_AGE_GROUPS`).
