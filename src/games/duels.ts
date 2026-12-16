import { range, shuffle } from './grid.ts'

const lanes = [3, 2, 4, 1, 5, 0, 6]
export function boardLines(width: number, height: number, count: number) {
  const rows: number[][] = []
  for (const cell of range(width * height)) {
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      const col = cell % width + (count - 1) * dx
      const row = Math.floor(cell / width) + (count - 1) * dy
      if (col < 0 || col >= width || row >= height) continue
      rows.push(range(count).map(i => cell + i * (dx + dy * width)))
    }
  }
  return rows
}

export function winningLine(cells: number[], lines: number[][]) {
  return lines.find(line => cells[line[0]] && line.every(i => cells[i] === cells[line[0]]))
}

const lines = boardLines(7, 6, 4)
export const fourLine = (cells: number[]) => winningLine(cells, lines)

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

// Each digit is a one-based column. Replaying the moves preserves gravity and turn order.
export const discPuzzles = [
  '775347', '12262323', '5622332671', '165732141543', '14436364364721', '6121275336432215',
  '44415754', '43324567', '126145553531', '67432431154721', '6664232272517644', '312731154475275446',
]

export function discOpening(level: number) {
  const moves = discPuzzles[level - 1]
  const cells = [...moves].reduce((board, digit, i) => dropDisc(board, Number(digit) - 1, i % 2 + 1),
    Array<number>(42).fill(0))
  return { cells, limit: level <= 6 ? 1 : 2 }
}

export function discHint(cells: number[], remaining: number) {
  const winning = (board: number[], player: number) =>
    lanes.filter(col => !board[col] && fourLine(dropDisc(board, col, player)))
  const win = winning(cells, 1)[0]
  if (win !== undefined || remaining < 2) return win
  // Two threats force a win because the opponent can cover only one.
  return lanes.find(col => {
    if (cells[col]) return false
    const next = dropDisc(cells, col, 1)
    return !winning(next, 2).length && winning(next, 1).length >= 2
  })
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

export const boxChains = [
  [0, 1, 3, 2],
  [1, 3, 2, 0],
  [0, 1, 4, 3, 6, 7, 8, 5, 2],
  [0, 1, 2, 5, 4, 3, 6, 7, 8],
  [0, 1, 2, 5, 8, 7, 6, 3, 4],
  [0, 1, 2, 5, 8, 7, 4, 3, 6],
  [0, 3, 6, 7, 8, 5, 4, 1, 2],
  [0, 1, 5, 4, 8, 9, 10, 6, 2, 3, 7, 11, 15, 14, 13, 12],
  [0, 1, 5, 4, 8, 12, 13, 9, 10, 6, 2, 3, 7, 11, 15, 14],
  [0, 1, 5, 4, 8, 12, 13, 9, 10, 14, 15, 11, 7, 6, 2, 3],
  [0, 1, 5, 4, 8, 12, 13, 14, 15, 11, 7, 3, 2, 6, 10, 9],
  [0, 1, 5, 6, 2, 3, 7, 11, 15, 14, 10, 9, 13, 12, 8, 4],
]

export function chainBoard(level: number) {
  const chain = boxChains[level - 1]
  const board = newBoxes(Math.sqrt(chain.length))
  board.edges.fill(3)
  // Remove the shared edges along the path. Both ends are valid starting moves.
  for (let i = 1; i < chain.length; i++) {
    const shared = board.boxes[chain[i]].find(edge => board.boxes[chain[i - 1]].includes(edge))
    if (shared === undefined) throw new Error(`Disconnected box chain ${level}`)
    board.edges[shared] = 0
  }
  return board
}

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
