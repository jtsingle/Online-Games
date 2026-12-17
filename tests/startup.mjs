import test from 'node:test'
import assert from 'node:assert/strict'

// Vercel's Node runtime does not allow CommonJS dependencies to require ESM.
test('deployed functions can cold-start and require sign-in before any database access', async () => {
  Object.assign(process.env, {
    VERCEL_ENV: 'production',
    FIREBASE_PROJECT_ID: 'demo-online-games',
    GOOGLE_WORKLOAD_PROVIDER: 'projects/111111111111/locations/global/workloadIdentityPools/demo/providers/demo',
  })
  const { default: api } = await import('../api/arcade.ts')
  const { POST } = await import('../api/check.ts')
  const health = await api.fetch(new Request('https://example.test/v1/health'))
  assert.equal(health.status, 200)
  const progress = await api.fetch(new Request('https://example.test/v1/me/progress'))
  assert.equal(progress.status, 401)
  assert.notEqual((await POST(new Request('https://example.test/api/check', { method: 'POST' }))).status, 200)
})
