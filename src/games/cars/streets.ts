import { directions, neighbor, range, seeded, shuffle } from '../grid.ts'

export const roadPlans = [
  [3, 4, 5],
  [6, 7, 4, 1, 2],
  [0, 1, 4, 3, 6, 7, 8],
  [8, 5, 2, 1, 4, 3, 6],
  [12, 8, 9, 5, 6, 2, 3],
  [15, 14, 10, 9, 8, 4, 0, 1, 2, 6, 7],
  [0, 4, 8, 12, 13, 9, 5, 6, 10, 14, 15],
  [3, 2, 6, 5, 4, 8, 12, 13, 14, 10, 11, 15],
  [20, 15, 10, 11, 12, 7, 6, 5, 0, 1, 2, 3, 8, 9, 4],
  [4, 9, 14, 19, 18, 13, 12, 17, 22, 21, 16, 11, 10, 5, 0],
  [20, 21, 16, 15, 10, 5, 6, 11, 12, 7, 2, 3, 4, 9, 14, 13, 18, 23, 24],
  [0, 5, 10, 15, 20, 21, 22, 23, 24, 19, 14, 9, 4, 3, 2, 1, 6, 11, 16, 17, 18, 13, 12],
]

// T starts the truck, A and B are successive pickups, G is the garage.
export const rescueMaps = [
  ['T.A', '##.', '#G.'],
  ['G..', '##.', 'A.T'],
  ['..A', '.#.', 'T.G'],
  ['A#G.', '.##.', '...T', '##..'],
  ['T..#', '.#..', '.#A.', 'G..#'],
  ['A..G', '##.#', 'B...', 'T#.#'],
  ['.T#B', '.#..', '...#', 'A#.G'],
  ['A.#.G', '#...#', 'T.#..', '.###.', '...B.'],
  ['..B#T', '.#.#.', 'G....', '#.##.', 'A...#'],
  ['T#..G', '..#.#', '#...A', '..#.#', 'B...#'],
  ['T..#A', '.#.#.', '.#...', '...#.', 'B#G#.'],
  ['A..#B', '.#.#.', '.#G#.', '.###.', '..T..'],
]

// The low four bits represent openings, clockwise from north.
export function rotateRoad(ports: number) {
  return ((ports << 1) & 15) | (ports >> 3)
}

export function heading(from: number, to: number, size: number) {
  return directions.findIndex(direction => neighbor(from, size, direction) === to)
}

export function center(i: number, size: number) {
  return `${i % size * 100 + 50} ${Math.floor(i / size) * 100 + 50}`
}

export function roadPuzzle(level: number, mode: number) {
  const route = roadPlans[level - 1]
  const size = Math.ceil(Math.sqrt(Math.max(...route) + 1))
  const solution = range(size * size).map(() => 0)
  for (let i = 1; i < route.length; i++) {
    const from = route[i - 1], to = route[i]
    const dir = heading(from, to, size)
    if (dir < 0) throw new Error(`Non-adjacent road pieces in level ${level}`)
    solution[from] |= 1 << dir
    solution[to] |= 1 << ((dir + 2) % 4)
  }
  const tiles = [...solution]
  const random = seeded(7207 * level + mode)
  const pieces = shuffle(route.slice(1, -1), random)
  const count = mode ? pieces.length : 1 + Math.floor(level / 2)
  for (const i of pieces.slice(0, count)) {
    const turns = mode || level > 4 ? 1 + Math.floor(random() * 3) : 3
    for (let turn = 0; turn < turns; turn++) tiles[i] = rotateRoad(tiles[i])
    if (tiles[i] === solution[i]) tiles[i] = rotateRoad(tiles[i])
  }
  return { size, route, solution, tiles }
}

export function town(level: number) {
  const rows = rescueMaps[level - 1]
  const size = rows.length
  const map = rows.join('')
  const tiles = range(map.length).map(i => {
    if (map[i] === '#') return 0
    let ports = 0
    directions.forEach((dir, j) => {
      const next = neighbor(i, size, dir)
      if (next >= 0 && map[next] !== '#') ports |= 1 << j
    })
    return ports
  })
  const jobs = ['A', 'B'].map(marker => map.indexOf(marker)).filter(i => i >= 0)
  return { size, tiles, jobs, garage: map.indexOf('G'), start: map.indexOf('T') }
}

export function routeTo(tiles: number[], size: number, start: number, goal: number) {
  const queue = [start]
  const previous = new Map([[start, start]])
  for (const cell of queue) {
    if (cell === goal) {
      const route = [cell]
      while (route[0] !== start) route.unshift(previous.get(route[0])!)
      return route
    }
    directions.forEach((direction, i) => {
      if (!(tiles[cell] & (1 << i))) return
      const next = neighbor(cell, size, direction)
      if (next < 0 || previous.has(next) || !(tiles[next] & (1 << ((i + 2) % 4)))) return
      previous.set(next, cell)
      queue.push(next)
    })
  }
  return []
}
