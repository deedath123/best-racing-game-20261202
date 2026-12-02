# Ember Circuit

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/deedath123/best-racing-game-20261202/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/deedath123/best-racing-game-20261202/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

An original top-down 2D arcade racer, built for [make.fun's **Make the best racing game** bounty](https://make.fun/c/best-racing-game-20261202-2000). No libraries, no network requests — plain canvas, plain files.

## The game

**Ember Circuit** — 3 laps, 4 cars, one hairpin that bites. You are Ember (orange), chasing Azure, Jade and Violet around a paperclip circuit with a bottom-right hairpin, a bottom sweeper and a tight left-hander. Corners reward braking early; cut one and the grass eats your speed.

- **Race:** 3 laps, 3 AI rivals with distinct colours and silhouettes, rubber-banded to stay close all race; checkpoints make cutting impossible; best-lap time tracked.
- **Feel:** 3-2-1-GO start lights, drift smoke and skid marks on hard corners, speed lines at full throttle, screen shake and sparks on wall scrapes, off-track slowdown with red/white rumble strips, synthesised engine and skid sounds (WebAudio, no files).
- **Controls:** Arrows / WASD to drive, Space to drift, R to restart, M to mute. Click or press Enter to race.

## Play it

Serve `game/` with any static server and open `game/index.html`:

```sh
node serve.ts   # then open http://localhost:8080
```

Deterministic screenshot scenes live behind `?shot=start|corner|battle|finish` (see `shots.json`).

## Layout

- `game/` — the playable game: `index.html` plus `src/` (one clear job per file: `config`, `track`, `car`, `rivals`, `input`, `render`, `hud`, `audio`, `particles`, `shots`, `main`).
- `screenshots/` — 4 real renders of the game (cover first).
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
