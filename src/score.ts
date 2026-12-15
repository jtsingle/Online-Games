type Tone = { start: number; length: number; frequency: number; volume: number }

export const fallbackTracks = 4
export const cues = {
  tap: [580, 760], step: [330], flip: [380, 565], pop: [525, 830, 1046],
  bump: [285, 215], jump: [392, 523, 784], bounce: [415, 660], star: [659, 988, 1319],
  match: [523, 659, 784], end: [440, 392, 330, 294], win: [523, 659, 784, 1046, 988, 1319],
  horn: [330, 415, 330, 415], spray: [800, 930, 710, 850], bolt: [280, 420, 560],
  engine: [130, 151, 174, 196, 220], flag: [523, 784, 1046], bell: [659, 988, 784, 1046],
  tootDo: [262, 524], tootMi: [330, 660], tootSol: [392, 784], tootHigh: [523, 1046],
  boost: [165, 220, 294, 392, 523, 698], hitch: [175, 330, 392], chime: [784, 988, 1175],
}
const phrases = [
  [0, 4, 7, 9, 7, 4, 2, null, 0, 2, 4, 7, 9, null, 7, 4],
  [7, null, 4, 7, 9, 7, 4, 2, 0, null, 2, 4, 2, null, 0, null],
  [4, 2, 0, 7, null, 4, 2, null, 5, 4, 2, 7, 4, null, 0, null],
]

export function effect(cue: keyof typeof cues) {
  const step = ['win', 'end', 'match'].includes(cue) || cue.startsWith('toot') ? .105 : .038
  const volume = cue === 'tap' || cue === 'step' ? .06 : .15
  const notes = cues[cue].map((frequency, i) => ({ frequency, volume, start: i * step, length: step * 2.3 }))
  return { notes, duration: step * (notes.length + 2) }
}

export function melody(theme: number) {
  const root = [261.63, 293.66, 329.63, 246.94][theme % 4]
  const beat = .26 + (theme % 5) * .024
  const notes: Tone[] = []
  for (let i = 0; i < 48; i++) {
    const phrase = phrases[(theme + Math.floor(i / 16)) % phrases.length]
    const interval = phrase[i % 16]
    if (interval !== null) notes.push({ start: i * beat, length: beat * 1.8, frequency: root * 2 ** (interval / 12), volume: .16 })
    if (i % 4 === 0) {
      const bass = [0, 5, 7, 0][(i / 4) % 4]
      notes.push({ start: i * beat, length: beat * 3.6, frequency: root / 2 * 2 ** (bass / 12), volume: .1 })
    }
  }
  return { notes, duration: 48 * beat }
}
