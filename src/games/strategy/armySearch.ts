import { chooseClose, type Candidate } from './choice.ts'
import type { Move, Position } from './royal.ts'
import { armyMoves, inCheck, moveArmy, owner } from './xiangqi.ts'

const mate = 100000
const worth: Record<string, number> = { p: 80, h: 300, c: 325, r: 630, a: 130, e: 130, k: 0 }

function activity(piece: string, cell: number) {
  const row = Math.floor(cell / 9)
  const forward = owner(piece) === 1 ? 9 - row : row
  const center = 4 - Math.abs(cell % 9 - 4)
  switch (piece.toLowerCase()) {
    case 'p': return forward >= 5 ? 55 + center * 8 + (forward === 9 ? -28 : 5 * forward) : forward * 5
    case 'h': return center * 6 + Math.min(forward, 9 - forward) * 6
    case 'c': return center * 4 + (forward === 2 ? 10 : 0)
    case 'r': return center * 3 + (forward > 0 ? 13 : 0) + (forward === 8 ? 18 : 0)
    case 'k': return 6 * center - 10 * forward
    default: return 0
  }
}

function evaluate(cells: string[], side: number) {
  let total = 0
  for (let i = 0; i < cells.length; i++) {
    const piece = cells[i]
    if (!piece) continue
    const value = worth[piece.toLowerCase()] + activity(piece, i)
    total += owner(piece) === side ? value : -value
  }
  return total
}

function priority(board: string[], { from, to }: Move) {
  const piece = board[from]
  return board[to] ? 10 * worth[board[to].toLowerCase()] - worth[piece.toLowerCase()]
    : activity(piece, to) - activity(piece, from)
}

// Negamax: a good outcome for the other side has the opposite value to us.
function search(board: string[], side: number, depth: number, extra: number, ply: number,
  alpha: number, beta: number, known?: Position): number {
  const checked = known?.check ?? inCheck(board, side)
  const capturesOnly = depth <= 0 && !checked
  const moves = known?.moves ?? armyMoves(board, side, capturesOnly)
  if (!moves.length) return -mate + ply
  if (!board.some(piece => /[rhcp]/i.test(piece))) return 0
  let best = -Infinity
  if (depth <= 0) {
    const score = evaluate(board, side)
    if (!extra) return score
    // Continue captures until the exchange settles. In check, consider all escapes.
    if (capturesOnly) {
      if (score >= beta) return score
      best = score
      alpha = Math.max(alpha, score)
    }
  }
  const ordered = moves.filter(m => !capturesOnly || board[m.to])
    .sort((a, b) => priority(board, b) - priority(board, a))
  for (const move of ordered) {
    const child = moveArmy(board, move.from, move.to)
    const score = -search(child, 3 - side, depth - 1, depth > 0 ? extra : extra - 1, ply + 1, -beta, -alpha)
    best = Math.max(best, score)
    alpha = Math.max(alpha, score)
    if (alpha >= beta) break
  }
  return best
}

type Option = { move: Move; next: Position; seen: boolean }

export function armyChoice(options: Option[], level: number, random: () => number) {
  const win = options.find(({ next }) => next.ending?.winner === 3 - next.side)
  if (win) return win.move
  const margin = [0, 90, 22, 6][level]
  const ordered = options.map(option => ({ ...option, rank: -evaluate(option.next.cells, option.next.side) + (option.next.check ? 65 : 0) }))
    .sort((a, b) => b.rank - a.rank)
  let best = -Infinity
  const ranked: Candidate<Move>[] = []
  for (const { move, next, seen } of ordered) {
    // Only cut off a root line when it cannot even enter the near-best shortlist.
    const score = next.ending ? next.ending.winner === 0 ? 0 : -mate :
      -search(next.cells, next.side, level - 1, level, 1, -Infinity, margin - best + 1, next) - (seen ? 45 : 0)
    best = Math.max(best, score)
    ranked.push({ move, score })
  }
  return chooseClose(ranked, best > mate / 2 ? 0 : margin, [0, 6, 3, 2][level], random)
}
