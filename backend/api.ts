import { readStatus, type GameRules, type PlayStatus } from '../src/playStatus.ts'

type Player = { uid: string; provider: string }
type Backend = {
  identify: (idToken: string) => Promise<Player | null>
  progress: (uid: string, changes?: PlayStatus) => Promise<PlayStatus>
}

const maxBytes = 32 * 1024
const methods = new Map([
  ['/v1/health', ['GET']],
  ['/v1/me', ['GET']],
  ['/v1/me/progress', ['GET', 'PATCH']],
])

function problem(status: number, title: string) {
  return Response.json({ type: 'about:blank', title, status }, {
    status, headers: { 'Content-Type': 'application/problem+json' },
  })
}

async function parsePatch(request: Request, games: GameRules[]) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return problem(415, 'Expected JSON')
  }
  if (Number(request.headers.get('content-length')) > maxBytes) return problem(413, 'Save too large')
  const bytes = await request.arrayBuffer()
  if (bytes.byteLength > maxBytes) return problem(413, 'Save too large')
  try {
    const edit = readStatus(JSON.parse(new TextDecoder().decode(bytes)), games)
    if (!Object.keys(edit.stages).length) return problem(400, 'No progress to update')
    return edit
  } catch {
    return problem(400, 'Invalid game progress')
  }
}

export function createApi(backend: Backend, games: GameRules[], site: string) {
  async function route(request: Request, path: string) {
    const allowed = methods.get(path)
    if (!allowed) return problem(404, 'Unknown route')
    const origin = request.headers.get('origin')
    if (origin && origin !== site) return problem(403, 'Origin not allowed')
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: {
        'Access-Control-Allow-Methods': allowed.join(', '),
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '3600',
      } })
    }
    if (!allowed.includes(request.method)) {
      const response = problem(405, 'Method not allowed')
      response.headers.set('Allow', [...allowed, 'OPTIONS'].join(', '))
      return response
    }
    if (path === '/v1/health') return Response.json({ status: 'ok' })

    const bearer = /^Bearer ([^\s,]+)$/i.exec(request.headers.get('authorization') ?? '')
    const player = bearer ? await backend.identify(bearer[1]) : null
    if (!player) {
      const response = problem(401, 'Sign in required')
      response.headers.set('WWW-Authenticate', 'Bearer')
      return response
    }
    if (path === '/v1/me') return Response.json(player)
    const edit = request.method === 'PATCH' ? await parsePatch(request, games) : undefined
    if (edit instanceof Response) return edit
    return Response.json(await backend.progress(player.uid, edit))
  }

  return async (request: Request) => {
    const id = crypto.randomUUID()
    const start = Date.now()
    const path = new URL(request.url).pathname
    let response: Response
    try {
      response = await route(request, path)
    } catch (error) {
      // SDK exceptions may include request credentials. Never log the error object.
      const code = error instanceof Error && 'code' in error ? error.code : undefined
      console.error(JSON.stringify({ id, event: 'backend_error', code: typeof code === 'number' ? code : 'unavailable' }))
      response = problem(503, 'Progress temporarily unavailable')
    }
    response.headers.set('Cache-Control', 'private, no-store')
    response.headers.set('Vary', 'Origin')
    response.headers.set('X-Request-Id', id)
    response.headers.set('X-Content-Type-Options', 'nosniff')
    if (request.headers.get('origin') === site) response.headers.set('Access-Control-Allow-Origin', site)
    console.info(JSON.stringify({ id, path: methods.has(path) ? path : 'other', method: request.method,
      status: response.status, ms: Date.now() - start }))
    return response
  }
}
