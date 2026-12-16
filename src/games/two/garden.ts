import { range } from '../grid.ts'

// The bottom row runs left to right, then the top row runs right to left.
// Each row ends in its owner's basket, so a turn follows one circular path.
export function plantGarden(capture: boolean) {
  const width = capture ? 5 : 4
  const stones = capture ? 3 : 2
  const cups: number[] = range((width + 1) * 2).map(i => (i + 1) % (width + 1) ? stones : 0)
  return { cups, width, turn: 1, capture }
}

export type Garden = ReturnType<typeof plantGarden>

export function sow(garden: Garden, pit: number) {
  const { width, turn, capture } = garden
  const cups = [...garden.cups]
  const basket = turn * (width + 1) - 1
  const skip = (3 - turn) * (width + 1) - 1
  if (pit < basket - width || pit >= basket || !cups[pit]) throw new Error('Pick a full cup on your own row')

  const drops: { at: number; cups: number[] }[] = []
  let remaining = cups[pit], at = pit
  cups[pit] = 0
  while (remaining > 0) {
    at = (at + 1) % cups.length
    if (at === skip) continue
    cups[at]++
    remaining--
    drops.push({ at, cups: [...cups] })
  }

  let captured = 0
  const opposite = 2 * width - at
  if (capture && at >= basket - width && at < basket && cups[at] === 1 && cups[opposite] > 0) {
    captured = 1 + cups[opposite]
    cups[basket] += captured
    cups[at] = cups[opposite] = 0
  }

  const baskets = [width, 2 * width + 1]
  const done = baskets.some(end => !cups.slice(end - width, end).some(Boolean))
  if (done) {
    for (const end of baskets) {
      for (let i = end - width; i < end; i++) {
        cups[end] += cups[i]
        cups[i] = 0
      }
    }
  }
  const extra = !done && at === basket
  return { drops, captured, extra, done, next: { ...garden, cups, turn: done || extra ? turn : 3 - turn } }
}
