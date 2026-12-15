const scenicRoutes = [
  '0121012102', '2101200101', '1012210021', '0201210012',
  '1122001201', '2012012110', '0102021122', '1201002210',
  '0022102121', '2120021010', '1001220120', '0212102012',
]

export function starLane(index: number, level: number) {
  if (level > 12) {
    const route = scenicRoutes[level - 13]
    return Number(route[index % route.length])
  }
  const route = [0, 1, 2, 1, 0, 2, 0, 1, 2, 0, 2, 1]
  return route[(index + level - 1) % route.length]
}

export function roadCenter(y: number, distance: number, level = 1) {
  if (level > 12) {
    const bend = (y - distance) / (86 + (level % 4) * 12)
    return 180 + 24 * Math.sin(bend) + 9 * Math.cos(2 * bend + level)
  }
  return 180 + 26 * Math.sin((y - distance) / 114)
}

export function driveStep(y: number, dt: number, lane: number, target: number, mode: number, level: number) {
  const pace = Math.min(16, level)
  const next = y + dt * (mode ? 148 + pace * 7 : 91 + pace * 3)
  if (next >= 244 && target === lane) return { y: 8, hit: true, missed: false }
  if (!mode) return { y: Math.min(251, next), hit: false, missed: false }
  if (next > 365) return { y: 8, hit: false, missed: true }
  return { y: next, hit: false, missed: false }
}

export function ramp(level: number, index: number) {
  if (level <= 12) return { height: 43, spacing: 312, pace: level }
  return {
    height: 43 + ((level + index * 3) % 5) * 10,
    spacing: 300 + ((level * 3 + index) % 5) * 24,
    pace: 10 + ((level + index * 2) % 7),
  }
}

export function truckStep(distance: number, jump: number, dt: number, level: number, mode: number, index = 0) {
  const hill = ramp(level, index)
  const speed = mode ? 174 + 5 * hill.pace : 125 + 3 * hill.pace
  const launch = speed * .52
  const air = jump > 0 ? Math.min(jump + dt, 1) : 0
  const height = Math.sin(air * Math.PI) * 106
  let next = distance - dt * speed
  if (!mode && distance >= launch && next <= launch && !air) next = launch
  const reached = distance > 0 && next <= 0
  const hit = reached && height >= hill.height
  const missed = reached && !hit
  return {
    distance: next < -135 ? hill.spacing : next, jump: air === 1 ? 0 : air,
    height, hit, missed, waiting: next === launch,
  }
}
