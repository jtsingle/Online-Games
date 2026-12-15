import { seeded, shuffle } from '../grid.ts'

const classicSpots = [[90, 178], [155, 106], [216, 165], [278, 175], [141, 162], [213, 108], [67, 144], [251, 137]]
const extraSpots = [[66, 154], [123, 155], [180, 155], [237, 155], [294, 155], [140, 100], [198, 100], [92, 206], [256, 206]]
const splashes = [
  [0, 2, 4, 5, 6, 7], [1, 3, 4, 5, 7, 8], [0, 1, 3, 5, 6, 8], [0, 2, 3, 4, 6, 7],
  [0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 4, 6, 7, 8], [1, 2, 3, 4, 5, 6, 8], [0, 1, 3, 4, 5, 7, 8],
  [0, 1, 2, 3, 4, 5, 7, 8], [0, 1, 2, 3, 5, 6, 7, 8], [1, 2, 3, 4, 5, 6, 7, 8], [0, 1, 2, 3, 4, 5, 6, 7, 8],
]

export function washSpots(level: number) {
  if (level <= 8) return classicSpots.slice(0, 4 + Math.floor(level / 2))
  return splashes[level - 9].map(i => extraSpots[i])
}

const pictures = ['🍎', '🐻', '⚽', '🎈', '🧁', '🌻', '🍌', '🧸', '🥕', '🎁', '🦋', '🍓']
export const neighborhoods = [
  ['Bakery', '🥐🍞🥖🍩🍪🧁🥨🥯'],
  ['Orchard', '🍎🍐🍊🍋🍒🍇🍑🥝'],
  ['Pet shop', '🐶🐱🐹🐰🐠🐢🦜🐭'],
  ['Beach', '🐚🦀🐡⛵🐬🌴🐙🐠'],
  ['Music hall', '🎹🎸🎷🎻🎺🥁🎤🎧'],
  ['Market', '🥕🍅🥦🥑🌽🥔🥒🍆'],
  ['Camp', '⛺🌲🔥🌙🎒🧭🛶🌄'],
  ['Sports club', '⚽🏀🏈🎾🏐🏉🏓🥊'],
  ['Flower shop', '🌷🌻🌹🌼🌺🌸💐🌵'],
  ['Station', '🚗🚌🚲🚂🚜🚒🚕🚚'],
  ['Toy shop', '🧸🪁🪀🧩🎈🎨🎲🚀'],
  ['Party', '🎉🎁🎈🎂🎀🍭🎵🍿'],
]

export function deliveryOrder(level: number, turn: number) {
  const random = seeded(level * 9029 + turn * 97)
  const parcels = level <= 10 ? pictures : [...neighborhoods[level - 11][1]]
  const homes = shuffle(parcels, random).slice(0, Math.min(4, 2 + Math.floor(level / 4)))
  return { homes, item: homes[Math.floor(random() * homes.length)] }
}
