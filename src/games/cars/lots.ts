const layouts = [
  { size: 4, paths: [[12, 8, 4, 0], [15, 11, 7, 3]], trees: [5, 10] },
  { size: 4, paths: [[0, 1, 5, 9, 13], [14, 10, 6, 7, 3]], trees: [2, 8] },
  { size: 5, paths: [[20, 15, 10, 11, 6, 1], [22, 17, 12, 13, 8, 3], [24, 19, 14, 9, 4]], trees: [5, 16] },
  { size: 5, paths: [[0, 5, 10, 15, 16, 21], [2, 7, 6, 11, 12, 17, 18, 23], [4, 9, 8, 13, 14, 19, 24]], trees: [22, 3] },
  { size: 6, paths: [[0, 6, 12, 13, 19, 25, 24, 30], [2, 1, 7, 8, 14, 20, 26, 32], [33, 27, 21, 22, 16, 15, 9, 3], [5, 11, 17, 23, 29, 28, 34]], trees: [10, 18, 31] },
  { size: 6, paths: [[6, 0, 1, 2, 8, 14, 13, 12], [4, 3, 9, 15, 21, 20, 19, 25, 26, 32], [5, 11, 10, 16, 17, 23, 22, 28], [18, 24, 30, 31]], trees: [7, 27, 33, 35] },
]

const bonusLots = [
  { size: 5, paths: [[22,23,24,19,14,9,4], [8,3,2,1,6,5,10], [7,12,17,16,21,20]], trees: [0,11,13,15,18] },
  { size: 5, paths: [[17,22,21,20,15,10,5], [23,24,19,14,9,4,3,2], [12,11,6,1,0]], trees: [7,8,13,16,18] },
  { size: 5, paths: [[4,3,2,7,12], [1,0,5,10,11,16,21], [9,8,13,18,17,22]], trees: [6,14,15,19,20,23,24] },
  { size: 5, paths: [[5,10,15,20,21,22,23], [3,2,1,6,11,16], [12,17,18,19,14,9,4]], trees: [0,7,8,13,24] },
  { size: 5, paths: [[21,16,15,10,5,6,7,8], [24,23,22,17,12,11], [4,3,2,1,0]], trees: [9,13,14,18,19,20] },
  { size: 6, paths: [[22,16,15,9,8,2,1], [28,29,23,17,11,10,4,3], [12,13,19,20,26,27,33,34], [18,24,25,31,32]], trees: [0,5,6,7,14,21,30,35] },
  { size: 6, paths: [[22,21,27,26,32,31,30], [5,4,3,9,15,14,13,7], [17,23,29,35,34,33], [25,24,18,12,6,0,1,2]], trees: [8,10,11,16,19,20,28] },
  { size: 6, paths: [[21,15,14,13,7,1,2,3,4], [33,32,26,25,24,30], [20,19,18,12,6,0], [9,10,11,17,23,29,28]], trees: [5,8,16,22,27,31,34,35] },
  { size: 6, paths: [[10,9,15,21,27,26,32,31], [13,19,25,24,30], [18,12,6,0,1,2,8], [35,29,23,17,11,5,4,3]], trees: [7,14,16,20,22,28,33,34] },
  { size: 6, paths: [[31,25,24,18,12,6,7,8], [35,29,28,27,26,20,14], [11,5,4,3,2,1,0], [17,23,22,21,15,9]], trees: [10,13,16,19,30,32,33,34] },
  { size: 6, paths: [[2,1,0,6,12,18,19], [14,20,26,32,33,34,28,29,23], [13,7,8,9,10,11,5], [17,16,15,21,27]], trees: [3,4,22,24,25,30,31,35] },
  { size: 6, paths: [[14,13,19,18,24,30], [26,20,21,22,16,17,11,5,4], [12,6,0,1,2,3,9,15], [23,29,35,34,33,32]], trees: [7,8,10,25,27,28,31] },
]
export const lotCount = layouts.length * 2 + bonusLots.length

export function parkingLot(level: number) {
  if (level > layouts.length * 2) return bonusLots[level - layouts.length * 2 - 1]
  const { size, paths, trees } = layouts[Math.floor((level - 1) / 2)]
  function rotate(i: number) {
    return level % 2 ? i : (i % size) * size + size - Math.floor(i / size) - 1
  }
  return { size, paths: paths.map(route => route.map(rotate)), trees: trees.map(rotate) }
}

type Lot = ReturnType<typeof parkingLot>
export function emptyLot(lot: Lot) {
  return { travel: lot.paths.map(route => [route[0]]), active: 0, complete: false }
}

export function parkAt(lot: Lot, state: ReturnType<typeof emptyLot>, target: number, guided: boolean) {
  const { size, paths, trees } = lot
  const { active, travel } = state
  if (target < 0 || target >= size ** 2 || state.complete || trees.includes(target)) return state
  const selected = travel.findIndex(route => route[0] === target || route.at(-1) === target)
  if (selected !== -1) {
    if (travel[selected][0] === target && travel[selected].length > 1) {
      const copy = [...travel]
      copy[selected] = [target]
      return { ...state, travel: copy, active: selected }
    }
    if (paths[selected].at(-1) === target || selected === active) return state
    return { ...state, active: selected }
  }
  const route = travel[active]
  const from = route[route.length - 1]
  const delta = Math.abs(from % size - target % size) + Math.abs(Math.floor(from / size) - Math.floor(target / size))
  if (delta !== 1) return state
  const copy = [...travel]
  if (route.at(-2) === target) {
    copy[active] = route.slice(0, -1)
    return { ...state, travel: copy }
  }
  if (guided && paths[active][route.length] !== target) return state
  if (travel.some(path => path.includes(target))) return state
  if (paths.some((path, i) => i !== active && path.at(-1) === target)) return state
  copy[active] = [...route, target]
  if (paths[active].at(-1) !== target) return { ...state, travel: copy }
  const remaining = paths.findIndex((path, i) => path.at(-1) !== copy[i].at(-1))
  return { travel: copy, active: Math.max(0, remaining), complete: remaining < 0 }
}
