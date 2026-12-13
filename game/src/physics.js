import { WALL } from './maze.js';

// The player is a circle in cell coordinates. Movement is resolved one axis at
// a time: if diagonal movement hits a wall on X, Y can still continue, which
// gives the familiar wall-sliding feel instead of sticking to corners.

export function circleHitsWall(maze, x, y, radius) {
  const minCellX = Math.floor(x - radius);
  const maxCellX = Math.floor(x + radius);
  const minCellY = Math.floor(y - radius);
  const maxCellY = Math.floor(y + radius);

  for (let cellY = minCellY; cellY <= maxCellY; cellY += 1) {
    for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
      if (
        cellX < 0 ||
        cellY < 0 ||
        cellX >= maze.cols ||
        cellY >= maze.rows ||
        maze.grid[cellY][cellX] === WALL
      ) {
        const nearestX = Math.max(cellX, Math.min(x, cellX + 1));
        const nearestY = Math.max(cellY, Math.min(y, cellY + 1));
        const dx = x - nearestX;
        const dy = y - nearestY;
        if (dx * dx + dy * dy < radius * radius) return true;
      }
    }
  }
  return false;
}

export function moveWithWallSliding(maze, body, deltaX, deltaY) {
  const result = { movedX: 0, movedY: 0, hitWall: false };

  if (deltaX !== 0) {
    const nextX = body.x + deltaX;
    if (!circleHitsWall(maze, nextX, body.y, body.radius)) {
      result.movedX = deltaX;
      body.x = nextX;
    } else {
      result.hitWall = true;
      const direction = Math.sign(deltaX);
      let low = 0;
      let high = Math.abs(deltaX);
      for (let step = 0; step < 10; step += 1) {
        const middle = (low + high) / 2;
        if (circleHitsWall(maze, body.x + direction * middle, body.y, body.radius)) {
          high = middle;
        } else {
          low = middle;
        }
      }
      body.x += direction * low;
      result.movedX = direction * low;
    }
  }

  if (deltaY !== 0) {
    const nextY = body.y + deltaY;
    if (!circleHitsWall(maze, body.x, nextY, body.radius)) {
      result.movedY = deltaY;
      body.y = nextY;
    } else {
      result.hitWall = true;
      const direction = Math.sign(deltaY);
      let low = 0;
      let high = Math.abs(deltaY);
      for (let step = 0; step < 10; step += 1) {
        const middle = (low + high) / 2;
        if (circleHitsWall(maze, body.x, body.y + direction * middle, body.radius)) {
          high = middle;
        } else {
          low = middle;
        }
      }
      body.y += direction * low;
      result.movedY = direction * low;
    }
  }

  return result;
}

export function normalizeVector(x, y) {
  const length = Math.hypot(x, y);
  if (length === 0) return { x: 0, y: 0 };
  return { x: x / length, y: y / length };
}
