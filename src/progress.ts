import { useRef, useState } from 'react'
import { z } from 'zod'
import type { Game, Outcome } from './model'

const options = z.object({
  muted: z.boolean(),
  music: z.boolean(), effects: z.boolean(),
  musicVolume: z.number().min(0).max(100),
  effectsVolume: z.number().min(0).max(100),
  calm: z.boolean(),
})
const stage = z.object({
  next: z.int().positive(),
  cleared: z.array(z.int().positive()),
  best: z.int().nonnegative(),
})
const schema = z.object({
  settings: options,
  favorites: z.array(z.string()),
  modes: z.record(z.string(), z.int().nonnegative()),
  stages: z.record(z.string(), stage),
})
export type Profile = z.infer<typeof schema>
export type Settings = Profile['settings']
export type PlayStatus = Pick<Profile, 'modes' | 'stages'>
const key = 'online-games:v1'

const statusSchema = schema.pick({ modes: true, stages: true }).strict()

export function readStatus(data: unknown, games: Game[]): PlayStatus {
  const result = statusSchema.parse(data)
  for (const [id, mode] of Object.entries(result.modes)) {
    if (!games.find(game => game.id === id)?.modes[mode]) throw new Error('Unknown play mode')
  }
  for (const [key, stage] of Object.entries(result.stages)) {
    const [id, index] = key.split(':')
    const levels = games.find(game => game.id === id)?.modes[Number(index)]?.levels
    if (!levels || key !== `${id}:${Number(index)}` || stage.next > levels ||
        stage.cleared.some(level => level > levels) || new Set(stage.cleared).size !== stage.cleared.length) {
      throw new Error('Invalid stage progress')
    }
  }
  return result
}

function nextLevel(level: number, total: number, cleared: Set<number>) {
  for (let offset = 1; offset <= total; offset++) {
    const candidate = ((level - 1 + offset) % total) + 1
    if (!cleared.has(candidate)) return candidate
  }
  return level
}

// Merge only the modes played on this device, never a stale copy of the entire account.
export function mergeStatus(remote: PlayStatus, changes: PlayStatus, games: Game[]): PlayStatus {
  const stages = { ...remote.stages }
  for (const [key, edit] of Object.entries(changes.stages)) {
    const stored = stages[key]
    if (!stored) { stages[key] = edit; continue }
    const cleared = new Set([...stored.cleared, ...edit.cleared])
    let next = edit.next
    if (stored.cleared.includes(next) && !edit.cleared.includes(next)) {
      const [id, mode] = key.split(':')
      const game = games.find(game => game.id === id)
      if (!game) throw new Error('Unknown game')
      next = nextLevel(next, game.modes[Number(mode)].levels, cleared)
    }
    stages[key] = { next, cleared: [...cleared], best: Math.max(stored.best, edit.best) }
  }
  return { modes: { ...remote.modes, ...changes.modes }, stages }
}

function loadProfile() {
  const profile: Profile = {
    settings: { muted: false, music: true, effects: true, musicVolume: 32, effectsVolume: 64,
      calm: matchMedia('(prefers-reduced-motion: reduce)').matches },
    favorites: [], modes: {}, stages: {},
  }
  try {
    const text = localStorage.getItem(key)
    if (!text) return { profile, warning: '' }
    const saved = schema.parse(JSON.parse(text))
    // These pairs of modes now have identical rules. Keep both sets of wins and the most recent level.
    for (const id of ['school', 'park', 'tow', 'treasure', 'pairs']) {
      const first = saved.stages[`${id}:0`]
      const second = saved.stages[`${id}:1`]
      if (second) {
        saved.stages[`${id}:0`] = {
          next: saved.modes[id] === 1 || !first ? second.next : first.next,
          best: Math.max(first?.best ?? 0, second.best),
          cleared: [...new Set([...(first?.cleared ?? []), ...second.cleared])],
        }
        delete saved.stages[`${id}:1`]
      }
      if (saved.modes[id] === 1) saved.modes[id] = 0
    }
    return { profile: saved, warning: '' }
  } catch (error) {
    console.error('Unable to load local progress:', error)
    return { profile, warning: 'Could not read saved progress. You can still play without saving.' }
  }
}

export function useProfile() {
  const [state, setState] = useState(loadProfile)
  const current = useRef(state)
  function update(change: (profile: Profile) => Profile) {
    const profile = change(current.current.profile)
    let warning = current.current.warning
    if (!warning) {
      try {
        localStorage.setItem(key, JSON.stringify(profile))
      } catch (error) {
        console.error('Unable to save local progress:', error)
        warning = 'Saving is unavailable. Progress will last until you close this page.'
      }
    }
    current.current = { profile, warning }
    setState(current.current)
  }
  return { ...state, update }
}

export function currentMode(profile: Profile, game: Game) {
  const mode = profile.modes[game.id]
  return game.modes[mode] ? mode : 0
}

export function progress(profile: PlayStatus, game: Game, mode: number) {
  const entry = profile.stages[`${game.id}:${mode}`] ?? { next: 1, cleared: [], best: 0 }
  const { levels, newFrom } = game.modes[mode]
  // A completed campaign used to leave the last replayed level as the next one.
  if (newFrom && entry.next < newFrom && entry.cleared.length === newFrom - 1 &&
    entry.cleared.every(level => level < newFrom)) {
    return { ...entry, next: newFrom }
  }
  return { ...entry, next: Math.min(entry.next, levels) }
}

export function record<T extends PlayStatus>(profile: T, game: Game, mode: number, level: number, outcome?: Outcome): T {
  const previous = progress(profile, game, mode)
  const cleared = new Set(previous.cleared)
  if (outcome?.cleared) cleared.add(level)
  const total = game.modes[mode].levels
  const next = outcome?.cleared ? nextLevel(level, total, cleared) : level
  const best = Math.max(previous.best, outcome?.score ?? 0)
  return {
    ...profile,
    modes: { ...profile.modes, [game.id]: mode },
    stages: { ...profile.stages, [`${game.id}:${mode}`]: { next, best, cleared: [...cleared] } },
  }
}
