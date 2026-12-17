import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { loadEnv } from 'vite'

// Pages serves the meta policy; Cloudflare can also send response headers.
const page = new URL('../dist/index.html', import.meta.url)
const license = await readFile(new URL('../node_modules/chess.js/LICENSE', import.meta.url), 'utf8')
const engine = await readFile(new URL('../node_modules/js-chess-engine/LICENSE', import.meta.url), 'utf8')
const html = (await readFile(page, 'utf8')).replace('</body>', `<!-- chess.js\n${license}\njs-chess-engine\n${engine} -->\n</body>`)
const theme = html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
if (!theme?.includes('clawpilotTheme')) throw new Error('Could not hash the theme script')
const hash = createHash('sha256').update(theme.replaceAll('\r\n', '\n')).digest('base64')
const { VITE_FIREBASE_PROJECT_ID: project, VITE_FIREBASE_APP_ID: appId, VITE_FIREBASE_API_KEY: apiKey,
  VITE_PROGRESS_API_ORIGIN: apiOrigin } = loadEnv('production', process.cwd(), 'VITE_')
if ((project || appId || apiKey) && (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project ?? '') ||
  !/^1:\d+:web:[a-f0-9]+$/.test(appId ?? '') || !/^AIza[\w-]{35}$/.test(apiKey ?? ''))) {
  throw new Error('Check the three Firebase web app identifiers before publishing')
}
if (project && !/^https:\/\/[a-z0-9.-]+$/.test(apiOrigin ?? '')) {
  throw new Error('A Firebase-enabled build needs an HTTPS progress API origin without a trailing slash')
}
const policy = [
  "default-src 'self'", `script-src 'self' 'sha256-${hash}'${project ? ' https://apis.google.com' : ''}`,
  ...(project ? [
    `frame-src https://${project}.firebaseapp.com`,
    `connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com ${apiOrigin}`,
  ] : []),
  "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
  "worker-src blob:", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
].join('; ')
const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`
await writeFile(page, html.replace('<head>', `<head>\n    ${meta}`))
await writeFile(new URL('_headers', page), `/*
  Content-Security-Policy: ${policy}; frame-ancestors 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`)
