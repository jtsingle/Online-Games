import { range, seeded, shuffle } from './grid.ts'

export function peers(size: number, a: number, b: number) {
  const width = size === 4 ? 2 : 3
  const height = size / width
  const ax = a % size, bx = b % size
  const ay = Math.floor(a / size), by = Math.floor(b / size)
  return ax === bx || ay === by ||
    (Math.floor(ax / width) === Math.floor(bx / width) && Math.floor(ay / height) === Math.floor(by / height))
}

// Only uniqueness matters. Stop as soon as we find a second solution.
export function countSolutions(board: number[], size: number) {
  const width = size === 4 ? 2 : 3
  const height = size / width
  const masks = Array<number>(size * 3).fill(0)
  const slots: { row: number; col: number; box: number }[] = []
  for (let i = 0; i < board.length; i++) {
    const row = Math.floor(i / size)
    const col = i % size + size
    const box = 2 * size + Math.floor(row / height) * height + Math.floor(i % size / width)
    const bit = 1 << board[i]
    if (!board[i]) slots.push({ row, col, box })
    else {
      if ((masks[row] | masks[col] | masks[box]) & bit) return 0
      masks[row] |= bit
      masks[col] |= bit
      masks[box] |= bit
    }
  }
  const all = (1 << (size + 1)) - 2
  function search(k: number): number {
    if (k === slots.length) return 1
    let min = size + 1, index = k, choices = 0
    for (let i = k; i < slots.length; i++) {
      const { row, col, box } = slots[i]
      const available = all & ~(masks[row] | masks[col] | masks[box])
      if (!available) return 0
      let count = 0
      for (let bits = available; bits; bits &= bits - 1) count++
      if (count < min) {
        min = count
        index = i
        choices = available
        if (min === 1) break
      }
    }
    ;[slots[k], slots[index]] = [slots[index], slots[k]]
    const { row, col, box } = slots[k]
    let total = 0
    while (choices && total < 2) {
      const bit = choices & -choices
      choices ^= bit
      masks[row] |= bit
      masks[col] |= bit
      masks[box] |= bit
      total += search(k + 1)
      masks[row] ^= bit
      masks[col] ^= bit
      masks[box] ^= bit
    }
    ;[slots[k], slots[index]] = [slots[index], slots[k]]
    return Math.min(total, 2)
  }
  return search(0)
}

export function sudokuGrid(mode: number, level: number) {
  const size = [4, 6, 9][mode]
  const width = mode === 0 ? 2 : 3
  const height = size / width
  const random = seeded(717 * level + 97 * size)
  const digits = shuffle(range(size).map(i => i + 1), random)
  const bands = (group: number) => shuffle(range(size / group), random).flatMap(band =>
    shuffle(range(group), random).map(i => band * group + i))
  const cols = bands(width)
  const answer = bands(height).flatMap(row => cols.map(col =>
    digits[(row % height * width + Math.floor(row / height) + col) % size]))
  const givens = [...answer]
  const target = level <= 12
    ? [4 + Math.floor(level * .6), 10 + level, 26 + 2 * level][mode]
    : [9, 20, 44][mode] + Math.floor((level - 13) * [.25, .5, 1][mode])
  let holes = 0
  for (const pos of shuffle(range(size ** 2), random)) {
    if (holes >= target) break
    givens[pos] = 0
    if (countSolutions(givens, size) === 1) holes++
    else givens[pos] = answer[pos]
  }
  return { size, width, height, answer, givens }
}
