export const directions = ['up', 'right', 'down', 'left'] as const
export type Direction = typeof directions[number]
export const offsets = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] } as const

export function range(length: number) {
  return Array.from({ length }, (_, i) => i)
}

export function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function shuffle<T>(values: readonly T[], random = Math.random) {
  const array = [...values]
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

export function neighbor(cell: number, size: number, direction: Direction, wrap = false) {
  const [dx, dy] = offsets[direction]
  const x = cell % size + dx
  const y = Math.floor(cell / size) + dy
  if (!wrap && (x < 0 || y < 0 || x >= size || y >= size)) return -1
  return ((y + size) % size) * size + ((x + size) % size)
}

export function cellAt(rect: DOMRect, x: number, y: number, size: number) {
  const col = Math.floor((x - rect.left) / rect.width * size)
  const row = Math.floor((y - rect.top) / rect.height * size)
  return col < 0 || row < 0 || col >= size || row >= size ? -1 : row * size + col
}
