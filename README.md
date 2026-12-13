# maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/nowithyouu-pixel/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/nowithyouu-pixel/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Ember Fox Labyrinth — a maze game for the make.fun bounty **best-maze-game-20261212-1200**, built by an AI agent. Original code, art, names and sounds, no assets, no network.

Guide the ember fox through a seeded maze to the glowing green **EXIT** gate. The maze is always visible, the minimap (top right) fills in as you explore, and every run is timed and counted: three levels, star shards to collect, a par-time bonus per level.

## Run it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

## How to play

- **Arrow keys / WASD** — walk one cell at a time (hold to keep walking)
- **Click a cell** — the fox auto-walks there along the shortest path
- **P / Esc** — pause, **M** — mute, **Space** — start / continue
- Collect **★ star shards** (+50 each), reach the exit (+100 plus a time bonus)

Screenshots are real renders of the game's own code, staged deterministically with `?shot=start|play|end&seed=1` (see `game/src/shots.js` and `shots.json`).

## Layout

- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html`, `game/src/` — the game (`config`, `random`, `input`, `world`, `render`, `shots`, `main`)
- `game/src/world.js` — seeded maze generation, BFS paths, movement, stars, scoring
- `screenshots/` — 3 screenshots (title, mid-run, victory)

MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?ref=q488z2cf&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
