import assert from 'node:assert/strict'
import test from 'node:test'
import { createApi } from '../backend/api.ts'
import { checkHealth } from '../backend/health.ts'

const origin = 'https://arcade.example'
const games = [{ id: 'school', modes: [{ levels: 12 }] }]
const edit = { modes: { school: 0 }, stages: { 'school:0': { next: 2, best: 0, cleared: [1] } } }

function fixture() {
  const calls = []
  const api = createApi({
    async identify(value) {
      return value === 'test' ? { uid: 'player', provider: 'google.com' } : null
    },
    async progress(uid, changes) {
      calls.push({ uid, changes })
      return edit
    },
  }, games, origin)
  function send(path, method = 'GET', body, headers = {}) {
    return api(new Request(`https://api.example/v1/${path}`, {
      method, headers: { origin, authorization: 'Bearer test', 'content-type': 'application/json', ...headers },
      body: body && JSON.stringify(body),
    }))
  }
  return { send, calls }
}

test('progress uses the verified account, never a user ID from the request', async () => {
  const { send, calls } = fixture()
  assert.deepEqual(await (await send('me')).json(), { uid: 'player', provider: 'google.com' })
  const result = await send('me/progress?uid=other', 'PATCH', edit)
  assert.equal(result.status, 200)
  assert.equal(result.headers.get('access-control-allow-origin'), origin)
  assert.match(result.headers.get('cache-control'), /no-store/)
  assert.deepEqual(await result.json(), edit)
  assert.deepEqual(calls, [{ uid: 'player', changes: edit }])
})

test('unknown callers and invalid game changes never reach the database', async () => {
  const { send, calls } = fixture()
  const preflight = await send('me/progress', 'OPTIONS', undefined, { authorization: '' })
  assert.equal(preflight.status, 204)
  assert.match(preflight.headers.get('access-control-allow-methods'), /PATCH/)
  const denied = await send('me/progress', 'GET', undefined, { origin: 'https://wrong.example' })
  assert.equal(denied.status, 403)
  assert.equal(denied.headers.has('access-control-allow-origin'), false)
  for (const authorization of ['', 'Bearer invalid']) {
    const response = await send('me/progress', 'GET', undefined, { authorization })
    assert.equal(response.status, 401)
    assert.match(response.headers.get('content-type'), /application\/problem\+json/)
  }
  for (const invalid of [
    { ...edit, uid: 'other' }, { ...edit, modes: { missing: 1 } },
    { ...edit, stages: { 'school:0': { next: 13, cleared: [], best: 0 } } },
    { ...edit, stages: { 'school:0': { next: 2, cleared: [1, 1], best: 10 } } },
    { ...edit, stages: { 'school:0': { next: 2, cleared: [], best: 0, email: 'unused' } } },
  ]) assert.equal((await send('me/progress', 'PATCH', invalid)).status, 400)
  assert.equal((await send('me/progress', 'PATCH', 'x'.repeat(33000))).status, 413)
  assert.equal((await send('me/progress', 'DELETE')).status, 405)
  assert.deepEqual(calls, [])
})

test('daily health check exercises the HTTP route and propagates database failures', async t => {
  const { send, calls } = fixture()
  t.mock.method(globalThis, 'fetch', url => send(new URL(url).pathname.slice(4), 'GET', undefined, { authorization: '' }))
  let checked = false
  await checkHealth('https://api.example', async () => { checked = true })
  assert.ok(checked)
  await assert.rejects(checkHealth('https://api.example', async () => { throw new Error('offline') }), /offline/)
  assert.deepEqual(calls, [])
})
