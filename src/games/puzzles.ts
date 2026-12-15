import { directions, neighbor, range, seeded, shuffle, type Direction } from './grid.ts'

const animals = '🐼🦊🐵🐸🐯🐰🐳🐘🦋🐥🦁🐞🐶🐨🐙🦉'
export const pairBoards = [
  ...[3, 4, 6, 8, 10, 12].map(count => ({ theme: '', faces: [...animals], count })),
  ...[
    ['Pond', '🐸🦆🐌🐢🐟🦋'],
    ['Farm', '🐮🐷🐴🐑🐔🐥'],
    ['Coral reef', '🐠🐡🐙🦀🐬🦞🐚🦐'],
    ['Safari', '🦁🦒🐘🦓🦏🦛🐆🐒'],
    ['Backyard', '🐝🐞🐌🦋🐛🐜🦗🪲'],
    ['Pets', '🐱🐶🐹🐰🐭🐠🐢🦜'],
    ['Birds', '🦆🐧🐓🦅🦉🦜🦢🦩🦚🐦'],
    ['Woodland', '🦊🐻🐰🦌🦉🦝🦔🦨🐺🐿'],
    ['Deep sea', '🐳🐬🦈🐙🐋🦑🐡🦀🦭🐠'],
    ['Rainforest', '🐒🐯🦜🐍🦥🐸🦋🦎🐊🦧🐆🐜'],
    ['Tiny friends', '🐭🐹🐥🐣🐌🐝🐛🐞🦋🐜🦔🐸'],
    ['Zoo', '🐼🐘🐨🦒🦓🦁🐯🐧🐊🦘🦩🦍'],
  ].map(([theme, deck]) => ({ theme, faces: [...deck], count: [...deck].length })),
]

// In the second set all the tiles are on the board from the start.
export const mergeBoards = [
  [0,0,4,0, 0,0,0,0, 0,0,4,0, 8,0,0,0],
  [0,0,4,4, 4,0,0,0, 0,4,0,0, 0,0,0,0],
  [4,0,0,4, 0,0,0,8, 0,0,0,0, 8,0,0,8],
  [4,8,0,0, 0,0,0,0, 4,0,0,0, 0,4,4,8],
  [0,0,16,0, 8,0,0,0, 16,4,8,0, 0,4,8,0],
  [0,0,8,8, 0,0,0,8, 4,0,16,0, 4,8,0,8],
  [0,0,0,16, 16,8,0,8, 8,0,0,8, 16,32,0,16],
  [8,8,16,0, 16,8,8,0, 8,8,0,16, 0,16,8,8],
  [16,16,32,0, 0,32,16,16, 32,0,32,0, 0,0,32,32],
  [8,8,16,32, 32,16,8,8, 8,8,16,32, 32,16,8,8],
  [0,32,32,0, 64,32,16,16, 0,32,0,32, 64,128,64,0],
  [16,64,64,16, 16,32,32,16, 32,16,16,32, 64,16,16,64],
]
export const classicTargets = [32, 64, 128, 256, 512, 1024, 2048, 4096]
export const targets = [...classicTargets, ...mergeBoards.map(cells => cells.reduce((a, b) => a + b, 0))]

export function addTile(cells: number[], random = Math.random) {
  const free = range(16).filter(i => !cells[i])
  if (!free.length) return cells
  const next = [...cells]
  next[free[Math.floor(random() * free.length)]] = random() < 0.9 ? 2 : 4
  return next
}

export function slide(cells: number[], direction: Direction) {
  const next = Array<number>(16).fill(0)
  const vertical = direction === 'up' || direction === 'down'
  const reverse = direction === 'down' || direction === 'right'
  let points = 0
  const combined: number[] = []
  for (let line = 0; line < 4; line++) {
    const indices = range(4).map(i => vertical ? i * 4 + line : line * 4 + i)
    if (reverse) indices.reverse()
    const tiles = indices.map(i => cells[i]).filter(Boolean)
    let out = 0
    for (let i = 0; i < tiles.length; i++) {
      const value = tiles[i]
      const dest = indices[out++]
      if (tiles[i + 1] === value) {
        next[dest] = 2 * value
        points += next[dest]
        combined.push(dest)
        i++
      } else next[dest] = value
    }
  }
  return { next, points, combined, changed: next.some((x, i) => x !== cells[i]) }
}

export function noMoves(cells: number[]) {
  return !cells.includes(0) && directions.every(d => !slide(cells, d).changed)
}

export function makeMaze(level: number, mode: number) {
  const size = (level <= 18 ? 5 + Math.floor((level - 1) / 3) : 8 + Math.floor((level - 19) / 4)) + mode
  const random = seeded(13037 * level + mode * 771)
  const paths = range(size * size).map(() => new Set<number>())
  const start = level <= 18 ? 0 : [size - 1, size ** 2 - 1, size * (size - 1), 0][(level - 19) % 4]
  const stack = [start]
  let goal = paths.length - 1
  let deepest = 0
  while (stack.length) {
    const from = stack[stack.length - 1]
    const to = shuffle(directions, random).map(d => neighbor(from, size, d))
      .find(cell => cell >= 0 && paths[cell].size === 0)
    if (to === undefined) { stack.pop(); continue }
    paths[from].add(to)
    paths[to].add(from)
    stack.push(to)
    if (level > 18 && stack.length > deepest) {
      deepest = stack.length
      goal = to
    }
  }
  // Root the tree at the exit. Each hint follows exactly one edge towards it.
  const hints = Array<number>(paths.length).fill(-1)
  const queue = [goal]
  hints[goal] = goal
  for (const cell of queue) {
    for (const next of paths[cell]) {
      if (hints[next] !== -1) continue
      hints[next] = cell
      queue.push(next)
    }
  }
  return { size, paths, goal, hints, start }
}

export function garden(level: number) {
  const size = Math.min(7, 5 + Math.floor((level - 1) / 6))
  const colors = Math.min(5, 3 + Math.floor((level - 1) / 7))
  const target = 14 + level * 3
  const bonus = level > 18 ? (level - 19) % colors : -1
  const moves = Math.ceil(target / (level > 12 ? 3 : 3.5)) + 2
  const random = (turn: number) => level > 18 ? seeded(7381 * level + turn * 901) : Math.random
  return { size, colors, target, bonus, moves, random }
}

export function cluster(cells: number[], size: number, start: number) {
  const group = new Set([start])
  for (const cell of group) {
    for (const direction of directions) {
      const next = neighbor(cell, size, direction)
      if (next >= 0 && cells[next] === cells[start]) group.add(next)
    }
  }
  return group
}

export function bestCluster(cells: number[], size: number) {
  const checked = new Set<number>()
  let best = new Set<number>()
  for (let i = 0; i < cells.length; i++) {
    if (checked.has(i)) continue
    const group = cluster(cells, size, i)
    group.forEach(x => checked.add(x))
    if (group.size > best.size) best = group
  }
  return best
}

export function refill(cells: number[], removed: Set<number>, size: number, colors: number, random = Math.random) {
  const next = [...cells]
  for (let x = 0; x < size; x++) {
    let dest = size - 1
    for (let y = size - 1; y >= 0; y--) {
      const pos = y * size + x
      if (!removed.has(pos)) next[dest-- * size + x] = cells[pos]
    }
    while (dest >= 0) next[dest-- * size + x] = Math.floor(random() * colors)
  }
  if (bestCluster(next, size).size < 2) next[1] = next[0]
  return next
}
