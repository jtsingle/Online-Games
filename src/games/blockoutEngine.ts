export const blockField = { width: 320, height: 376, paddleY: 350, radius: 6 }

export type Block = {
  x: number
  y: number
  width: number
  height: number
  depth: number
  band: number
  hits: number
  star?: boolean
}

export type BlockoutGame = {
  blocks: Block[]
  paddle: number
  wide: number
  lives: number
  score: number
  mode: number
  speed: number
  ball: { x: number; y: number; vx: number; vy: number }
  status: 'ready' | 'moving' | 'won' | 'lost'
  drops: { x: number; y: number }[]
}

export const blockNames = [
  'Rainbow Steps', 'Sunny Wall', 'Pyramid', 'Clover', 'Wave',
  'Castle Gate', 'Moon', 'Rocket', 'Diamond', 'Bridge',
  'Flower', 'Crown', 'Space Kite', 'Fruit Tree', 'Snowflake',
  'Sailboat', 'Mountain', 'Lantern', 'Butterfly', 'Trophy',
  'Rainbow Road', 'Island', 'Crystal', 'Party Tower',
]

export function paddleWidth(state: BlockoutGame) {
  return (state.mode ? 76 : 108) + (state.wide > 0 ? 42 : 0)
}

export function newBlockout(level: number, mode: number): BlockoutGame {
  const normalized = Math.min(24, Math.max(1, level))
  const world = Math.floor((normalized - 1) / 6)
  const layout = (normalized - 1) % 6
  const cols = 7 + (world >= 2 ? 1 : 0)
  const rows = 4 + world
  const gap = 4
  const width = (blockField.width - 20 - gap * (cols - 1)) / cols
  const height = 16
  const blocks: Block[] = []

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const distance = Math.abs(col - (cols - 1) / 2)
      if (
        (layout === 1 && row === 1 && col % 2 === 0) ||
        (layout === 2 && row + distance > rows) ||
        (layout === 3 && (row + col) % 4 === 1) ||
        (layout === 4 && distance < 1.4 && row > 0 && row < rows - 1) ||
        (layout === 5 && (row + col) % 5 === 2)
      ) continue
      const k = row * cols + col + normalized
      blocks.push({
        x: 10 + col * (width + gap),
        y: 28 + row * 20,
        width,
        height,
        depth: 5 + (row % 3),
        band: (row + world + (layout % 2 ? col : 0)) % 5,
        hits: world > 0 && k % (world === 3 ? 5 : 7) === 0 ? 2 : 1,
        star: k % 11 === 0,
      })
    }
  }

  return {
    blocks,
    drops: [],
    paddle: 160,
    wide: 0,
    lives: mode ? 3 : 5,
    score: 0,
    mode,
    speed: mode ? Math.min(315, 185 + normalized * 4) : Math.min(220, 150 + normalized * 3),
    ball: { x: 160, y: blockField.paddleY - blockField.radius - 1, vx: 0, vy: 0 },
    status: 'ready',
  }
}

export function serveBlockout(state: BlockoutGame): BlockoutGame {
  if (state.status !== 'ready') return state
  return {
    ...state,
    status: 'moving',
    ball: { ...state.ball, vx: state.speed * (state.paddle > 160 ? -.38 : .38), vy: -state.speed * .94 },
  }
}

export function tickBlockout(state: BlockoutGame, elapsed: number, target: number) {
  const { width, height, radius: r, paddleY } = blockField
  const ball = { ...state.ball }
  const next = { ...state, ball, wide: Math.max(0, state.wide - elapsed) }
  const half = paddleWidth(next) / 2
  next.paddle = Math.max(half, Math.min(width - half, target))
  let cue: 'pop' | 'bounce' | 'star' | 'bump' | undefined

  if (state.status !== 'moving') {
    if (state.status === 'ready') ball.x = next.paddle
    return { next, cue }
  }

  next.drops = []
  for (const drop of state.drops) {
    const y = drop.y + elapsed * 92
    if (Math.abs(drop.x - next.paddle) < half + 8 && Math.abs(y - paddleY) < 12) {
      next.wide = 10
      next.score += 25
      cue = 'star'
    } else if (y < height + 10) {
      next.drops.push({ ...drop, y })
    }
  }

  const steps = Math.max(1, Math.ceil(elapsed * next.speed / (r / 2)))
  for (let i = 0; i < steps; i++) {
    const oldY = ball.y
    ball.x += ball.vx * elapsed / steps
    ball.y += ball.vy * elapsed / steps

    if (ball.x < r || ball.x > width - r) {
      ball.x = Math.max(r, Math.min(width - r, ball.x))
      ball.vx *= -1
      cue ??= 'bounce'
    }
    if (ball.y < r) {
      ball.y = r
      ball.vy = Math.abs(ball.vy)
      cue ??= 'bounce'
    }
    if (oldY + r <= paddleY && ball.y + r >= paddleY && Math.abs(ball.x - next.paddle) < half + r) {
      const aim = (ball.x - next.paddle) / half
      const angle = Math.min(1.05, Math.max(.16, Math.abs(aim) * 1.02)) * (Math.sign(aim) || Math.sign(ball.vx) || 1)
      ball.vx = Math.sin(angle) * next.speed
      ball.vy = -Math.cos(angle) * next.speed
      ball.y = paddleY - r
      cue ??= 'bounce'
    }
    if (ball.y > height + r) {
      next.lives--
      next.status = next.lives ? 'ready' : 'lost'
      next.ball = { x: next.paddle, y: paddleY - r - 1, vx: 0, vy: 0 }
      next.drops = []
      cue = 'bump'
      break
    }

    const hit = next.blocks.find(b =>
      ball.x + r > b.x && ball.x - r < b.x + b.width &&
      ball.y + r > b.y && ball.y - r < b.y + b.height + b.depth * .16
    )
    if (!hit) continue

    if (oldY + r <= hit.y || oldY - r >= hit.y + hit.height) ball.vy *= -1
    else ball.vx *= -1

    if (hit.hits > 1) {
      next.blocks = next.blocks.map(b => b === hit ? { ...b, hits: b.hits - 1 } : b)
    } else {
      next.blocks = next.blocks.filter(b => b !== hit)
      if (hit.star) next.drops.push({ x: hit.x + hit.width / 2, y: hit.y + 8 })
    }
    next.score += 10
    cue = 'pop'
    if (!next.blocks.length) {
      next.status = 'won'
      break
    }
  }

  return { next, cue }
}
