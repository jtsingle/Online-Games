import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { sudokuGrid } from '../src/games/sudokuGrid.ts'
import { wordBoard } from '../src/games/wordSearch.ts'

async function checkIndependentPlay(page) {
  assert.equal(await page.getByRole('button', { name: /^(Hint|Peek|Preview|Hide & play|Replay)$/i }).count(), 0)
  assert.equal(await page.locator('.cue,.next-square,.suggested,.trail-tip,.bubble.lit,.signal[aria-current="true"]').count(), 0)
}

async function matchCards(page) {
  const cards = page.locator('.pair-card')
  assert.equal(await page.locator('.pair-card.open').count(), 0)
  const picnic = await page.locator('.picnic-board').count() > 0
  let turn = 1
  const pairs = new Map()
  const count = await cards.count()
  // Discover each face by playing, then match the pairs missed on the first pass.
  for (let i = 0; i < count; i++) {
    const card = cards.nth(i)
    await card.tap()
    const face = await card.locator('span.bump').textContent()
    if (!pairs.has(face)) pairs.set(face, [])
    pairs.get(face).push(i)
    if (picnic && i % 2 === 1 && pairs.get(face)[0] !== i - 1) {
      turn = 3 - turn
      await page.locator(`.players [data-player="${turn}"][aria-current="true"]`).waitFor()
    }
  }
  for (const [a, b] of pairs.values()) {
    if (Math.floor(a / 2) === Math.floor(b / 2)) continue
    await cards.nth(a).tap()
    await cards.nth(b).tap()
  }
}

