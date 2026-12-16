import { Chess, SQUARES } from 'chess.js'
import { armyMoves, inCheck, moveArmy, owner, startingArmy } from './xiangqi.ts'

export type Move = { from: number; to: number; promotion?: string; after?: string; san?: string }
export type Ending = { winner: number; reason: string }
export type Position = {
  kind: 'chess' | 'xiangqi'
  cells: string[]
  side: number
  moves: Move[]
  check: boolean
  key: string
  ending?: Ending
}

export function western(fen?: string): Position {
  const game = new Chess(fen)
  const side = game.turn() === 'w' ? 1 : 2
  const cells = game.board().flat().map(p => p ? (p.color === 'w' ? p.type.toUpperCase() : p.type) : '')
  const moves = game.moves({ verbose: true }).map(move => ({
    from: SQUARES.indexOf(move.from), to: SQUARES.indexOf(move.to),
    promotion: move.promotion, after: move.after, san: move.san,
  }))
  const check = game.isCheck()
  let ending: Ending | undefined
  if (!moves.length) ending = check ? { winner: 3 - side, reason: 'Checkmate' } : { winner: 0, reason: 'Stalemate' }
  else if (game.isInsufficientMaterial()) ending = { winner: 0, reason: 'Insufficient material' }
  else if (game.isDrawByFiftyMoves()) ending = { winner: 0, reason: 'Fifty-move rule' }
  return { kind: 'chess', side, cells, moves, check, key: game.fen().split(' ').slice(0, 4).join(' '), ending }
}

export function chinese(cells = startingArmy, side = 1): Position {
  const moves = armyMoves(cells, side)
  const check = inCheck(cells, side)
  const key = side + cells.map(piece => piece || '.').join('')
  let ending: Ending | undefined
  if (!moves.length) ending = { winner: 3 - side, reason: check ? 'Checkmate' : 'No legal move' }
  else if (!/[rhcp]/i.test(key)) ending = { winner: 0, reason: 'Only defensive pieces remain' }
  return { kind: 'xiangqi', side, cells, moves, check, key, ending }
}

export function advance(position: Position, move: Move): Position {
  if (position.kind === 'xiangqi') return chinese(moveArmy(position.cells, move.from, move.to), 3 - position.side)
  if (!move.after) throw new Error('A legal chess move must contain its resulting position')
  return western(move.after)
}

export function repeated(history: Position[], next: Position): Ending | undefined {
  const occurrences = history.filter(position => position.key === next.key)
  if (occurrences.length < 2) return
  if (next.kind === 'xiangqi') {
    const cycle = history.slice(history.indexOf(occurrences[occurrences.length - 2]) + 1).concat(next)
    const checkers = [1, 2].filter(side => cycle.every(position => position.side === side || position.check))
    if (checkers.length === 1) return { winner: 3 - checkers[0], reason: 'Perpetual check' }
  }
  return { winner: 0, reason: 'Threefold repetition' }
}

const worth: Record<string, number> = { p: 100, n: 320, b: 330, r: 510, q: 950, k: 10000, h: 280, c: 310, a: 125, e: 125 }

function strength(position: Position, move: Move) {
  if (move.san?.endsWith('#')) return 100000
  const { from, to, promotion, san } = move
  const { cells, kind } = position
  const piece = cells[from].toLowerCase()
  const width = kind === 'chess' ? 8 : 9
  const distance = (i: number) => Math.abs(i % width - (width - 1) / 2) +
    Math.abs(Math.floor(i / width) - (cells.length / width - 1) / 2)
  const progress = (Math.floor(from / width) - Math.floor(to / width)) * (owner(cells[from]) === 1 ? 1 : -1)
  const captured = cells[to] ? worth[cells[to].toLowerCase()] : san?.includes('x') ? 100 : 0
  const development = (distance(from) - distance(to)) * (piece === 'k' ? -3 : 3)
  return captured + development + (piece === 'p' ? 4 * progress : 0) + (promotion ? worth[promotion] - 100 : 0)
    + (san?.endsWith('+') ? 16 : 0) + (san?.startsWith('O-O') ? 35 : 0)
}

export function royalChoice(position: Position, difficulty: number, random = Math.random) {
  const options = position.moves
  if (position.ending || !options.length) throw new Error('Cannot move after the game ends')
  if (difficulty === 1) return options[Math.floor(random() * options.length)]
  let best = -Infinity
  let chosen = options[0]
  for (const move of options) {
    let score = strength(position, move)
    if (difficulty === 3) {
      const reply = advance(position, move)
      if (reply.ending) score = reply.ending.winner ? 100000 : 0
      else {
        const counter = Math.max(...reply.moves.map(m => strength(reply, m)))
        score -= counter
        if (reply.check) score += 8
      }
    }
    if (score > best) { chosen = move; best = score }
  }
  return chosen
}
