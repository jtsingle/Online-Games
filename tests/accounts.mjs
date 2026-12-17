import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer as createHttpServer } from 'node:http'
import { initializeApp } from 'firebase/app'
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, setLogLevel } from 'firebase/firestore/lite'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { createApi } from '../backend/api.ts'
import { firebase } from '../backend/firebase.ts'
import { checkHealth } from '../backend/health.ts'

assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099', 'Start the local Firebase emulators first')
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080')
const operations = []
const http = createHttpServer(async (req, res) => {
  const body = []
  for await (const chunk of req) body.push(chunk)
  const result = await api(new Request(new URL(req.url, apiOrigin), {
    method: req.method, headers: req.headers, body: body.length ? Buffer.concat(body) : undefined,
  }))
  operations.push(`${req.method} ${req.url} ${result.status}`)
  res.writeHead(result.status, Object.fromEntries(result.headers))
  res.end(Buffer.from(await result.arrayBuffer()))
})
http.listen(0, '127.0.0.1')
await once(http, 'listening')
const apiOrigin = `http://127.0.0.1:${http.address().port}`
Object.assign(process.env, {
  VITE_FIREBASE_PROJECT_ID: 'demo-online-games',
  VITE_FIREBASE_APP_ID: '1:1:web:0000',
  VITE_FIREBASE_API_KEY: 'demo-online-games',
  VITE_FIREBASE_MICROSOFT: 'true',
  VITE_PROGRESS_API_ORIGIN: apiOrigin,
})
const server = await createServer({ mode: 'emulator', server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const url = server.resolvedUrls.local[0]
const { games } = await server.ssrLoadModule('/src/library.ts')
const backend = firebase('demo-online-games', games)
const api = createApi(backend, games, new URL(url).origin)
const button = (page, name) => page.getByRole('button', { name, exact: true })

function client(uid) {
  const app = initializeApp({ projectId: 'demo-online-games' }, uid || 'guest')
  const db = getFirestore(app)
  const options = uid ? { mockUserToken: { sub: uid, firebase: { sign_in_provider: 'google.com', identities: {} } } } : {}
  connectFirestoreEmulator(db, '127.0.0.1', 8080, options)
  return doc(db, 'progress', 'player-one')
}

setLogLevel('silent')
const personal = client('player-one')
const other = client('player-two')
const denied = { code: 'permission-denied' }
await assert.rejects(setDoc(personal, { modes: {}, stages: {} }), denied)
await assert.rejects(getDoc(personal), denied)
await assert.rejects(getDoc(client()), denied)
await assert.rejects(getDoc(other), denied)
await assert.rejects(setDoc(other, { modes: {}, stages: {} }), denied)
await checkHealth(apiOrigin, backend.probe)
const change = (level, best) => ({ modes: { school: 0 }, stages: { 'school:0': { next: 3, cleared: [level], best } } })
await Promise.all([backend.progress('shared', change(1, 80)), backend.progress('shared', change(2, 40))])
const merged = await backend.progress('shared')
assert.deepEqual(merged.stages['school:0'].cleared.sort(), [1, 2])
assert.equal(merged.stages['school:0'].best, 80)
console.log('Direct browser reads and writes denied. Scheduled probe and concurrent save merge passed.')

async function signIn(page, provider, address) {
  await button(page, 'Sign in').tap()
  const ready = page.waitForEvent('popup')
  await button(page, `Sign in with ${provider}`).tap()
  const popup = await ready
  popup.setDefaultTimeout(6000)
  await popup.waitForLoadState()
  assert.equal(new URL(popup.url()).origin, 'http://127.0.0.1:9099')
  const existing = popup.getByText(address, { exact: true })
  const create = popup.getByText('Add new account', { exact: true })
  await existing.or(create).first().waitFor()
  if (await existing.count()) await existing.first().click()
  else {
    await create.click()
    await popup.getByLabel(/email/i).first().fill(address)
    await popup.getByRole('button', { name: /Sign in/i }).click()
  }
  await button(page, 'Account').waitFor()
}

async function signOut(page) {
  await button(page, 'Account').tap()
  await button(page, 'Sign out').tap()
  await button(page, 'Sign in').waitFor()
}

async function school(page, level) {
  await button(page, 'Parking School').tap()
  await page.locator('.level-choice').waitFor()
  assert.equal(await page.locator('.level-choice > span').first().innerText(), `Level ${level}`)
}

async function device(browser, width, height) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width, height } })
  page.setDefaultTimeout(12000)
  await page.goto(url)
  await button(page, 'Sign in').waitFor()
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  return page
}

const phone = await chromium.launch()
const tablet = await webkit.launch()
try {
  const one = await device(phone, 360, 740)
  const two = await device(tablet, 820, 1180)
  await button(one, 'Favorite Parking School').tap()
  await signIn(one, 'Google', 'one@example.test')
  await school(one, 1)
  await button(one, 'Play').tap()
  await button(one, 'Forward').tap()
  await button(one, 'Forward').tap()
  await button(one, 'All games').tap()
  await button(one, 'Account').waitFor()
  await signIn(two, 'Google', 'one@example.test')
  await school(two, 2)
  await button(two, 'Close').tap()
  assert.equal(await button(two, 'Favorite Parking School').getAttribute('aria-pressed'), 'false')
  await one.context().setOffline(true)
  await school(one, 2)
  await one.locator('.level-choice').tap()
  await button(one, 'Level 5').tap()
  await button(one, 'Play').tap()
  await button(one, 'Pause').tap()
  await button(one, 'All games').tap()
  await button(one, 'Sync failed').waitFor({ timeout: 30000 })
  await one.context().setOffline(false)
  await button(one, 'Account').waitFor()
  await two.reload()
  await button(two, 'Account').waitFor()
  await school(two, 5)
  await button(two, 'Close').tap()
  await signOut(one)
  await school(one, 1)
  await button(one, 'Close').tap()
  assert.equal(await button(one, 'Favorite Parking School').getAttribute('aria-pressed'), 'true')
  await signIn(one, 'Microsoft', 'two@example.test')
  await school(one, 1)
  await button(one, 'Close').tap()
  await one.reload()
  await button(one, 'Account').waitFor()
  await signOut(one)
  assert.ok(operations.includes('GET /v1/me/progress 200'))
  assert.ok(operations.includes('PATCH /v1/me/progress 200'))
  console.log('Emulated Google and Microsoft sign-ins, sync after reconnect, guest separation and local favorites passed.')
} finally {
  await phone.close()
  await tablet.close()
  await server.close()
  await new Promise(done => http.close(done))
}
