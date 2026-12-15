import { mkdir, writeFile } from 'node:fs/promises'
import { cues, effect, melody, fallbackTracks } from '../src/score.ts'

// Some WebKit builds support local WAV files but neither Web Audio nor blob playback.
function wave(notes, duration) {
  const rate = 22050
  const samples = Math.ceil(duration * rate)
  const bytes = new ArrayBuffer(44 + samples * 2)
  const header = new DataView(bytes)
  const text = (offset, value) =>
    [...value].forEach((char, i) => header.setUint8(offset + i, char.charCodeAt(0)))
  text(0, 'RIFF')
  header.setUint32(4, bytes.byteLength - 8, true)
  text(8, 'WAVEfmt ')
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true)
  header.setUint16(22, 1, true)
  header.setUint32(24, rate, true)
  header.setUint32(28, rate * 2, true)
  header.setUint16(32, 2, true)
  header.setUint16(34, 16, true)
  text(36, 'data')
  header.setUint32(40, samples * 2, true)
  for (const { start, length, frequency, volume } of notes) {
    const first = Math.round(start * rate)
    const last = Math.min(samples, first + Math.round(length * rate))
    for (let i = first; i < last; i++) {
      const t = (i - first) / rate
      const envelope = Math.min(1, t / .01, (last - i) / 200) * Math.exp(-6 * t / length)
      const sample = Math.sin(2 * Math.PI * frequency * t) * envelope * volume * 32767
      const offset = 44 + 2 * i
      header.setInt16(offset, header.getInt16(offset, true) + sample, true)
    }
  }
  return new Uint8Array(bytes)
}

const directory = new URL('../public/sounds/', import.meta.url)
await mkdir(directory, { recursive: true })
for (const name of Object.keys(cues)) {
  const { notes, duration } = effect(name)
  await writeFile(new URL(`${name}.wav`, directory), wave(notes, duration))
}
for (let i = 0; i < fallbackTracks; i++) {
  const { notes, duration } = melody(i)
  await writeFile(new URL(`music-${i}.wav`, directory), wave(notes, duration))
}
