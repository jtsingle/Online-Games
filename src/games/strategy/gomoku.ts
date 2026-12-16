import { boardLines, winningLine } from '../duels.ts'
import { chooseClose, type Candidate } from './choice.ts'

export const size = 15
const fives = boardLines(size, size, 5)
const sixes = boardLines(size, size, 6)
export const fiveInARow = (stones: number[]) => winningLine(stones, fives)

const win = 1000000
const fork = 50000
const forcing = 3000

function potential(stones: number[], player: number) {
  const score = new Int32Array(stones.length)
  const threat = new Int16Array(stones.length)
  const open = new Int32Array(stones.length)
  const gaps: number[] = []
  for (const line of fives) {
    gaps.length = 0
    let blocked = false
    for (const i of line) {
      if (!stones[i]) gaps.push(i)
      else if (stones[i] !== player) { blocked = true; break }
    }
    if (blocked || gaps.length === 5) continue
    if (gaps.length === 1) score[gaps[0]] += win
    else if (gaps.length === 2) {
      // Two windows may need the same blocking move. Only distinct replies make a fork.
      for (let n = 0; n < 2; n++) {
        const i = gaps[n], reply = gaps[1 - n] + 1
        score[i] += threat[i] && threat[i] !== reply ? fork : forcing
        threat[i] = reply
      }
    } else {
      for (const i of gaps) score[i] += gaps.length === 3 ? 38 : 4
    }
  }
  // A live three can become a four with both ends free. Count each axis once.
  for (const line of sixes) {
    if (stones[line[0]] || stones[line[5]]) continue
    let count = 0
    for (let n = 1; n <= 4; n++) {
      const piece = stones[line[n]]
      if (piece && piece !== player) { count = -1; break }
      if (piece) count++
    }
    if (count !== 2) continue
    const axis = 1 << (line[1] - line[0])
    for (let n = 1; n <= 4; n++) {
      const i = line[n]
      if (stones[i] || (open[i] & axis)) continue
      score[i] += open[i] ? 2100 : 400
      open[i] |= axis
    }
  }
  return score
}

function inspect(stones: number[], side: number) {
  const attack = potential(stones, side)
  const defend = potential(stones, 3 - side)
  const choices: Candidate<number>[] = []
  const wins: number[] = [], blocks: number[] = [], forks: number[] = []
  let mine = 0, theirs = 0
  for (let i = 0; i < stones.length; i++) {
    if (stones[i]) continue
    if (attack[i] >= win) wins.push(i)
    if (defend[i] >= win) blocks.push(i)
    if (attack[i] >= fork) forks.push(i)
    mine = Math.max(mine, attack[i])
    theirs = Math.max(theirs, defend[i])
    choices.push({ move: i, score: attack[i] + .94 * defend[i] })
  }
  choices.sort((a, b) => b.score - a.score)
  return { choices, wins, blocks, forks, value: mine * 1.15 - theirs }
}

function search(stones: number[], side: number, depth: number, ply: number, alpha: number, beta: number): number {
  const node = inspect(stones, side)
  if (node.wins.length) return win - ply
  if (node.blocks.length > 1) return -win + ply + 1
  if (!node.blocks.length && node.forks.length) return win - ply - 2
  if (!node.choices.length) return 0
  // Follow forced blocks beyond the normal horizon instead of evaluating mid-combination.
  if (depth <= 0 && (!node.blocks.length || depth <= -4)) return node.value
  const moves = node.blocks.length ? node.blocks : node.choices.slice(0, 8).map(choice => choice.move)
  let best = -Infinity
  for (const at of moves) {
    stones[at] = side
    const score = -search(stones, 3 - side, depth - 1, ply + 1, -beta, -alpha)
    stones[at] = 0
    best = Math.max(best, score)
    alpha = Math.max(alpha, score)
    if (alpha >= beta) break
  }
  return best
}

export function stoneChoice(stones: number[], side: number, difficulty: number, random = Math.random) {
  const count = stones.filter(Boolean).length
  const middle = Math.floor(stones.length / 2)
  if (!count) return middle
  if (count === 1 && stones[middle]) {
    const offsets = [-1, 1, -size, size, -size - 1, -size + 1, size - 1, size + 1]
    return middle + offsets[Math.floor(random() * offsets.length)]
  }
  const { choices, wins, blocks, forks } = inspect(stones, side)
  if (wins.length) return wins[0]
  if (blocks.length) return blocks[0]
  if (forks.length) return forks[0]
  if (difficulty === 1) return chooseClose(choices, 1000, 6, random)

  const depth = difficulty === 2 ? 2 : 4
  const margin = difficulty === 2 ? 48 : 8
  const ranked: Candidate<number>[] = []
  const board = [...stones]
  let best = -Infinity
  for (const { move } of choices.slice(0, 14)) {
    board[move] = side
    const score = -search(board, 3 - side, depth - 1, 1, -Infinity, margin - best + 1)
    board[move] = 0
    best = Math.max(best, score)
    ranked.push({ move, score })
  }
  return chooseClose(ranked, best > win / 2 ? 0 : margin, difficulty === 2 ? 4 : 2, random)
}
