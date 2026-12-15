import { range, shuffle } from './grid.ts'

const lanes = [3, 2, 4, 1, 5, 0, 6]
const lines: number[][] = []
for (const cell of range(42)) {
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
    const col = cell % 7 + 3 * dx
    const row = Math.floor(cell / 7) + 3 * dy
    if (col < 0 || col > 6 || row > 5) continue
    lines.push(range(4).map(i => cell + i * (dx + dy * 7)))
  }
}

export function fourLine(cells: number[]) {
  return lines.find(line => cells[line[0]] && line.every(i => cells[i] === cells[line[0]]))
}

export function dropDisc(cells: number[], column: number, player: number) {
  const next = [...cells]
  for (let i = column + 35; i >= column; i -= 7) {
    if (!next[i]) { next[i] = player; return next }
  }
  return cells
}

function evaluate(cells: number[]) {
  let score = 0
  for (const line of lines) {
    let mine = 0, theirs = 0
    for (const i of line) {
      if (cells[i] === 2) mine++
      if (cells[i] === 1) theirs++
    }
    if (mine && theirs) continue
    score += [0, 1, 5, 32][mine] - [0, 1, 6, 40][theirs]
  }
  return score
}

function search(cells: number[], depth: number, player: number, alpha: number, beta: number): number {
  const win = fourLine(cells)
  if (win) return (cells[win[0]] === 2 ? 1 : -1) * (10000 + depth)
  if (!cells.includes(0)) return 0
  if (!depth) return evaluate(cells)
  let best = player === 2 ? -Infinity : Infinity
  for (const col of lanes) {
    if (cells[col]) continue
    const score = search(dropDisc(cells, col, player), depth - 1, 3 - player, alpha, beta)
    if (player === 2) {
      best = Math.max(best, score)
      alpha = Math.max(alpha, best)
    } else {
      best = Math.min(best, score)
      beta = Math.min(beta, best)
    }
    if (beta <= alpha) break
  }
  return best
}

export function chooseColumn(cells: number[], tricky: boolean) {
  const free = lanes.filter(i => !cells[i])
  const win = free.find(col => fourLine(dropDisc(cells, col, 2)))
  if (win !== undefined) return win
  if (!tricky) return shuffle(free)[0]
  const block = free.find(col => fourLine(dropDisc(cells, col, 1)))
  if (block !== undefined) return block
  let best = -Infinity, chosen = free[0]
  for (const col of free) {
    const score = search(dropDisc(cells, col, 2), 3, 1, best, Infinity)
    if (score > best) { chosen = col; best = score }
  }
  return chosen
}

export function newBoxes(n: number) {
  // Horizontal edges are numbered first, followed by the vertical edges.
  const boxes = range(n ** 2).map(cell => {
    const left = n * (n + 1) + cell + Math.floor(cell / n)
    return [cell, cell + n, left, left + 1]
  })
  return {
    boxes, edges: Array<number>(2 * n * (n + 1)).fill(0),
    owners: Array<number>(n ** 2).fill(0), player: 1, last: -1,
  }
}

type Boxes = ReturnType<typeof newBoxes>

export function drawEdge(state: Boxes, edge: number): Boxes {
  if (state.edges[edge] !== 0) return state
  const edges = [...state.edges]
  edges[edge] = state.player
  const owners = state.boxes.map((sides, i) => state.owners[i] || (sides.every(j => edges[j]) ? state.player : 0))
  const captured = owners.some((owner, i) => owner !== state.owners[i])
  return { ...state, owners, edges, player: captured ? state.player : 3 - state.player, last: edge }
}

export function chooseEdge({ edges, boxes }: Boxes) {
  const free = shuffle(range(edges.length).filter(i => !edges[i]))
  const weights = edges.map(() => 0)
  for (const box of boxes) {
    const missing = box.filter(i => !edges[i])
    if (missing.length === 1) weights[missing[0]] += 10
    if (missing.length === 2) missing.forEach(i => weights[i]--)
  }
  return free.sort((a, b) => weights[b] - weights[a])[0]
}