async function checkTwoTouches(page) {
  const { x, y, width, height } = await page.locator('.paddle-table').boundingBox()
  const input = await page.context().newCDPSession(page)
  const finger = (id, col, row) => ({ id, x: x + width * col, y: y + height * row })
  try {
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [finger(1, .25, .8), finger(2, .75, .2)],
    })
    // Crossing the center line must not exchange paddle ownership.
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [finger(1, .75, .2), finger(2, .25, .8)],
    })
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForFunction(() => {
      const [bottom, top] = document.querySelectorAll('.paddle-control')
      return Number(bottom.getAttribute('aria-valuenow')) > 220 && Number(top.getAttribute('aria-valuenow')) < 100
    })
  } finally {
    await input.detach()
  }
}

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
    assert.equal(await dialog.getByRole('button', { name: /^(Guided|Helper|Follow|Peek)$/ }).count(), 0)
    await dialog.getByRole('button', { name: 'Play', exact: true }).tap()
    await page.locator('.board').waitFor()
    await checkIndependentPlay(page)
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
  assert.equal(await page.locator('.tile').count(), 35)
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
  await matchCards(page)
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
  for (const direction of 'down down down right up up right right right down down down'.split(' ')) await tap(`Move ${direction}`)
  await leave('Star found!')
  await start('Bubble Garden')
  const bubbles = page.locator('.bubble')
  const shapes = await bubbles.evaluateAll(items => items.map(b => b.getAttribute('aria-label').split(' ')[0]))
  const touching = shapes.findIndex((shape, i) => (i % 5 !== 4 && shape === shapes[i + 1]) || shape === shapes[i + 5])
  assert.ok(touching >= 0)
  await bubbles.nth(touching).tap()
  assert.doesNotMatch(await page.locator('.status').innerText(), /^0 \//)
  await leave()
  await start('Cloud Hop')
  await tap('Tap to start')
  await page.locator('.status').getByText('1 / 5 stars').waitFor()
  await leave()
  await start('Picture Puzzles')
  assert.equal(await page.locator('.picture-board image').count(), 0)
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
  const puzzle = sudokuGrid(0, 1)
  for (const [i, value] of puzzle.answer.entries()) {
    if (puzzle.givens[i]) continue
    await page.locator('.sudoku-board button').nth(i).tap()
    await page.locator('.digits button').nth(value - 1).tap()
  }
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
  assert.equal(await page.locator('.tile').count(), 14)
  await start('Parking School')
  assert.equal(await page.locator('.school-keys button:enabled').count(), 4)
  await tap('Reverse')
  await page.getByText('Not enough room.').waitFor()
  await page.getByText('Moves: 0').waitFor()
  await checkIndependentPlay(page)
  await tap('Forward')
  await checkIndependentPlay(page)
  await tap('Reverse')
  await tap('Undo')
  await checkIndependentPlay(page)
  await tap('Forward')
  await leave('Parked perfectly!')
  await start('Lot Escape')
  assert.equal(await page.locator('.slide-to').count(), 0)
  await tap('Red car')
  await tap('Slide to 18')
  await leave('Clear road!')
  await start('Pocket Racers')
  await tap('Start race')
  for (let i = 0; i < 3; i++) {
    await page.waitForFunction(() => {
      const car = document.querySelector('.circuit g .lucide-star').getBoundingClientRect()
      const bolt = document.querySelector('.circuit .lucide-zap').getBoundingClientRect()
      return Math.hypot(car.x + car.width / 2 - bolt.x - bolt.width / 2, car.y + car.height / 2 - bolt.y - bolt.height / 2) < 14
    })
    await checkIndependentPlay(page)
    await tap('Boost')
  }
  await leave('First place!')
  await start('Road Builder')
  await tap('Turn tile 5')
  await leave('Road complete!')
  await start('Tow Truck Rescue')
  for (const move of ['right', 'right', 'down', 'down', 'left']) await tap(`Move ${move}`)
  await leave('Rescue complete!')
  await tap('Mute all')
  await start('Horn Parade')
  await page.locator('.parade .headlights').first().waitFor()
  await page.getByText('Your turn', { exact: true }).waitFor()
  assert.equal(await page.locator('.tune [aria-label="Hidden note"]').count(), 2)
  await tap('Leaf horn')
  await page.getByText('Try that note again.').waitFor()
  await tap('Star horn')
  await tap('Heart horn')
  await leave('Perfect parade!')
  await tap('Unmute')
  await start('Traffic Town')
  await tap('Open Star light')
  await checkIndependentPlay(page)
  for (const sign of ['Bolt', 'Star', 'Heart']) await tap(`Open ${sign} light`)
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
    await checkIndependentPlay(page)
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
    await page.locator('.status').getByText(`${i + 1} / 3`, { exact: true }).waitFor({ timeout: 12000 })
  }
  await leave('Ready to roll!')
  await start('Color Parking')
  assert.equal(await page.locator('.lot polyline').count(), 0)
  for (const cell of [13, 9, 8, 4, 0, 11, 7, 3]) await tap(`Parking square ${cell + 1}`)
  await leave('All parked!')
  await start('Monster Truck Hills')
  await page.waitForFunction(() => document.querySelector('.hills > svg > g').transform.baseVal.getItem(0).matrix.e < 155)
  await checkIndependentPlay(page)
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
  await tap('Delivery Van')
  await tap('Memory')
  await tap('Play')
  const houses = page.locator('.houses button')
  await houses.first().waitFor()
  const signs = await houses.locator('text').allTextContents()
  assert.ok(!signs.includes('?'))
  assert.equal(await page.locator('.houses button:enabled').count(), 0)
  assert.equal((await page.locator('.parcel').innerText()).trim(), '📦')
  await btn('House 1').waitFor()
  await checkIndependentPlay(page)
  assert.deepEqual(await houses.locator('text').allTextContents(), signs.map(() => '?'))
  const parcel = (await page.locator('.parcel').innerText()).trim().split(' ').at(-1)
  await tap(`House ${signs.indexOf(parcel) + 1}`)
  await page.locator('.status').getByText('1 / 3').waitFor()
  await leave()
  assert.ok(page.url().endsWith('#cars'))
  await tap('All games')
  assert.equal(await page.locator('.tile').count(), 35)
  await tap('Number Merge')
  await page.locator('.level-choice').tap()
  await dialog.getByText('New levels', { exact: true }).waitFor()
  await tap('Level 9')
  await tap('Play')
  await tap('Move up')
  await tap('Move right')
  await leave('You made 16!')
  await tap('Four in a Row')
  await dialog.getByRole('button', { name: 'Puzzles' }).tap()
  await tap('Play')
  await checkIndependentPlay(page)
  await tap('Drop in column 6')
  await leave('Four connected!')
  await tap('Dots & Boxes')
  await dialog.getByRole('button', { name: 'Puzzles' }).tap()
  await tap('Play')
  await checkIndependentPlay(page)
  for (const edge of ['Down row 1 column 2', 'Across row 2 column 2', 'Down row 2 column 2']) await tap(edge)
  await leave('Chain complete!')

  // Simulate a player returning with progress in both old parking modes.
  await page.evaluate(() => {
    const key = 'online-games:v1'
    const profile = JSON.parse(localStorage.getItem(key))
    profile.stages['snake:1'] = { next: 24, best: 150, cleared: Array.from({ length: 24 }, (_, i) => i + 1) }
    profile.modes.school = 1
    profile.stages['school:0'] = { next: 3, best: 40, cleared: [1, 2] }
    profile.stages['school:1'] = { next: 4, best: 20, cleared: [2, 3] }
    localStorage.setItem(key, JSON.stringify(profile))
  })
  await page.reload()
  await tap('Parking School')
  assert.equal(await dialog.locator('.segments').count(), 0)
  await dialog.getByText('Level 4', { exact: false }).first().waitFor()
  await dialog.getByText('Best score: 40').waitFor()
  await dialog.locator('.level-choice').tap()
  assert.equal(await dialog.locator('.level-picker button svg').count(), 3)
  await tap('Close')
  await tap('Orchard Snake')
  await dialog.getByText('Level 25', { exact: false }).first().waitFor()
  await dialog.getByText('Best score: 150').waitFor()
  await page.locator('.level-choice').tap()
  assert.equal(await dialog.locator('.level-picker button svg').count(), 24)
  await tap('Level 36')
  await tap('Play')
  await page.locator('.game-heading').getByText('Classic · Level 36').waitFor()
  await leave()

  await tap('For two')
  assert.ok(page.url().endsWith('#two'))
  await page.reload()
  await page.locator('.team-feature').waitFor()
  assert.equal(await page.locator('.tile').count(), 11)
  const square = coord => page.locator(`[data-square="${coord}"]`).tap()
  await start('Chess')
  for (const at of ['f2', 'f3', 'e7', 'e5', 'g2', 'g4', 'd8', 'h4']) await square(at)
  await leave('Player 2 wins!')
  await start('Chinese Chess')
  await square('b0')
  await square('c2')
  await tap('Flip board')
  await page.locator('[data-square="c2"] .chinese-man').waitFor()
  await tap('Undo')
  await page.locator('[data-square="b0"] .chinese-man').waitFor()
  await leave()
  await start('Gomoku')
  for (const at of [112, 97, 113, 98, 114, 99, 115, 100, 116]) await page.locator(`[data-point="${at}"]`).tap()
  await leave('Player 1 wins!')
  await start('Sun & Moon')
  for (const cell of [1, 4, 2, 5, 3]) await tap(`Square ${cell}`)
  await leave('Player 1 wins!')
  await start('Picnic Pairs')
  await matchCards(page)
  await leave(/Player [12] wins!/)
  await start('Pebble Garden')
  await tap('Player 1, cup 3: 2 stones')
  await page.getByText('Basket! Player 1 goes again.').waitFor()
  await tap('Player 1, cup 1: 2 stones')
  await page.getByText('Player 2, pick a cup.').waitFor()
  await leave()
  await start('Treasure Team')
  for (let step = 0; step < 5; step++) {
    await page.getByRole('button', { name: new RegExp(`^Fox square ${8 + step}\\b`) }).tap()
    await page.getByRole('button', { name: new RegExp(`^Bear square ${11 - step}\\b`) }).tap()
  }
  await tap('Next level')
  await page.locator('.game-heading').getByText('Explore · Level 2').waitFor()
  await leave()
  await start('Ready Set Wheels')
  await tap('Player 1 lane')
  await tap('Player 2 lane')
  await page.locator('.dash-board[data-phase="go"]').waitFor()
  await tap('Player 2 lane')
  await page.getByText('Player 2 scores!').waitFor()
  await leave()
  await start('Pocket Paddles')
  if (browser.browserType().name() === 'chromium') await checkTwoTouches(page)
  await tap('Serve')
  await page.getByText('Player 1 scores!').waitFor()
  await leave()
  for (const [game, opening] of [['Chess', ['a2', 'a3']], ['Chinese Chess', ['a3', 'a4']], ['Gomoku', [111]]]) {
    await tap(game)
    await dialog.getByRole('button', { name: 'Hard', exact: true }).tap()
    await tap('Play')
    const turn = side => page.locator(`.strategy-status [data-player="${side}"][aria-current="true"]`)
    await turn(1).waitFor()
    const board = page.locator('.strategy-board')
    const before = await board.locator('button').evaluateAll(items => items.map(el => el.ariaLabel))
    if (game === 'Gomoku') await board.locator(`[data-point="${opening[0]}"]`).tap()
    else for (const coord of opening) await square(coord)
    await turn(2).waitFor()
    if (game === 'Chess') {
      await tap('Pause')
      await tap('Resume')
    }
    await turn(1).waitFor({ timeout: 14000 })
    await tap('Undo')
    assert.deepEqual(await board.locator('button').evaluateAll(items => items.map(el => el.ariaLabel)), before)
    await leave()
  }
  assert.ok(page.url().endsWith('#two'))
  assert.deepEqual(faults, [])
  assert.equal(await page.locator('.warning').count(), 0)
  console.log(`${browser.browserType().name()} ${width}x${height}: 35 games, controls, sound settings and progress passed`)
  await page.close()
}

