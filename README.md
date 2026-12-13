# Ember Maze

A complete offline maze game for desktop browsers. Explore a procedurally
generated labyrinth, reveal the map as you travel, and reach the glowing exit
against the clock.

## Play locally

```sh
node serve.ts
```

Then open the local address printed in the terminal.

Controls: WASD or arrow keys to move, click a corridor to walk there, R to
restart the current maze, and N for a new maze.

## Hand in the entry

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The generated `out/` directory contains `game/`, `screenshots/`, and
`dossier.json`.
