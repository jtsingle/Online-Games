import { boardLines, winningLine } from '../duels.ts'
import { range } from '../grid.ts'

export const size = 15
const lines = boardLines(size, size, 5)
export const fiveInARow = (stones: number[]) => winningLine(stones, lines)

function rate(stones: number[], side: number) {
  const weights = [1, 6, 45, 900, 1000000]
  const scores = stones.map(() => 0)
  for (const line of lines) {
    let own = 0, other = 0
    for (const i of line) {
      if (stones[i] === side) own++
      else if (stones[i]) other++
    }
    if (own && other) continue
    const value = own ? weights[own] : weights[other] * .86
    for (const i of line) if (!stones[i]) scores[i] += value
  }
  return scores
}

export function stoneChoice(stones: number[], side: number, difficulty: number, random = Math.random) {
  // Finish a line before considering defensive scores, even against a double threat.
  for (const line of lines) {
    if (line.filter(i => stones[i] === side).length !== 4) continue
    const empty = line.find(i => !stones[i])
    if (empty !== undefined) return empty
  }
  const scores = rate(stones, side)
  const available = range(stones.length).filter(i => !stones[i])
  if (!available.length) throw new Error('No intersections left')
  const middle = (size - 1) / 2
  const distance = (i: number) => Math.abs(i % size - middle) + Math.abs(Math.floor(i / size) - middle)
  available.sort((a, b) => scores[b] - scores[a] || distance(a) - distance(b))
  const best = available[0]
  if (difficulty === 1) return available[Math.floor(random() * Math.min(12, available.length))]
  if (difficulty === 2 || scores[best] >= 860000) return best
  let chosen = best, high = -Infinity
  for (const i of available.slice(0, 14)) {
    const next = [...stones]
    next[i] = side
    const replies = rate(next, 3 - side)
    const threats = replies.filter(score => score >= 860000).length
    // Two different winning intersections cannot both be blocked on the next turn.
    const score = scores[i] + (threats >= 2 ? 50000 : threats ? 1600 : 0)
      - Math.max(...replies.filter(value => value < 860000)) * .8
    if (score > high) { high = score; chosen = i }
  }
  return chosen
}
