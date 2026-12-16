export const court = { width: 320, height: 400, inset: 46, radius: 9 }

export function serveBall(mode: number, round: number) {
  const speed = mode ? 1.32 : 1
  return {
    x: court.width / 2, y: court.height / 2,
    vx: (round % 2 ? -96 : 96) * speed, vy: (round % 2 ? 166 : -166) * speed,
  }
}

export function rally(ball: ReturnType<typeof serveBall>, centers: number[], paddle: number, dt: number) {
  const { width, height, inset, radius } = court
  let { x, y, vx, vy } = ball
  x += vx * dt
  y += vy * dt
  let bounced = false
  if (x <= radius || x >= width - radius) {
    x = x <= radius ? 2 * radius - x : 2 * (width - radius) - x
    vx = -vx
    bounced = true
  }
  const up = vy < 0
  const edge = up ? inset + radius : height - inset - radius
  const crosses = up ? ball.y > edge && y <= edge : ball.y < edge && y >= edge
  const offset = x - centers[up ? 1 : 0]
  if (crosses && Math.abs(offset) <= paddle / 2 + radius) {
    const angle = Math.max(-1.02, Math.min(1.02, offset / (paddle / 2)))
    const speed = Math.min(355, Math.hypot(vx, vy) * 1.04)
    vx = Math.sin(angle) * speed
    vy = Math.cos(angle) * speed * (up ? 1 : -1)
    y = edge
    bounced = true
  }
  return { ball: { x, y, vx, vy }, bounced, point: y < -radius ? 1 : y > height + radius ? 2 : 0 }
}
