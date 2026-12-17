import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
import { cues, fallbackTracks } from '../src/score.ts'

// Use the same entry and audio as Pages. Vite's library mode embeds imported images.
const tracks = Array.from({ length: fallbackTracks }, (_, i) => `music-${i}`)
const clips = {}
for (const name of [...Object.keys(cues), ...tracks]) {
  const wav = await readFile(new URL(`../public/sounds/${name}.wav`, import.meta.url))
  clips[name] = `data:audio/wav;base64,${wav.toString('base64')}`
}
const buildResult = await build({
  define: {
    'import.meta.env.OFFLINE_CLIPS': JSON.stringify(clips), 'process.env.NODE_ENV': '"production"',
    'import.meta.env.VITE_FIREBASE_PROJECT_ID': '""',
  },
  build: {
    write: false,
    lib: { entry: 'src/main.tsx', name: 'OnlineGames', formats: ['iife'] },
  },
})
const output = [buildResult].flat().flatMap(result => result.output)
const script = output.find(file => file.type === 'chunk')
const style = output.find(file => file.type === 'asset' && file.fileName.endsWith('.css'))
if (output.length !== 2 || !script || !style) throw new Error('Expected one JS bundle and one stylesheet')
const input = await readFile('index.html', 'utf8')
const license = await readFile(new URL('../node_modules/chess.js/LICENSE', import.meta.url), 'utf8')
const engine = await readFile(new URL('../node_modules/js-chess-engine/LICENSE', import.meta.url), 'utf8')
const html = input.replace(/^\s*<link rel="(?:icon|apple-touch-icon|manifest)".*$/gm, '')
  .replace('</body>', `<!-- chess.js\n${license}\njs-chess-engine\n${engine} -->\n</body>`)
  .replace('</head>', () => `<style>${style.source}</style></head>`)
  .replace('<script type="module" src="/src/main.tsx"></script>', () => `<script>${script.code.replaceAll('</script', '<\\/script')}</script>`)
if (html.includes('src="/src/') || html.includes('<link rel=')) throw new Error('Offline page still needs external files')
const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, text]) =>
  `'sha256-${createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('base64')}'`)
if (hashes.length !== 2) throw new Error('Expected theme and game scripts')
const policy = `default-src 'none'; script-src ${hashes.join(' ')}; worker-src blob:; style-src 'unsafe-inline'; img-src data:; media-src data:; base-uri 'none'`
await writeFile('bundle.html', html.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="${policy}">`))
console.log('Offline arcade: bundle.html')
