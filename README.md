# The Clockwork Lighthouse

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/wzqdurl/makefun-point-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/wzqdurl/makefun-point-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Pip the tinkerer rows to Gullrock Island. The lighthouse lamp is dark, the keeper is gone, and a supply ship is twelve minutes from the rocks. **The Clockwork Lighthouse** is a complete, original point-and-click adventure that runs offline in a desktop browser from its own files: four hand-drawn scenes, an inventory with real combinations, a code-locked trunk, a cat who knows everything, and a storm clock that ends the run if it reaches zero. Light the lamp before the ship does.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no external assets — every scene is drawn in code and every sound is synthesized with WebAudio.

## How to play

| Input | Action |
| --- | --- |
| Mouse | Click a place to explore it · click an item, then a place, to use it |
| Mouse | Click one item, then another, to combine them |
| LOOK button (or L) | Examine mode — clicks describe things instead of using them |
| Esc | Close a panel, dismiss dialogue, deselect |
| M | Mute · Enter | Begin / play again |

- **The storm clock never waits.** Twelve minutes, shown at the top. When it hits zero the ship strikes the rocks and the run ends — try again, faster.
- **The puzzle chain.** A brass key hides under a loose stone; the cottage diary hides a trunk code (the keeper counted gulls: three, one, four); the trunk hides the lamp-room key, matches and a candle. Rope plus an iron hook fishes a brass gear out of the gull's nest. Candle plus matches lights the dark stairwell. Oil, a clean lens, a lit wick and a turning clockwork — then pull the lever.
- **Miso the cat** always knows what to do next. Click her.
- **Score** is time to spare plus puzzles solved, shown on the win screen.

## Files

- `game/index.html` + `game/style.css` — the page shell
- `game/src/config.js` — tuning, storm clock, palette
- `game/src/data.js` — items, scenes, hotspots, dialogue, combinations
- `game/src/state.js` — the game: inventory, puzzles, timer, win/lose
- `game/src/render.js` — every scene, drawn in code, plus HUD and screens
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — WebAudio synth: clicks, chimes, wind, fanfare
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/main.js` — bootstrap and the frame loop
- `main.ts` — the make.fun hand-in program (Node 22, stdlib only)
- `screenshots/` — real renders of this game, taken with Playwright

## Screenshots

1. Title screen · 2. The landing, mid-game · 3. The lamp room · 4. The light is lit
