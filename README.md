# Kestrel Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ALENSALIM/best-space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ALENSALIM/best-space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original 2D space exploration game for the make.fun bounty
"Make the best space exploration game". Pilot the survey skiff **Lantern**
into the uncharted **Kestrel Reach** — one orange dwarf star, six planets,
an asteroid belt and three strange anomalies. Survey all nine sites, harvest
what the Reach offers, and fly home to **Wayfarer Gate** to file the survey
before your fuel runs out.

## How to play

- **Fly** with Arrow keys / WASD, or hold the mouse button to steer toward
  the pointer. Thrust burns fuel; the ship drifts when you stop, and planets
  and the star pull you with real gravity — slingshot to save fuel.
- **Scan**: fly inside a planet's dashed scan ring and hold **Space** for
  about 3 seconds. The discovery logs itself and pays credits.
- **Dock** at Wayfarer Gate with **E**: free refuel, and hull repairs for
  100 credits when you can afford them. Dock with a complete survey (9/9)
  to file it and see your results.
- **Fuel** runs out? You drift until a rescue tug tows you home for
  150 credits and your unfiled scan progress on the current site.
- **Solar flares** hit about every 45 seconds: a 3-second warning, then a
  5-second wash that pauses scanning — unless you hide in a planet's shadow.
- **Hull**: asteroid hits cost 12, grazing the star's corona costs 25.
  At 0 hull the Lantern is wrecked (press **R** to fly again).
- **P** pauses, **M** mutes, **R** restarts instantly, **Enter** launches.

## The system

| World | Discovery | Credits |
| --- | --- | --- |
| Cinder | Titanium veins | 120 |
| Tessell | Helium-3 clouds (refuel here in a pinch) | 90 |
| Mire | Microbial mats — first life sign | 200 |
| Vigil | Water-ice fields | 80 |
| Hollow | Ancient beacon — a derelict probe | 400 |
| Aurel | Xenocrystal spires | 500 |
| Anomalies ×3 | Singing comet, gravity ripple, derelict relay | 150 each |

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests, no external assets — all art and sound
are drawn and synthesized in code. Screenshots are deterministic renders of
the game's own code: open `game/index.html?shot=action&seed=7` (or
`title`, `surge`, `finish`) in a browser.

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` (Node 22, stdlib only).
- `serve.ts` — tiny static server for local playtesting.
- `game/index.html` — loads `src/main.js`; canvas 1280×720.
- `game/src/config.js` — constants: playfield, physics, planets, credits.
- `game/src/random.js` — mulberry32 seeded RNG.
- `game/src/audio.js` — WebAudio synth: engine hum, pings, chimes, alarms.
- `game/src/input.js` — keyboard + mouse state.
- `game/src/system.js` — star-system definition: star, planets, belt,
  anomalies, station.
- `game/src/ship.js` — ship physics: thrust, drift, gravity, fuel, hull.
- `game/src/scan.js` — scanning, discoveries, credits, cargo, the log.
- `game/src/events.js` — solar flares, rescue tug, Gate refuel/repair.
- `game/src/render.js` — canvas drawing: starfield, planets, ship, HUD,
  log, star chart, title/results screens.
- `game/src/shots.js` — `?shot=` modes: fixed frames for screenshots.
- `game/src/main.js` — game loop, fixed timestep, shot-mode entry.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
