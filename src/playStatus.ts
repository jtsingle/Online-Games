import { z } from 'zod'

export type GameRules = { id: string; modes: { levels: number }[] }

const stage = z.strictObject({
  next: z.int().positive(),
  cleared: z.array(z.int().positive()),
  best: z.int().nonnegative(),
})
export const statusSchema = z.strictObject({
  modes: z.record(z.string().regex(/^[a-z][a-z0-9-]*$/), z.int().nonnegative()),
  stages: z.record(z.string().regex(/^[a-z][a-z0-9-]*:(0|[1-9]\d*)$/), stage),
})
export type PlayStatus = z.infer<typeof statusSchema>

function levelCount(key: string, games: GameRules[]) {
  const [id, index] = key.split(':')
  return games.find(game => game.id === id)?.modes[Number(index)]?.levels
}

export function readStatus(data: unknown, games: GameRules[]): PlayStatus {
  const result = statusSchema.parse(data)
  for (const [id, mode] of Object.entries(result.modes)) {
    if (!games.find(game => game.id === id)?.modes[mode]) throw new Error('Unknown play mode')
  }
  for (const [key, stage] of Object.entries(result.stages)) {
    const levels = levelCount(key, games)
    if (!levels || stage.next > levels || stage.cleared.length > levels ||
        stage.cleared.some(level => level > levels) || new Set(stage.cleared).size !== stage.cleared.length) {
      throw new Error('Invalid stage progress')
    }
  }
  return result
}

export function nextLevel(level: number, total: number, cleared: Set<number>) {
  for (let offset = 1; offset <= total; offset++) {
    const candidate = ((level - 1 + offset) % total) + 1
    if (!cleared.has(candidate)) return candidate
  }
  return level
}

// Only merge modes played on this device, never a stale copy of the entire account.
export function mergeStatus(remote: PlayStatus, changes: PlayStatus, games: GameRules[]): PlayStatus {
  const stages = { ...remote.stages }
  for (const [key, edit] of Object.entries(changes.stages)) {
    const stored = stages[key]
    if (!stored) { stages[key] = edit; continue }
    const cleared = new Set([...stored.cleared, ...edit.cleared])
    let next = edit.next
    if (stored.cleared.includes(next) && !edit.cleared.includes(next)) {
      const total = levelCount(key, games)
      if (!total) throw new Error('Unknown game mode')
      next = nextLevel(next, total, cleared)
    }
    stages[key] = { next, cleared: [...cleared], best: Math.max(stored.best, edit.best) }
  }
  return { modes: { ...remote.modes, ...changes.modes }, stages }
}