async function tablets(browser, url) {
  const sizes = [[820, 1180], [834, 1194], [834, 1210], [1024, 1366], [1032, 1376]]
  const rotations = sizes.flatMap(([width, height]) => [{ width, height }, { width: height, height: width }])
  const page = await browser.newPage({ viewport: rotations[0], isMobile: true, hasTouch: true })
  const faults = []
  page.on('pageerror', error => faults.push(error.message))
  await page.goto(url)
  await page.locator('.shelf').waitFor()
  const games = await page.locator('.tile-open').evaluateAll(items => items.map(item => item.getAttribute('aria-label')))
  assert.equal(games.length, 35)
  const tap = name => page.getByRole('button', { name, exact: true }).tap()
  for (const name of games) {
    await tap(name)
    const panel = page.getByRole('dialog')
    if (await panel.locator('.segments').count()) await panel.locator('.segments button').last().tap()
    if (await panel.locator('.level-choice').count()) {
      await panel.locator('.level-choice').tap()
      await panel.locator('.level-picker').first().locator('button').last().tap()
    }
    await panel.getByRole('button', { name: 'Play', exact: true }).tap()
    await page.locator('.play-stage .board').waitFor()
    await checkIndependentPlay(page)
    const round = await page.locator('.game-heading').innerText()
    for (const viewport of rotations) {
      await page.setViewportSize(viewport)
      const issues = await page.evaluate(() => {
        const problems = []
        const box = selector => document.querySelector(selector).getBoundingClientRect()
        const board = box('.board'), tools = box('.tools')
        if (Math.min(board.width, board.height) < 400) problems.push('undersized board')
        if (innerWidth > innerHeight ? tools.left < board.right - 1 : tools.top < board.bottom - 1) problems.push('overlap')
        for (const target of document.querySelectorAll('.top,.board,.tools,.status,.tools button,.status button')) {
          const r = target.getBoundingClientRect()
          if (r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) {
            problems.push(`${target.className} outside viewport`)
          }
        }
        if (document.documentElement.scrollWidth > innerWidth) problems.push('horizontal scroll')
        return problems
      })
      assert.deepEqual(issues, [], `${name} ${viewport.width}x${viewport.height}: ${issues.join(', ')}`)
    }
    assert.equal(await page.locator('.game-heading').innerText(), round)
    await tap('Pause')
    await panel.getByRole('button', { name: 'All games', exact: true }).tap()
    await page.locator('.shelf').waitFor()
  }
  assert.deepEqual(faults, [])
  console.log(`${games.length * rotations.length} tablet layouts passed with rotation and pause controls`)
  await page.close()
}

const server = process.env.ARCADE_URL ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = process.env.ARCADE_URL ?? server.resolvedUrls.local[0]
try {
  const tablet = process.argv.includes('--tablet')
  for (const engine of tablet ? [webkit] : [webkit, chromium]) {
    const browser = await engine.launch()
    try {
      if (tablet) {
        await tablets(browser, url)
        await play(browser, url, 820, 1180, 'light')
        await play(browser, url, 1376, 1032, 'dark')
      } else if (engine === webkit) await play(browser, url, 390, 844, 'light')
      else await play(browser, url, 360, 740, 'dark')
    } finally {
      await browser.close()
    }
  }
} finally {
  if (server) await new Promise(resolve => server.httpServer.close(resolve))
}
