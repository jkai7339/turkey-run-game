# Turkey Run: Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/jkai7339/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/jkai7339/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escape game: the farmer wants you for Thanksgiving dinner, the oven is already hot, and the carving knives are out. Run 1000 metres from the farmyard, through the kitchen, and out the window — dodging fences, hay bales, pumpkins, pots, the oven and the falling carving knives, while the farmer chases, searches and corners you. Hide in the haystacks, grab the corn, and don't get caught.

## How to play

- **SPACE / ↑ / W / click** — jump
- **↓ / S** — slide under the hanging carving knives
- **← → / A D** — shuffle sideways (dodge the falling knives)
- **H** — hide in a haystack or pantry crate when the farmer is close
- **P** — pause, **R** — run again, **M** — mute

You have 3 lives. Every hit costs a life and lets the farmer close in — watch the FARMER bar. Clean running opens the gap again; hiding makes him lose your trail. Reach 1000 m to escape.

## Play it

Static files, no build step, no network: serve `game/` with any static server
(`node serve.ts`, then open http://localhost:8080) and play in a desktop browser.

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot, game loop and screens
- `game/src/world.js` — farmyard and kitchen, obstacles, spawning, scoring
- `game/src/turkey.js` — the turkey: run, jump, slide, hide
- `game/src/farmer.js` — the farmer's chase AI: patrol, spot, chase, search, corner
- `game/src/render.js` — all art drawn in code, HUD, title and end screens
- `game/src/audio.js` — synthesised WebAudio sounds (gobble, alarm, fanfare)
- `game/src/input.js` — keyboard and mouse
- `game/src/config.js` — constants and the autumn palette
- `game/src/random.js` — seeded random for reproducible runs
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|end|chase`)
- `main.ts` — the hand-in program (Node 22, stdlib only)
- `serve.ts` — tiny static server for local testing

---
<sub>Entered on [make.fun](https://make.fun/?ref=7d29s74j&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
