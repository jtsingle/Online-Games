import { directions, neighbor } from '../grid.ts'

// Each player has one shore. S = start, K = key, D = door, T = treasure.
export const islands = [
  [['######', 'S.KD.T', '######'], ['######', 'T.DK.S', '######']],
  [['.K##..', '#.DT.#', 'S.#...'], ['#T#K##', '..D..#', '.###S.']],
  [['#...#T', '.S...D', '#..#K#'], ['....#K', '##..S.', '.TD#.#']],
  [['..K.#T', 'S.#.D.', '....#.'], ['..D#S.', 'T#...K', '..#..#']],
  [['..S#..', '#.#D..', '#K..#T'], ['.#.S..', 'T#...#', 'D..#K#']],
  [['..K##.', 'S.##..', '#..D.T'], ['#..S..', '.D#...', 'T#K...']],
  [['.K#T#.', '.#....', 'S.D##.'], ['..#.K.', '.TD##.', '.#..S.']],
  [['#K..#T', '.##..D', '.S...#'], ['....D.', '...##S', '#T#K..']],
  [['..D.#T', '.S#.#.', 'K.#...'], ['#...S#', 'D...#K', 'T#....']],
  [['.K.#..', '.##D.T', '..S.#.'], ['K##SDT', '..#.#.', '....#.']],
  [['DS..##', 'T##...', '#K..#.'], ['.#....', '...##S', 'K#.DT#']],
  [['...SD.', '##.#..', 'K..#.T'], ['TD...#', '##..#K', 'S.....']],
].map(pair => pair.map(rows => rows.join('')))

export function landing(shores: string[]) {
  return { positions: shores.map(shore => shore.indexOf('S')), keys: [false, false], turn: 0, moves: 0 }
}

type Team = ReturnType<typeof landing>

export function nearby(shore: string, at: number, open: boolean) {
  return directions.map(d => neighbor(at, 6, d)).filter(i =>
    i >= 0 && i < shore.length && shore[i] !== '#' && (open || shore[i] !== 'D'))
}

export function guide(shores: string[], team: Team) {
  const open = team.keys.every(Boolean)
  const shore = shores[team.turn]
  const start = team.positions[team.turn]
  const goal = shore.indexOf(open ? 'T' : 'K')
  const queue = new Set([goal])
  for (const at of queue) {
    for (const next of nearby(shore, at, open)) {
      if (next === start) return at
      queue.add(next)
    }
  }
  throw new Error('No path to the next treasure objective')
}

export function explore(shores: string[], team: Team, target: number) {
  const { turn, moves } = team
  const positions = [...team.positions]
  const keys = [...team.keys]
  if (!nearby(shores[turn], positions[turn], keys.every(Boolean)).includes(target)) {
    throw new Error('Choose an open square next to your explorer')
  }
  positions[turn] = target
  if (shores[turn][target] === 'K') keys[turn] = true
  const stars = positions.map((at, side) => shores[side][at] === 'T')
  const waiting = keys.every(Boolean) ? stars : keys
  const other = 1 - turn
  return {
    team: { positions, keys, moves: moves + 1, turn: waiting[other] ? turn : other },
    done: stars.every(Boolean),
  }
}
