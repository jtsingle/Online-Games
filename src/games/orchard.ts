import { directions, neighbor, range, type Direction } from './grid.ts'

export type SnakeState = {
  body: number[]
  heading: Direction
  apple: number
  eaten: number
  lives: number
  status: 'ready' | 'moving' | 'bumped' | 'retry' | 'lost' | 'won'
}

export function grove(level: number, mode: number) {
  const world = Math.floor((level - 1) / 6)
  const pattern = (level - 1) % 6
  const size = mode === 2 ? 17 : world >= 4 ? 17 + 2 * (world - 4) : 13 + 2 * world
  const mid = Math.floor(size / 2)
  const center = mid * size + mid
  const start = [center, center - 1, center - 2]
  const rocks = new Set<number>()
  function add(x: number, y: number) {
    rocks.add(y * size + x)
    rocks.add((size - 1 - y) * size + size - 1 - x)
  }
  if (mode !== 2 && world >= 4) {
    // Keep a clear central lane and vary the obstacles rather than shrinking the fruit.
    for (let i = 0; i < world; i++) {
      switch (pattern) {
        case 0: add(2 + 2 * i, 2 + i); add(size - 3 - i, 2 + i); break
        case 1: add(mid - 2 - i, 3); add(mid + 2 + i, 3); add(2, 5 + i); break
        case 2: add(3 + i, 2); add(3 + i, 5); add(size - 4, 2 + i); break
        case 3: add(1 + i, mid - 2); add(mid, i + 1); add(size - 2 - i, mid - 4); break
        case 4: add(2 + i, 2 + i); add(size - 3 - i, 2 + i); add(2 + i, mid - 1); break
        case 5: add(mid - 2, i + 1); add(mid + 2, i + 3); add(2, i + 3); break
      }
    }
  } else if (mode !== 2) {
    const length = 2 + world
    for (let i = 0; i < length; i++) {
      switch (pattern) {
        case 0:
          if (world) { add(2 + i, 2); add(2, size - 3 - i) }
          break
        case 1: add(mid + i, 3); add(mid - i, 3); break
        case 2: add(3, 2 + i); add(size - 4, 2 + i); break
        case 3: add(2 + i, mid - 2); add(size - 3 - i, mid - 2); add(mid, 1 + i); break
        case 4: add(2 + i, 2); add(2, 2 + i); add(size - 3 - i, 2); add(size - 3, 2 + i); break
        case 5: add(1 + i, mid - 1); add(mid - 1 + i, 3); add(size - 3, 3 + i); break
      }
    }
    if (world >= 2) { add(mid - 2, mid + 2); add(mid + 2, mid + 2) }
  }
  const open = range(size ** 2).filter(i => !rocks.has(i))
  return { mode, level, size, rocks, open, start, target: mode === 2 ? Infinity : 3 + Math.floor(level / 2) }
}

type Grove = ReturnType<typeof grove>

export function newSnake(map: Grove): SnakeState {
  return {
    body: map.start, heading: 'right', apple: map.start[0] + 3, eaten: 0,
    lives: [Infinity, 3, 1][map.mode], status: 'ready',
  }
}

export function opposite(a: Direction, b: Direction) {
  return Math.abs(directions.indexOf(a) - directions.indexOf(b)) === 2
}

export function advanceSnake(map: Grove, state: SnakeState, turn: Direction, random = Math.random): SnakeState {
  const { body, heading, apple } = state
  const dir = opposite(turn, heading) ? heading : turn
  const next = neighbor(body[0], map.size, dir, map.mode === 0)
  const grow = next === apple
  const rest = grow ? body : body.slice(0, -1)
  if (next === -1 || map.rocks.has(next) || rest.includes(next)) {
    if (map.mode === 0) {
      const trapped = directions.every(d => {
        const cell = neighbor(body[0], map.size, d, true)
        return opposite(d, heading) || map.rocks.has(cell) || rest.includes(cell)
      })
      return trapped ? { ...state, body: map.start, heading: 'right', status: 'retry' } : { ...state, status: 'bumped' }
    }
    if (state.lives === 1) return { ...state, lives: 0, status: 'lost' }
    return { ...state, lives: state.lives - 1, body: map.start, heading: 'right', status: 'retry' }
  }
  const moved: SnakeState = { ...state, body: [next, ...rest], heading: dir, status: 'moving' }
  if (!grow) return moved
  moved.eaten++
  const spaces = map.open.filter(cell => !moved.body.includes(cell) && (map.mode === 2 || !map.start.includes(cell)))
  if (moved.eaten >= map.target || !spaces.length) moved.status = 'won'
  else moved.apple = spaces[Math.floor(random() * spaces.length)]
  return moved
}
