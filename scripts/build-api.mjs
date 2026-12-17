import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

// Extract just the mode limits. The functions do not load React, game engines or images.
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom', optimizeDeps: { noDiscovery: true },
})
try {
  const { games } = await server.ssrLoadModule('/src/library.ts')
  const limits = games.map(({ id, modes }) => ({ id, modes: modes.map(({ levels }) => ({ levels })) }))
  await mkdir('dist-api/v1', { recursive: true })
  await writeFile('dist-api/v1/levels.json', JSON.stringify(limits))
  console.log(`Prepared API validation for ${limits.length} games`)
} finally {
  await server.close()
}
