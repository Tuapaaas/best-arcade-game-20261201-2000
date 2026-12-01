# VOIDLIGHT

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Tuapaaas/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Tuapaaas/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

VOIDLIGHT is a neon arena wave-shooter built for make.fun's "Make the best arcade game" bounty. You pilot the last light-ship in a dark void, blasting waves of enemy ships and harvesting the star shards they drop. Every shard feeds a combo multiplier up to **x8** — but one hit breaks the combo, so the biggest scores belong to the boldest flying.

## How to play

| Control | Action |
|---|---|
| WASD / arrow keys | Fly the ship |
| Mouse | Aim |
| Click / Space | Fire |
| M | Mute sound |

- **Chaser** (red dart) — homes straight at you. Fast, fragile.
- **Weaver** (magenta diamond) — sine-weaves across the arena. Two hits.
- **Splitter** (orange hexagon) — slow tank. Four hits, then splits into two fast minis.
- **Star shards** (cyan stars) — drop from kills. Collect them to raise the combo multiplier; the meter drains if you stop collecting.
- **Waves** escalate in speed and number. Clearing a wave pays a bonus. You have 3 lives; a hit costs one life and the combo, and grants two seconds of invulnerability.

Score sits top-centre, the wave number top-left, lives top-right, and the game-over screen shows the final score with an instant restart (Space or click).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain Canvas 2D and WebAudio bleeps synthesised in code. The game is static files under `game/` and plays offline in desktop Chrome.

Deterministic screenshot states are available at `?shot=start`, `?shot=play`, `?shot=play2` and `?shot=end`.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output dir and writes `dossier.json` (Node 22, stdlib only).
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
- `game/index.html` — the page; `game/src/` holds one file per job: `main.js` (loop, waves, collisions), `player.js`, `enemies.js`, `shards.js`, `hud.js`, `audio.js`.
- `screenshots/` — four real renders of the game's own code: title, two mid-action frames, and game over.

---

<sub>Entered on [make.fun](https://make.fun/?ref=apaan-tu&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
