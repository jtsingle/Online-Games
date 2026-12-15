import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { makeMaze } from '../src/games/puzzles.ts'
import { wordBoard } from '../src/games/wordSearch.ts'
import { parkingLot } from '../src/games/cars/lots.ts'

async function play(browser, url, width, height, colorScheme) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true, colorScheme })
  page.setDefaultTimeout(6000)
  const faults = []
  page.on('pageerror', e => faults.push(e.message))
  page.on('console', m => { if (m.type() === 'error') faults.push(m.text()) })
  const btn = name => page.getByRole('button', { name, exact: true })
  const tap = name => btn(name).tap()
  const dialog = page.getByRole('dialog')
  async function start(name) {
    await tap(name)
    await dialog.getByRole('button', { name: 'Play', exact: true }).tap()
    await page.locator('.board').waitFor()
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), `${name} is too wide`)
    assert.ok(await page.locator('.tools').evaluate(tools => tools.getBoundingClientRect().bottom <= innerHeight + 1),
      `${name} controls outside the screen`)
  }
  async function leave(heading) {
    if (heading) await dialog.getByRole('heading', { name: heading, exact: true }).waitFor()
    else await tap('Pause')
    await dialog.getByRole('button', { name: 'All games', exact: true }).tap()
    await page.locator('.shelf').waitFor()
  }
  await page.goto(url)
  await page.locator('.tile').first().waitFor()
  assert.equal(await page.locator('.tile').count(), 24)
  await page.evaluate(() => Promise.all(Array.from(document.images, image => image.decode())))
  await tap('Favorite Animal Pairs')
  await tap('Favorites')
  assert.equal(await page.locator('.tile').count(), 1)
  await tap('All games')
  await tap('Settings')
  const music = page.getByRole('switch', { name: 'Background music' })
  const effects = page.getByRole('switch', { name: 'Sound effects' })
  await music.tap()
  await page.getByLabel('Sound effects volume').fill('25')
  await tap('Done')
  await page.reload()
  assert.equal(await btn('Favorite Animal Pairs').getAttribute('aria-pressed'), 'true')
  await tap('Settings')
  assert.equal(await music.getAttribute('aria-checked'), 'false')
  assert.equal(await effects.getAttribute('aria-checked'), 'true')
  assert.equal(await page.getByLabel('Sound effects volume').inputValue(), '25')
  await music.tap()
  await tap('Done')
  await tap('Play now')
  await tap('Move right')
  await page.locator('.status').getByText('10 pts').waitFor()
  await tap('Pause')
  const frozen = await page.locator('.snake-board').innerHTML()
  await page.waitForTimeout(600)
  assert.equal(await page.locator('.snake-board').innerHTML(), frozen)
  await tap('Resume')
  await tap('Mute all')
  await tap('Unmute')
  await leave()

  await start('Animal Pairs')
  const cards = page.locator('.pair-card')
  const faces = await cards.allTextContents()
  await tap('Hide')
  for (const face of new Set(faces)) {
    await cards.nth(faces.indexOf(face)).tap()
    await cards.nth(faces.lastIndexOf(face)).tap()
  }
  await tap('Next level')
  await page.locator('.game-heading').getByText(/Level 2/).waitFor()
  await leave()
  await page.reload()
  await tap('Animal Pairs')
  await dialog.getByText('Level 2', { exact: false }).first().waitFor()
  await tap('Close')

  await start('Brick Bounce')
  await tap('Launch')
  await page.locator('.brick-keys strong').waitFor()
  await page.locator('.status').getByText('10 pts').waitFor()
  await leave()
  await start('Maze Trail')
  const maze = makeMaze(1, 0)
  let pos = 0
  while (pos !== maze.goal) {
    const target = maze.hints[pos]
    const direction = { 1: 'right', '-1': 'left', [maze.size]: 'down', [-maze.size]: 'up' }[target - pos]
    await tap(`Move ${direction}`)
    pos = target
  }
  await leave('Star found!')
  await start('Bubble Garden')
  await tap('Hint')
  await page.locator('.bubble.lit').first().tap()
  assert.doesNotMatch(await page.locator('.status').innerText(), /^0 \//)
  await leave()
  await start('Cloud Hop')
  await tap('Tap to start')
  await page.locator('.status').getByText('1 / 5 stars').waitFor()
  await leave()
  await start('Picture Puzzles')
  for (let i = 0; i < 4; i++) {
    const piece = page.locator('.tray button').nth(i)
    const [x, y] = (await piece.locator('svg').getAttribute('viewBox')).split(' ').map(Number)
    await piece.tap()
    await tap(`Space ${1 + (x + 18) / 100 + 2 * (y + 18) / 75}`)
  }
  await leave('Picture complete!')
  await start('Four in a Row')
  for (const col of [1, 2, 1, 2, 1, 2, 1]) await tap(`Drop in column ${col}`)
  await leave('Player 1 wins!')
  await start('Dots & Boxes')
  const edges = page.locator('.edge')
  for (let i = 0; i < 12; i++) await edges.nth(i).tap()
  await leave(/wins!|draw!/)
  await start('Number Merge')
  const tiles = page.locator('.number-board > div')
  const original = await tiles.allTextContents()
  await tap('Move left')
  if (await btn('Undo').isDisabled()) await tap('Move right')
  await tap('Undo')
  assert.deepEqual(await tiles.allTextContents(), original)
  await leave()
  await start('Mini Sudoku')
  for (let i = 0; i < 4; i++) await tap('Hint')
  await leave('Puzzle solved!')
  await start('Word Hunt')
  const letters = page.locator('.word-board button')
  for (const path of Object.values(wordBoard(0, 1).paths)) {
    await letters.nth(path[0]).tap()
    await letters.nth(path.at(-1)).tap()
  }
  await leave('Word wizard!')
  await tap('Orchard Snake')
  await tap('Classic')
  await page.locator('.level-choice').tap()
  await tap('Level 24')
  await tap('Play')
  await page.locator('.game-heading').getByText('Classic · Level 24').waitFor()
  await leave()
  await tap('Cars')
  assert.ok(page.url().endsWith('#cars'))
  await page.reload()
  await page.locator('.car-feature').waitFor()
  assert.equal(await page.locator('.tile').count(), 12)
  await start('Pocket Racers')
  await tap('Start race')
  for (let i = 0; i < 3; i++) await tap('Boost')
  await leave('First place!')
  await start('Road Builder')
  await tap('Turn tile 5')
  await leave('Road complete!')
  await start('Tow Truck Rescue')
  for (const move of ['right', 'right', 'down', 'down', 'left']) await tap(`Move ${move}`)
  await leave('Rescue complete!')
  await start('Horn Parade')
  await tap('Leaf horn')
  await page.getByText('Try that note again.').waitFor()
  await tap('Mute all')
  await tap('Replay')
  await page.locator('.parade .headlights').first().waitFor()
  await tap('Star horn')
  await tap('Heart horn')
  await leave('Perfect parade!')
  await tap('Unmute')
  await start('Traffic Town')
  for (let i = 0; i < 3; i++) await page.locator('.signal[aria-current="true"]').tap()
  await leave('All clear!')
  await start('Counting Bus')
  const animals = page.locator('.passengers button')
  await tap('Go')
  await page.getByText('A few more can ride.').waitFor()
  await animals.first().tap()
  await animals.first().tap()
  for (const [stop, count] of [2, 3, 1].entries()) {
    await page.locator('.status').getByText(`Stop ${stop + 1} / 3`).waitFor()
    for (let i = 0; i < count; i++) await animals.nth(i).tap()
    await tap('Go')
  }
  await leave('Great counting!')
  await start('Star Drive')
  await tap('Steer left')
  await page.locator('.status').getByText('1 / 5').waitFor()
  await leave()
  await start('Car Wash')
  for (const step of ['Spray', 'Soap', 'Scrub', 'Dry']) {
    for (let i = 1; i <= 4; i++) await tap(`${step} spot ${i}`)
  }
  await leave('Squeaky clean!')
  await start('Build a Car')
  for (const part of ['Back wheel', 'Front wheel', 'Windows', 'Headlight']) await tap(`Fit ${part}`)
  await tap('Gold')
  await tap('Heart sticker')
  await tap('Test drive')
  for (const [i, dir] of ['left', 'right', 'right'].entries()) {
    await tap(`Steer ${dir}`)
    if (i < 2) await page.locator('.status').getByText(`${i + 1} / 3`).waitFor()
  }
  await leave('Ready to roll!')
  await start('Color Parking')
  for (const route of parkingLot(1).paths) {
    for (const cell of route.slice(1)) await tap(`Parking square ${cell + 1}`)
  }
  await leave('All parked!')
  await start('Monster Truck Hills')
  await page.getByText('Ready to jump!').waitFor()
  await tap('Jump!')
  await page.locator('.status').getByText('1 / 4').waitFor()
  await leave()
  await start('Delivery Van')
  for (let i = 0; i < 3; i++) {
    await page.locator('.houses button:enabled').first().waitFor()
    const item = (await page.locator('.parcel').innerText()).trim().split(' ').at(-1)
    await tap(`Deliver to ${item}`)
    await page.locator('.status').getByText(`${i + 1} / 3`).waitFor()
  }
  await leave('All delivered!')
  assert.ok(page.url().endsWith('#cars'))
  await tap('All games')
  assert.equal(await page.locator('.tile').count(), 24)
  assert.deepEqual(faults, [])
  assert.equal(await page.locator('.warning').count(), 0)
  console.log(`${browser.browserType().name()} ${width}x${height}: 24 games, controls, sound settings and progress passed`)
}

const server = process.env.ARCADE_URL ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = process.env.ARCADE_URL ?? server.resolvedUrls.local[0]
try {
  for (const engine of [webkit, chromium]) {
    const browser = await engine.launch()
    try {
      if (engine === webkit) await play(browser, url, 390, 844, 'light')
      else await play(browser, url, 360, 740, 'dark')
    } finally {
      await browser.close()
    }
  }
} finally {
  if (server) await new Promise(resolve => server.httpServer.close(resolve))
}
