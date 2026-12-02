# Letterloom

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rayarvan77/letterloom-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rayarvan77/letterloom-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for the [make.fun](https://make.fun) bounty
**"Build a Word Game People Want to Play"** — a complete, original word game
that runs in a desktop browser from static files, with no network requests.

## The game

Letterloom is a word game with a fresh twist: you do not just find words —
you weave them into a tapestry, one chained word at a time.

- **Thread the loom** — drag across touching letters (sideways, up, down or
  diagonal) to spell a word of 3 letters or more, then release — or type
  the letters on the keyboard and press Enter.
- **Follow the chain** — every word after the first must start with the last
  letter of the word before it. Break the chain and the loom rejects your
  word. This turns each round into a puzzle: the word you weave now decides
  what you can weave next.
- **Cover the warp** — each round has three warp letters. Weave a word
  containing one and you score +20; cover all three and the loom is
  complete (+100) and the round ends.
- **Beat the clock** — each round lasts 90 seconds. Three rounds, one
  tapestry, highest total wins. Every woven word becomes a coloured row in
  the tapestry panel, so you can see your game grow as you play.

## How to play

Serve the game locally (no build step, no dependencies):

```sh
node serve.ts
# open http://localhost:8080/
```

Controls: mouse drag to spell, type letters on the keyboard, `Enter` weaves
the word, `Backspace` undoes a letter, `Esc` clears. Mute and restart are
buttons below the grid (no letter-key shortcuts, so typing a word never
triggers them).

Scoring: 10 points per letter, +15 chain bonus, +20 per new warp letter,
+25 for a word of 6+ letters, +100 for completing the loom.

## How it is built

- `game/index.html` + `game/style.css` — the page: letter grid, tapestry
  panel, warp targets, how-to / round-end / game-end screens.
- `game/src/words.js` — the loom's own hand-picked dictionary (1,869 words).
- `game/src/board.js` — the seeded 5x5 grid, adjacency paths, and the word
  search that proves every board holds 12+ spellable words.
- `game/src/game.js` — the rules: chain rule, warp letters, scoring, timer.
- `game/src/input.js` — mouse drag and keyboard threading.
- `game/src/render.js` — the grid, HUD, tapestry and screens.
- `game/src/sound.js` — sounds synthesised with WebAudio, no sound files.
- `game/src/shots.js` — the four staged scenes behind `?shot=...`.
- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with
  `vendor/makefun-game.ts` from the kit, unchanged.
- `screenshots/` — four real renders of the game's own code, taken in
  headless Chrome: the how-to screen, a round in progress, the tapestry
  growing in round 2, and the finished game.

## Determinism

Every board grows from a fixed seed, the screenshot scenes play the real
rules forward by script, and `main.ts` only copies files and writes the
dossier — running it twice writes byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
