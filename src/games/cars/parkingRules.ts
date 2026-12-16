import { directions, neighbor, range } from '../grid.ts'

type Option<State, Move> = { state: State; move: Move }

// Both parking games have reversible moves. Search from the current layout, not a fixed walkthrough.
function route<State, Move>(start: State, key: (state: State) => string,
  goal: (state: State) => boolean, options: (state: State) => Option<State, Move>[]) {
  const visited = new Set([key(start)])
  const queue: { state: State; path: Move[] }[] = [{ state: start, path: [] }]
  for (const { state, path } of queue) {
    if (goal(state)) return path
    for (const next of options(state)) {
      const id = key(next.state)
      if (visited.has(id)) continue
      visited.add(id)
      queue.push({ state: next.state, path: [...path, next.move] })
    }
  }
  throw new Error('Parking layout has no solution')
}

export type CarPose = { rear: number; direction: number }
export type Control = 'forward' | 'reverse' | 'left' | 'right'

function lesson(rear: number, direction: number, bay: number, facing: number, cones: number[]) {
  return { start: { rear, direction }, goal: { rear: bay, direction: facing }, cones }
}

export const lessons = [
  lesson(31, 0, 19, 0, [8, 15, 17, 21]),
  lesson(17, 2, 29, 3, [3, 10, 19, 26, 27]),
  lesson(9, 2, 4, 2, [13, 18, 20, 21, 24, 26]),
  lesson(14, 2, 28, 3, [3, 8, 21, 23, 30, 33, 35]),
  lesson(10, 0, 33, 3, [5, 9, 13, 14, 15, 23, 24, 30]),
  lesson(13, 1, 20, 0, [0, 3, 6, 9, 15, 18, 28, 31, 35]),
  lesson(21, 3, 2, 3, [0, 4, 5, 9, 12, 23, 25, 26, 33, 35]),
  lesson(7, 3, 21, 2, [4, 5, 14, 16, 19, 20, 22, 23, 26, 30, 33]),
  lesson(8, 2, 25, 2, [1, 2, 7, 12, 16, 21, 22, 24, 27, 29, 35]),
  lesson(27, 2, 1, 1, [3, 11, 12, 16, 17, 18, 19, 23, 24, 26, 29]),
  lesson(16, 2, 31, 0, [0, 1, 10, 12, 13, 18, 19, 23, 27, 28, 29]),
  lesson(21, 3, 19, 1, [0, 4, 14, 17, 22, 23, 24, 25, 33, 34, 35]),
]

type Lesson = ReturnType<typeof lesson>
const ahead = (at: number, heading: number) => neighbor(at, 6, directions[heading])
export const parked = (lot: Lesson, car: CarPose) => lot.goal.rear === car.rear && lot.goal.direction === car.direction

export function steering(lot: Lesson, car: CarPose): Option<CarPose, Control>[] {
  const { rear, direction } = car
  const nose = ahead(rear, direction)
  const clear = (cell: number) => cell >= 0 && !lot.cones.includes(cell)
  const available: Option<CarPose, Control>[] = []
  if (clear(ahead(nose, direction))) available.push({ move: 'forward', state: { rear: nose, direction } })
  const back = ahead(rear, (direction + 2) % 4)
  if (clear(back)) available.push({ move: 'reverse', state: { rear: back, direction } })
  for (const move of ['left', 'right'] as const) {
    const turn = (direction + (move === 'left' ? 3 : 1)) % 4
    // The nose sweeps through the outside corner as it pivots around the rear.
    if (clear(ahead(rear, turn)) && clear(ahead(nose, turn))) {
      available.push({ move, state: { rear, direction: turn } })
    }
  }
  return available
}

export function drivingRoute(lot: Lesson, start: CarPose) {
  return route(start, car => `${car.rear}:${car.direction}`, car => parked(lot, car), car => steering(lot, car))
}

// A is the player's car. Each row is six spaces wide, with the exit to the right of row three.
export const exitLots = [
  '...BB. ...... AA.... ..CC.. ...... .DD...',
  '...... ...B.. AA.B.. ...... .CC... ....DD',
  '...... ....B. AA..BD EE..CD ....C. ......',
  '..GGGD CCC.ED .AABE. ...BFH ....FH IIIJJ.',
  '...G.. EEEGF. AAIBF. DDIBJJ ..I..C .HH..C',
  '...C.. G..CEE GAA.B. ...HB. ...HD. .FF.D.',
  'FGG.H. F..BH. FAABH. .C.... IC.J.. IDDJEE',
  '.JHHFF .JC.B. AAC.B. .ECIIG .EKK.G .E.DDD',
  'CCDDDI .FFB.I AAKB.. .HKGGG JHE... J.E...',
  '..D..F ..DBGF AADBG. .....C EEE..C ......',
  '..D..F ..DBGF AADBG. .HH..C EEE..C ......',
  '..D..F ..DBGF AADBG. .HH..C EEE..C .II...',
]

export function vehicles(layout: string) {
  const map = [...layout.replaceAll(' ', '')]
  const ids = [...new Set(map)].filter(id => id !== '.').sort()
  return ids.map(id => {
    const slots = range(36).filter(i => map[i] === id)
    const step = slots[1] - slots[0]
    if (![1, 6].includes(step) || ![2, 3].includes(slots.length) ||
      !slots.every((cell, i) => cell === slots[0] + i * step)) throw new Error(`Invalid vehicle ${id}`)
    return { at: slots[0], step, length: slots.length }
  })
}

type Lot = ReturnType<typeof vehicles>
export type Slide = { car: number; by: number }
export const escaped = (cars: Lot) => cars[0].at === 16

export function slides(cars: Lot) {
  const full = Array<boolean>(36).fill(false)
  for (const car of cars) {
    for (let i = 0; i < car.length; i++) full[car.at + i * car.step] = true
  }
  const options: Option<Lot, Slide>[] = []
  for (const [car, vehicle] of cars.entries()) {
    const { step, at, length } = vehicle
    const axis = step === 1 ? at % 6 : Math.floor(at / 6)
    for (const sign of [-1, 1]) {
      for (let by = sign; axis + by >= 0 && axis + by + length <= 6; by += sign) {
        const leading = at + (by + (sign > 0 ? length - 1 : 0)) * step
        if (full[leading]) break
        const state = [...cars]
        state[car] = { ...vehicle, at: at + by * step }
        options.push({ state, move: { car, by } })
      }
    }
  }
  return options
}

export function exitRoute(cars: Lot) {
  return route(cars, state => state.map(v => String.fromCharCode(65 + v.at)).join(''), escaped, slides)
}
