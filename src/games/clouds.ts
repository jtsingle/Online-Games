import { seeded } from './grid.ts'

type Cloud = { id: number; x: number; y: number; width: number; gap: number; star: boolean }
export type Run = {
  mode: number
  level: number
  clouds: Cloud[]
  y: number
  vy: number
  jumps: number
  stars: number
  lives: number
  distance: number
  status: 'ready' | 'moving' | 'rescue' | 'won' | 'lost'
}

export const bunnyX = 76
export const goal = (level: number) => 4 + level
export const starX = (cloud: Cloud) => cloud.x - cloud.gap * .35

function extend(clouds: Cloud[], level: number, mode: number) {
  let last = clouds[clouds.length - 1]
  const difficulty = Math.min(12, level)
  while (last.x + last.width < 440) {
    const id = last.id + 1
    const random = seeded(id * 8347 + level * 901)
    const gap = (mode ? 54 : 32) + difficulty + Math.floor(random() * 18)
    const width = (mode ? 120 : 134) + Math.floor(random() * 24) - difficulty
    const y = level <= 12 ? 204 + Math.floor(random() * 36) :
      222 + Math.round(14 * Math.sin(id * (1 + level % 4) / 2 + level))
    last = { id, x: last.x + last.width + gap, y, width, gap, star: true }
    clouds.push(last)
  }
}

export function newRun(level: number, mode: number): Run {
  const clouds = [{ id: 0, x: -12, y: 228, width: bunnyX + 26, gap: 0, star: false }]
  extend(clouds, level, mode)
  return { mode, level, clouds, y: 228, vy: 0, jumps: 0, stars: 0, lives: mode ? 3 : Infinity, distance: 0, status: 'ready' }
}

export function jump(state: Run): Run {
  if (state.jumps >= 2 || state.status === 'lost' || state.status === 'won') return state
  return { ...state, status: 'moving', jumps: state.jumps + 1, vy: -324 }
}

export function tickRun(state: Run, dt: number): Run {
  if (state.status !== 'moving') return state
  const { mode, level } = state
  const difficulty = Math.min(12, level)
  const travel = (mode ? 125 + difficulty * 2.4 : 88 + difficulty * 3) * dt
  const clouds = state.clouds.filter(c => c.x + c.width > -8).map(c => ({ ...c, x: c.x - travel }))
  extend(clouds, level, mode)
  let { y, vy, jumps, stars } = state
  vy += dt * 630
  y += vy * dt
  if (y < 56) { vy = 0; y = 56 }
  for (const c of clouds) {
    if (bunnyX >= c.x - 8 && bunnyX <= c.x + c.width + 8 && state.y <= c.y && y >= c.y && vy >= 0) {
      y = c.y
      vy = 0
      jumps = 0
    }
    if (c.star && Math.abs(starX(c) - bunnyX) <= 33 && Math.abs(c.y - 80 - (y - 17)) < 36) {
      c.star = false
      stars++
    }
  }
  if (y > 352) {
    const lives = state.lives - 1
    const reset = newRun(level, mode)
    return { ...reset, stars, lives, status: lives ? 'rescue' : 'lost' }
  }
  return {
    ...state, clouds, y, vy, jumps, stars, distance: state.distance + travel,
    status: stars >= goal(level) ? 'won' : 'moving',
  }
}
