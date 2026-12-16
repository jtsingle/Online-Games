import { royalChoice, type PastPosition, type Position } from './royal.ts'
import { stoneChoice } from './gomoku.ts'

export type TurnRequest =
  | { game: 'royal'; position: Position; past: PastPosition[]; mode: number }
  | { game: 'gomoku'; stones: number[]; side: number; mode: number }

self.onmessage = ({ data }: MessageEvent<TurnRequest>) => {
  if (data.game === 'gomoku') {
    self.postMessage(stoneChoice(data.stones, data.side, data.mode))
  } else {
    const move = royalChoice(data.position, data.mode, Math.random, data.past)
    self.postMessage(data.position.moves.indexOf(move))
  }
}
