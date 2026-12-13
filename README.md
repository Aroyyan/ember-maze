# Ember Maze

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![make.fun rank](https://make.fun/badge/best-maze-game-20261212-1200/Aroyyan/ember-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![make.fun reward](https://make.fun/badge/best-maze-game-20261212-1200/Aroyyan/ember-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A complete offline maze game for desktop browsers. Explore a branching,
procedurally generated labyrinth by torchlight, reveal the map as you travel,
find the ember key, and unlock the glowing exit against the clock.

## Play locally

```sh
node serve.ts
```

Then open the local address printed in the terminal.

Controls: WASD or arrow keys to move with wall-sliding, click a corridor to
walk there, R to restart the current maze, N for a new maze, and M to mute the
procedural sound effects.

## Hand in the entry

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The generated `out/` directory contains `game/`, `screenshots/`, and
`dossier.json`.
