import { createRandom, shuffled } from './random.js';

export const WALL = 1;
export const FLOOR = 0;

const DIRECTIONS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function generateMaze({ cols, rows, seed, braid = 0 }) {
  const random = createRandom(seed);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(WALL));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = FLOOR;

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = shuffled(
      DIRECTIONS.map((direction) => ({
        x: current.x + direction.x * 2,
        y: current.y + direction.y * 2,
        wallX: current.x + direction.x,
        wallY: current.y + direction.y,
      })).filter(
        (cell) =>
          cell.x > 0 &&
          cell.y > 0 &&
          cell.x < cols - 1 &&
          cell.y < rows - 1 &&
          grid[cell.y][cell.x] === WALL,
      ),
      random,
    );

    if (options.length === 0) {
      stack.pop();
      continue;
    }

    const next = options[0];
    grid[next.wallY][next.wallX] = FLOOR;
    grid[next.y][next.x] = FLOOR;
    stack.push({ x: next.x, y: next.y });
  }

  // Braiding removes selected interior walls after the perfect maze is carved.
  // Those extra openings create loops and genuine route choices instead of a
  // single solution corridor with only dead-end branches.
  let loopsOpened = 0;
  if (braid > 0) {
    const candidates = [];
    for (let y = 1; y < rows - 1; y += 1) {
      for (let x = 1; x < cols - 1; x += 1) {
        if (grid[y][x] !== WALL) continue;
        const horizontal = grid[y][x - 1] === FLOOR && grid[y][x + 1] === FLOOR;
        const vertical = grid[y - 1][x] === FLOOR && grid[y + 1][x] === FLOOR;
        if (horizontal !== vertical) candidates.push({ x, y });
      }
    }
    const target = Math.floor(candidates.length * Math.min(0.35, braid));
    for (const wall of shuffled(candidates, random).slice(0, target)) {
      grid[wall.y][wall.x] = FLOOR;
      loopsOpened += 1;
    }
  }

  const start = { x: 1, y: 1 };
  const distances = distanceMap(grid, start);
  let exit = start;
  let bestDistance = -1;
  for (const [key, distance] of distances) {
    if (distance <= bestDistance) continue;
    const [x, y] = key.split(',').map(Number);
    if (x % 2 === 1 && y % 2 === 1) {
      exit = { x, y };
      bestDistance = distance;
    }
  }

  return { cols, rows, seed, braid, loopsOpened, grid, start, exit };
}

export function isFloor(maze, x, y) {
  return (
    x >= 0 &&
    y >= 0 &&
    x < maze.cols &&
    y < maze.rows &&
    maze.grid[y][x] === FLOOR
  );
}

export function distanceMap(mazeOrGrid, start) {
  const grid = Array.isArray(mazeOrGrid) ? mazeOrGrid : mazeOrGrid.grid;
  const rows = grid.length;
  const cols = grid[0].length;
  const distances = new Map([[cellKey(start.x, start.y), 0]]);
  const queue = [start];

  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    const distance = distances.get(cellKey(current.x, current.y));
    for (const direction of DIRECTIONS) {
      const next = { x: current.x + direction.x, y: current.y + direction.y };
      const key = cellKey(next.x, next.y);
      if (
        next.x < 0 ||
        next.y < 0 ||
        next.x >= cols ||
        next.y >= rows ||
        grid[next.y][next.x] !== FLOOR ||
        distances.has(key)
      ) {
        continue;
      }
      distances.set(key, distance + 1);
      queue.push(next);
    }
  }

  return distances;
}

export function findPath(maze, start, goal) {
  if (!isFloor(maze, goal.x, goal.y)) return [];
  const queue = [start];
  const cameFrom = new Map([[cellKey(start.x, start.y), null]]);

  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    if (current.x === goal.x && current.y === goal.y) break;
    for (const direction of DIRECTIONS) {
      const next = { x: current.x + direction.x, y: current.y + direction.y };
      const key = cellKey(next.x, next.y);
      if (!isFloor(maze, next.x, next.y) || cameFrom.has(key)) continue;
      cameFrom.set(key, current);
      queue.push(next);
    }
  }

  if (!cameFrom.has(cellKey(goal.x, goal.y))) return [];
  const path = [];
  let current = goal;
  while (current && !(current.x === start.x && current.y === start.y)) {
    path.push(current);
    current = cameFrom.get(cellKey(current.x, current.y));
  }
  return path.reverse();
}

export function chooseKeyCell(maze) {
  const fromStart = distanceMap(maze, maze.start);
  const fromExit = distanceMap(maze, maze.exit);
  const exitDistance = fromStart.get(cellKey(maze.exit.x, maze.exit.y)) ?? 1;
  let best = maze.exit;
  let bestScore = -Infinity;

  for (let y = 1; y < maze.rows - 1; y += 2) {
    for (let x = 1; x < maze.cols - 1; x += 2) {
      if (!isFloor(maze, x, y)) continue;
      if ((x === maze.start.x && y === maze.start.y) || (x === maze.exit.x && y === maze.exit.y)) {
        continue;
      }
      const startDistance = fromStart.get(cellKey(x, y));
      const exitLeg = fromExit.get(cellKey(x, y));
      if (startDistance === undefined || exitLeg === undefined) continue;
      const ratio = startDistance / exitDistance;
      if (ratio < 0.3 || ratio > 0.92) continue;

      const neighbours = DIRECTIONS.filter((direction) =>
        isFloor(maze, x + direction.x, y + direction.y),
      ).length;
      const detour = startDistance + exitLeg - exitDistance;
      const balance = Math.min(startDistance, exitLeg);
      const deadEndBonus = neighbours === 1 ? exitDistance * 0.22 : 0;
      const score = detour * 1.35 + balance + deadEndBonus;
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }
  }
  return best;
}

export function floorCount(maze) {
  return maze.grid.reduce(
    (total, row) => total + row.filter((cell) => cell === FLOOR).length,
    0,
  );
}
