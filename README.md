# survival-game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/ffyhere-dot/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/ffyhere-dot/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Vale** — a complete, original 2D survival game that runs offline in a desktop browser from static files. You are Wren, a forager in a forest clearing, with three nights to live through. Gather wood, stone and berries by day; build a campfire and spike traps before dark; cook roast berries at the fire; and keep the wolves — who hunt only after dusk and will not cross firelight — off you until the third dawn. Health and hunger are both always on the clock: starve and you bleed health, eat well and you heal.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — every file the game loads lives under `game/`.

## How to play

- **Move:** WASD or arrow keys
- **Gather:** hold `E` beside a tree, rock or berry bush — or click it
- **Fight:** click a wolf to swing the hatchet (wolves avoid campfire light)
- **Build:** `1` campfire (3 wood + 2 stone) · `2` spike trap (2 wood)
- **Cook:** `C` beside a campfire turns a berry into a roast berry (+45 hunger, +6 health)
- **Eat:** `Q` eats the best food you carry · **Feed the fire:** `F` beside it (1 wood)
- **Pause:** `P` · **Start / restart:** Space or click

## The loop

Daylight is for gathering and building; dusk is the warning; night is when the pack comes. Rain dulls the fire and slows the wolves. Survive three nights and the dawn of day four is yours — score comes from harvests, builds, cooked meals, wolves driven off and dawns survived.

## Files

- `game/index.html` — the page, canvas only
- `game/src/config.js` — every tuning number and the palette
- `game/src/random.js` — seeded random, so `?seed=N` replays a vale
- `game/src/input.js` — keyboard and mouse, nothing else
- `game/src/world.js` — rules and state: gathering, building, wolves, hunger, win/lose
- `game/src/render.js` — all drawing: vale, day/night light, HUD, panels
- `game/src/shots.js` — staged scenes for the screenshots
- `game/src/main.js` — boot, the fixed-step loop, screens
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game in a browser

---

<sub>Entered on [make.fun](https://make.fun/?ref=ffyhere-dot&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
