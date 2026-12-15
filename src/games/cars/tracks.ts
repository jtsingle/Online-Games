export function starLane(index: number, level: number) {
  const route = [0, 1, 2, 1, 0, 2, 0, 1, 2, 0, 2, 1]
  return route[(index + level - 1) % route.length]
}

export function roadCenter(y: number, distance: number) {
  return 180 + 26 * Math.sin((y - distance) / 114)
}

export function driveStep(y: number, dt: number, lane: number, target: number, mode: number, level: number) {
  const next = y + dt * (mode ? 148 + level * 7 : 91 + level * 3)
  if (next >= 244 && target === lane) return { y: 8, hit: true, missed: false }
  if (!mode) return { y: Math.min(251, next), hit: false, missed: false }
  if (next > 365) return { y: 8, hit: false, missed: true }
  return { y: next, hit: false, missed: false }
}

export function truckStep(distance: number, jump: number, dt: number, level: number, mode: number) {
  const speed = mode ? 174 + 5 * level : 125 + 3 * level
  const launch = speed * .52
  const air = jump > 0 ? Math.min(jump + dt, 1) : 0
  const height = Math.sin(air * Math.PI) * 106
  let next = distance - dt * speed
  if (!mode && distance >= launch && next <= launch && !air) next = launch
  const reached = distance > 0 && next <= 0
  const hit = reached && height >= 43
  const missed = reached && !hit
  return {
    distance: next < -135 ? 312 : next, jump: air === 1 ? 0 : air,
    height, hit, missed, waiting: next === launch,
  }
}
