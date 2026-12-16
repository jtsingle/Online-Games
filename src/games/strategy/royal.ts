import { Chess, SQUARES } from 'chess.js'
import { ai } from 'js-chess-engine'
import { armyMoves, inCheck, moveArmy, startingArmy } from './xiangqi.ts'
import { chooseClose, type Candidate } from './choice.ts'
import { armyChoice } from './armySearch.ts'

export type Move = { from: number; to: number; promotion?: string; after?: string; san?: string }
export type Ending = { winner: number; reason: string }
export type Position = {
  kind: 'chess' | 'xiangqi'
  cells: string[]
  side: number
  moves: Move[]
  check: boolean
  key: string
  fen?: string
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
  const notation = game.fen()
  return { kind: 'chess', side, cells, moves, check, key: notation.split(' ').slice(0, 4).join(' '), fen: notation, ending }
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

export type PastPosition = Pick<Position, 'key' | 'side' | 'check'>

export function repeated(history: PastPosition[], next: Position): Ending | undefined {
  const occurrences = history.filter(position => position.key === next.key)
  if (occurrences.length < 2) return
  if (next.kind === 'xiangqi') {
    const cycle = history.slice(history.indexOf(occurrences[occurrences.length - 2]) + 1).concat(next)
    const checkers = [1, 2].filter(side => cycle.every(position => position.side === side || position.check))
    if (checkers.length === 1) return { winner: 3 - checkers[0], reason: 'Perpetual check' }
  }
  return { winner: 0, reason: 'Threefold repetition' }
}

const openings: Record<string, string[]> = {
  e4: ['e5', 'c5', 'e6', 'c6'],
  d4: ['d5', 'Nf6', 'e6'],
  c4: ['e5', 'c5', 'Nf6'],
  Nf3: ['d5', 'Nf6', 'c5'],
  g3: ['d5', 'e5', 'Nf6'],
  b3: ['e5', 'd5', 'Nf6'],
  'e4 e5 Nf3': ['Nc6', 'Nf6', 'd6'],
  'e4 e5 Bc4': ['Nf6', 'Bc5', 'Nc6'],
  'e4 c5 Nf3': ['d6', 'Nc6', 'e6'],
  'e4 e6 d4': ['d5'],
  'e4 c6 d4': ['d5'],
  'd4 d5 c4': ['e6', 'c6', 'dxc4'],
  'd4 Nf6 c4': ['e6', 'g6', 'c5'],
  'e4 e5 Nf3 Nc6 Bc4': ['Bc5', 'Nf6'],
  'e4 e5 Nf3 Nc6 Bb5': ['a6', 'Nf6'],
  'e4 c5 Nf3 d6 d4': ['cxd4'],
  'e4 c5 Nf3 Nc6 d4': ['cxd4'],
}

function firstReplies(position: Position) {
  if (position.side !== 2 || position.check) return []
  if (position.kind === 'chess') {
    if (!position.fen) return []
    const turn = Number(position.fen.split(' ')[5])
    if (turn > 3) return []
    for (const [line, replies] of Object.entries(openings)) {
      const moves = line.split(' ')
      if (moves.length !== turn * 2 - 1) continue
      const game = new Chess()
      for (const move of moves) game.move(move)
      if (game.fen() === position.fen) return position.moves.filter(m => m.san && replies.includes(m.san))
    }
    return []
  }
  if (position.cells[67] !== 'C') return []
  const changed = position.cells.flatMap((piece, at) => piece === startingArmy[at] ? [] : [at])
  if (changed.length !== 2 || ![64, 70].some(i => changed.includes(i) && !position.cells[i])) return []
  return position.moves.filter(m => (m.from === 1 && m.to === 20) || (m.from === 7 && m.to === 24) ||
    ((m.from === 19 || m.from === 25) && m.to === 22))
}

function chessChoice(position: Position, level: number, random: () => number, past: PastPosition[]) {
  if (!position.fen) throw new Error('Missing chess position')
  const analysis = ai(position.fen, {
    level, play: false, analysis: true, randomness: 0, ttSizeMB: 2,
    depth: { base: level + 1, extended: 0, check: false, quiescence: [0, 0, 2, 3][level] },
  }).analysis
  if (!analysis) throw new Error('Missing engine analysis')
  const ranked: Candidate<Move>[] = []
  for (const option of analysis) {
    // Only accept moves from the same legal list that drives the board.
    const move = position.moves.find(m =>
      option.move[SQUARES[m.from].toUpperCase()] === SQUARES[m.to].toUpperCase() &&
      (!m.promotion || m.promotion === 'q'))
    if (!move) continue
    const next = advance(position, move)
    const end = next.ending ?? repeated(past, next)
    let score = option.score
    if (end) score = end.winner ? 1000000 : 0
    else if (next.moves.some(m => m.san?.endsWith('#'))) score = -1000000
    else if (past.some(p => p.key === next.key)) score -= 45
    ranked.push({ move, score })
  }
  return chooseClose(ranked, [0, 115, 30, 6][level], [0, 6, 3, 2][level], random)
}

export function royalChoice(position: Position, difficulty: number, random = Math.random, past: PastPosition[] = []) {
  if (position.ending || !position.moves.length) throw new Error('Cannot move after the game ends')
  const mate = position.moves.find(m => m.san?.endsWith('#'))
  if (mate) return mate
  const replies = firstReplies(position)
  if (replies.length) return replies[Math.floor(random() * replies.length)]
  if (position.kind === 'chess') return chessChoice(position, difficulty, random, past)
  const candidates = position.moves.map(move => {
    const next = advance(position, move)
    next.ending ??= repeated(past, next)
    return { move, next, seen: past.some(p => p.key === next.key) }
  })
  return armyChoice(candidates, difficulty, random)
}
