import { range } from '../grid.ts'

// Upper case plays Red from the bottom of the board.
export const startingArmy = [
  'rheakaehr', '.........', '.c.....c.', 'p.p.p.p.p', '.........',
  '.........', 'P.P.P.P.P', '.C.....C.', '.........', 'RHEAKAEHR',
].join('').split('').map(piece => piece === '.' ? '' : piece)

export const characters: Record<string, string> = {
  R: '车', H: '马', E: '相', A: '仕', K: '帅', C: '炮', P: '兵',
  r: '車', h: '馬', e: '象', a: '士', k: '将', c: '砲', p: '卒',
}

export function owner(piece: string) {
  if (!piece) return 0
  return piece === piece.toUpperCase() ? 1 : 2
}

const straight = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const diagonal = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const leaps = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
const cells = range(90)

function offset(at: number, dx: number, dy: number) {
  const col = at % 9 + dx
  const row = Math.floor(at / 9) + dy
  return col < 0 || col >= 9 || row < 0 || row >= 10 ? -1 : row * 9 + col
}

function destinations(board: string[], from: number) {
  const side = owner(board[from])
  const type = board[from].toLowerCase()
  const targets: number[] = []
  const add = (to: number) => {
    if (to >= 0 && owner(board[to]) !== side) targets.push(to)
  }
  const crossed = (to: number) => side === 1 ? to < 45 : to >= 45
  switch (type) {
    case 'k':
    case 'a':
      for (const [dx, dy] of type === 'k' ? straight : diagonal) {
        const to = offset(from, dx, dy)
        if (to % 9 >= 3 && to % 9 <= 5 && (side === 1 ? to >= 63 : to < 27)) add(to)
      }
      break
    case 'e':
      for (const [dx, dy] of diagonal) {
        const to = offset(from, 2 * dx, 2 * dy)
        if (to >= 0 && !crossed(to) && !board[offset(from, dx, dy)]) add(to)
      }
      break
    case 'h':
      for (const [dx, dy] of leaps) {
        const leg = offset(from, Math.trunc(dx / 2), Math.trunc(dy / 2))
        if (leg >= 0 && !board[leg]) add(offset(from, dx, dy))
      }
      break
    case 'p':
      add(offset(from, 0, side === 1 ? -1 : 1))
      if (crossed(from)) {
        add(offset(from, 1, 0))
        add(offset(from, -1, 0))
      }
      break
    case 'c':
    case 'r':
      for (const [dx, dy] of straight) {
        let screen = false
        for (let to = offset(from, dx, dy); to >= 0; to = offset(to, dx, dy)) {
          if (!board[to]) {
            if (!screen) add(to)
          } else if (type === 'c' && !screen) {
            screen = true
          } else {
            add(to)
            break
          }
        }
      }
      break
  }
  return targets
}

export function moveArmy(board: string[], from: number, to: number) {
  const next = [...board]
  next[to] = board[from]
  next[from] = ''
  return next
}

export function inCheck(board: string[], side: number) {
  const king = board.indexOf(side === 1 ? 'K' : 'k')
  if (king < 0) throw new Error('A general is missing')
  // Two generals may never face each other down an unobstructed file.
  for (let i = king + (side === 1 ? -9 : 9); i >= 0 && i < 90; i += side === 1 ? -9 : 9) {
    if (!board[i]) continue
    if (board[i].toLowerCase() === 'k') return true
    break
  }
  return cells.some(i => owner(board[i]) === 3 - side && destinations(board, i).includes(king))
}

export function armyMoves(board: string[], side: number, tactical = false) {
  const moves: { from: number; to: number }[] = []
  let hasQuiet = false
  for (const from of cells) {
    if (owner(board[from]) !== side) continue
    for (const to of destinations(board, from)) {
      // A capture search needs one legal quiet move to distinguish a quiet position from stalemate.
      if (tactical && hasQuiet && !board[to]) continue
      if (board[to].toLowerCase() === 'k') continue
      if (inCheck(moveArmy(board, from, to), side)) continue
      if (!board[to]) hasQuiet = true
      moves.push({ from, to })
    }
  }
  return moves
}
