import { range, seeded, shuffle } from './grid.ts'

export const wordThemes = [
  { theme: 'Pets', list: 'CAT DOG FISH BIRD MOUSE RABBIT TURTLE' },
  { theme: 'Sky', list: 'SUN MOON STAR CLOUD WIND COMET ROCKET' },
  { theme: 'Garden', list: 'BEE SEED LEAF ROSE TREE FLOWER SPROUT' },
  { theme: 'Colors', list: 'RED PINK BLUE GOLD GREEN ORANGE YELLOW' },
  { theme: 'Lunch', list: 'EGG PIE MILK BREAD SOUP CHEESE APPLE' },
  { theme: 'Ocean', list: 'SEA FIN WAVE BOAT CRAB WHALE DOLPHIN' },
  { theme: 'Music', list: 'SONG HUM DRUM HORN NOTE PIANO GUITAR' },
  { theme: 'Forest', list: 'FOX OWL DEER BEAR WOLF ACORN BADGER' },
  { theme: 'School', list: 'PEN BAG BOOK DESK READ PENCIL PAPER' },
  { theme: 'Travel', list: 'CAR BUS BIKE TRAIN SHIP PLANE BALLOON' },
  { theme: 'Winter', list: 'ICE HAT SNOW SLED BOOT SCARF MITTEN' },
  { theme: 'Fruit', list: 'FIG KIWI PEAR PLUM GRAPE MELON CHERRY' },
  { theme: 'Race day', list: 'CAR LAP PIT FLAG TRACK WHEEL FINISH' },
  { theme: 'At the farm', list: 'PIG COW HEN BARN SHEEP HORSE TRACTOR' },
  { theme: 'Camping', list: 'LOG MAP TENT LAKE TRAIL LANTERN CAMPING' },
  { theme: 'Space', list: 'SUN MARS MOON STAR EARTH PLANET SATURN' },
  { theme: 'On the beach', list: 'SAND SEA KITE SHELL TOWEL BUCKET SHOVEL' },
  { theme: 'Bakery', list: 'BUN PIE CAKE BREAD DOUGH COOKIE MUFFIN' },
  { theme: 'Dinosaurs', list: 'EGG DIG BONE TAIL CLAW FOSSIL RAPTOR' },
  { theme: 'In the rain', list: 'WET BOOT RAIN CLOUD STORM PUDDLE RAINBOW' },
  { theme: 'Playtime', list: 'TOY BALL DOLL BLOCK TRAIN PUZZLE MARBLE' },
  { theme: 'Sports', list: 'RUN BAT NET TEAM GOAL TENNIS SOCCER' },
  { theme: 'Around town', list: 'BUS ZOO PARK STORE BRIDGE SCHOOL LIBRARY' },
  { theme: 'Celebration', list: 'FUN HAT GIFT PARTY CANDLE RIBBON CONFETTI' },
]

export function line(from: number, to: number, size: number) {
  if (from < 0 || to < 0 || from >= size ** 2 || to >= size ** 2) return []
  const dx = to % size - from % size
  const dy = Math.floor(to / size) - Math.floor(from / size)
  if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return []
  return range(Math.max(Math.abs(dx), Math.abs(dy)) + 1)
    .map(i => from + i * (Math.sign(dx) + size * Math.sign(dy)))
}

export function wordBoard(mode: number, level: number) {
  const random = seeded(417 * level + mode * 713)
  const size = 6 + mode * 2
  const { theme, list } = wordThemes[level - 1]
  const words = list.split(' ').slice(0, 3 + mode * 2)
  const cells = Array<string>(size * size).fill('')
  const vectors = [[1, 0], [0, 1], [1, 1], [-1, 1], [-1, -1], [-1, 0], [0, -1], [1, -1]].slice(0, 2 ** (mode + 1))
  const paths: Record<string, number[]> = {}
  const longestFirst = [...words].sort((a, b) => b.length - a.length)
  function place(index: number): boolean {
    if (index === longestFirst.length) return true
    const word = longestFirst[index]
    for (const from of shuffle(range(size ** 2), random)) {
      for (const [dx, dy] of shuffle(vectors, random)) {
        const x = from % size + dx * (word.length - 1)
        const y = Math.floor(from / size) + dy * (word.length - 1)
        if (x < 0 || x >= size || y < 0 || y >= size) continue
        const path = line(from, x + size * y, size)
        if (path.some((cell, i) => cells[cell] && cells[cell] !== word[i])) continue
        const old = path.map(cell => cells[cell])
        path.forEach((cell, i) => { cells[cell] = word[i] })
        paths[word] = path
        if (place(index + 1)) return true
        path.forEach((cell, i) => { cells[cell] = old[i] })
      }
    }
    return false
  }
  if (!place(0)) throw new Error(`Word list does not fit: ${theme}`)
  const alphabet = [...new Set(words.join(''))]
  const letters = cells.map(char => char || alphabet[Math.floor(random() * alphabet.length)])
  return { words, letters, size, paths, theme }
}
