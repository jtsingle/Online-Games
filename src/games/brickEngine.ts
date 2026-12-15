import { range } from './grid.ts'

export const field = { width: 320, height: 376, paddleY: 350, radius: 6 }
export const brickPictures = [
  { name: 'Diamond', rows: ['....#....', '...###...', '..#####..', '.#######.', '#########', '.#######.', '..#####..', '...###...', '....#....'] },
  { name: 'Heart', rows: ['.###.###.', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'] },
  { name: 'Crown', rows: ['#...#...#', '##.###.##', '#########', '.#######.', '.#.#.#.#.', '.#######.'] },
  { name: 'Butterfly', rows: ['##.....##', '###.#.###', '#########', '..#####..', '.#######.', '###.#.###', '.#.....#.'] },
  { name: 'Rocket', rows: ['....#....', '...###...', '..#####..', '..##.##..', '..#####..', '.#######.', '.#.###.#.', '...#.#...'] },
  { name: 'Mountain', rows: ['......#..', '..#..###.', '.###.###.', '#########', '###.#####', '##.###.##', '#.###.###'] },
  { name: 'Sailboat', rows: ['....#....', '...###...', '..####...', '.######..', '....#....', '#########', '.#######.', '..#####..'] },
  { name: 'Castle', rows: ['#.#...#.#', '###.#.###', '#########', '#.#####.#', '####.####', '###...###', '###...###'] },
  { name: 'Racer', rows: ['...####..', '..##..##.', '.########', '#########', '#########', '.##...##.'] },
  { name: 'Sunrise', rows: ['#...#...#', '.#..#..#.', '...###...', '..#####..', '.#######.', '#########', '#.#.#.#.#'] },
  { name: 'Lantern', rows: ['...###...', '..#####..', '.#######.', '.#.#.#.#.', '.#######.', '..#####..', '...###...', '....#....'] },
  { name: 'Trophy', rows: ['..#####..', '#########', '#.#####.#', '#########', '..#####..', '...###...', '....#....', '..#####..', '.#######.'] },
]
type Power = 'star' | 'heart'
type Block = { x: number; y: number; width: number; band: number; hits: number; gift?: Power }
type Drop = { x: number; y: number; gift: Power }
export type BrickGame = {
  blocks: Block[]
  drops: Drop[]
  paddle: number
  wide: number
  mode: number
  lives: number
  score: number
  speed: number
  ball: { x: number; y: number; vx: number; vy: number }
  status: 'ready' | 'moving' | 'won' | 'lost'
}

export function newBricks(level: number, mode: number): BrickGame {
  const picture = brickPictures[level - 25]?.rows
  const world = Math.floor((level - 1) / 6)
  const layout = (level - 1) % 6
  const cols = picture ? picture[0].length : 6 + Math.floor(world / 2) + layout % 2
  const rows = picture ? picture.length : 3 + world + Math.ceil(layout / 2)
  const width = (field.width - 16) / cols - 4
  const blocks: Block[] = []
  for (const row of range(rows)) {
    for (const col of range(cols)) {
      const distance = Math.abs(col - (cols - 1) / 2)
      if (picture ? picture[row][col] !== '#' :
        (layout === 1 && row === 1 && col % 2) ||
        (layout === 2 && row + distance > rows) ||
        (layout === 3 && (row + col) % 4 === 1) ||
        (layout === 4 && distance < 1.6 && row > 0 && row < rows - 1) ||
        (layout === 5 && Math.floor(distance + row) % 3 === 2)) continue
      const k = row * cols + col + level
      const gift = k % 7 === 0 ? 'star' : k % 13 === 0 ? 'heart' : undefined
      blocks.push({
        x: 10 + col * (width + 4), y: 26 + row * 21, width,
        band: (row + world + (layout % 2 ? col : 0)) % 5,
        hits: world && k % (picture ? 4 : 6 - world) === 0 ? 2 : 1, gift,
      })
    }
  }
  return {
    blocks, drops: [], paddle: 160, mode, wide: 0, lives: mode ? 3 : 5, score: 0,
    speed: mode ? Math.min(336, 198 + 5 * level) : Math.min(226, 152 + 3 * level),
    ball: { x: 160, y: field.paddleY - field.radius - 1, vx: 0, vy: 0 }, status: 'ready',
  }
}

export function paddleWidth(state: BrickGame) {
  return (state.mode ? 78 : 108) + (state.wide > 0 ? 44 : 0)
}

export function serve(state: BrickGame): BrickGame {
  if (state.status !== 'ready') return state
  const angle = state.paddle > field.width / 2 ? -.38 : .38
  return {
    ...state, status: 'moving',
    ball: { ...state.ball, vx: state.speed * Math.sin(angle), vy: -state.speed * Math.cos(angle) },
  }
}

export function tickBricks(state: BrickGame, elapsed: number, target: number) {
  const { width, height, radius: r, paddleY } = field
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
    const y = drop.y + elapsed * 104
    if (Math.abs(drop.x - next.paddle) < half + 7 && Math.abs(y - paddleY) <= 10) {
      if (drop.gift === 'star') next.wide = 12
      else next.lives++
      next.score += 25
      cue = 'star'
    } else if (y < height + 10) next.drops.push({ ...drop, y })
  }
  // Never travel more than half a ball radius in a collision step.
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
    if (ball.y < r) { ball.y = r; ball.vy = Math.abs(ball.vy); cue ??= 'bounce' }
    if (oldY + r <= paddleY && ball.y + r >= paddleY && Math.abs(ball.x - next.paddle) < half + r) {
      const aim = (ball.x - next.paddle) / half
      const angle = Math.min(1.12, Math.max(.16, Math.abs(aim) * 1.06)) * (Math.sign(aim) || Math.sign(ball.vx) || 1)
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
    const hit = next.blocks.find(b => ball.x + r > b.x && ball.x - r < b.x + b.width && ball.y + r > b.y && ball.y - r < b.y + 17)
    if (!hit) continue
    if (oldY + r <= hit.y || oldY - r >= hit.y + 17) {
      ball.y = ball.vy > 0 ? hit.y - r : hit.y + 17 + r
      ball.vy *= -1
    } else {
      ball.x = ball.vx > 0 ? hit.x - r : hit.x + hit.width + r
      ball.vx *= -1
    }
    if (hit.hits > 1) next.blocks = next.blocks.map(b => b === hit ? { ...b, hits: b.hits - 1 } : b)
    else {
      next.blocks = next.blocks.filter(b => b !== hit)
      if (hit.gift) next.drops.push({ gift: hit.gift, x: hit.x + hit.width / 2, y: hit.y + 8 })
    }
    cue = 'pop'
    next.score += 10
    if (!next.blocks.length) { next.status = 'won'; break }
  }
  return { next, cue }
}
