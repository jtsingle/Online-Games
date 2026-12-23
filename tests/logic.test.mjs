import assert from 'node:assert/strict'
import test from 'node:test'
import { directions, neighbor, range, seeded } from '../src/games/grid.ts'
import { record } from '../src/progress.ts'
import { mergeStatus, readStatus } from '../src/playStatus.ts'
import { advanceSnake, grove, newSnake } from '../src/games/orchard.ts'
import { newBricks, serve, tickBricks } from '../src/games/brickEngine.ts'
import { blockNames, newBlockout, serveBlockout, tickBlockout } from '../src/games/blockoutEngine.ts'
import { newRun, jump, tickRun, bunnyX } from '../src/games/clouds.ts'
import { boxChains, chainBoard, chooseColumn, chooseEdge, discOpening, discPuzzles, drawEdge, dropDisc, fourLine, newBoxes } from '../src/games/duels.ts'
import { bestCluster, cluster, garden, makeMaze, mergeBoards, noMoves, pairBoards, refill, slide } from '../src/games/puzzles.ts'
import { countSolutions, sudokuGrid } from '../src/games/sudokuGrid.ts'
import { wordBoard } from '../src/games/wordSearch.ts'
import { emptyLot, lotCount, parkAt, parkingLot } from '../src/games/cars/lots.ts'
import { driveStep, starLane, truckStep } from '../src/games/cars/tracks.ts'
import { deliveryOrder, washSpots } from '../src/games/cars/jobs.ts'
import { boost, canBoost, circuit, raceStep, startingLine } from '../src/games/cars/racing.ts'
import { rescueMaps, roadPlans, roadPuzzle, rotateRoad, routeTo, town } from '../src/games/cars/streets.ts'
import { award, tapLane } from '../src/games/two/lights.ts'
import { court, rally, serveBall } from '../src/games/two/court.ts'
import { plantGarden, sow } from '../src/games/two/garden.ts'
import { explore, guide, islands, landing, nearby } from '../src/games/two/islands.ts'
import { lessons, drivingRoute, parked, steering, exitLots, vehicles, exitRoute, slides, escaped } from '../src/games/cars/parkingRules.ts'
import { western, chinese, advance, repeated, royalChoice } from '../src/games/strategy/royal.ts'
import { armyMoves, inCheck, moveArmy, startingArmy } from '../src/games/strategy/xiangqi.ts'
import { fiveInARow, stoneChoice } from '../src/games/strategy/gomoku.ts'

test('even Easy takes a checkmate and stops a single immediate Gomoku win', () => {
  const mate = western('8/8/8/8/8/5k2/2q5/7K b - - 0 1')
  const trap = chinese(Object.assign(Array(90).fill(''), { 3: 'r', 4: 'k', 77: 'r', 40: 'p', 85: 'K' }), 2)
  const board = Array(225).fill(0)
  board.fill(1, 0, 4)
  const random = () => .75
  assert.deepEqual([royalChoice(mate, 1, random).san, stoneChoice(board, 2, 1, random)], ['Qg2#', 4])
  assert.equal(advance(trap, royalChoice(trap, 1, random)).ending?.winner, 2)
})

test('rematches vary sound opening replies in all three strategy games', () => {
  const chess = western('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1')
  const army = chinese()
  const centralCannon = advance(army, army.moves.find(m => m.from === 64 && m.to === 67))
  const board = Array(225).fill(0)
  board[112] = 1
  for (const level of [1, 2, 3]) {
    const replies = [0, .49, .95].map(value => {
      const random = () => value
      const first = royalChoice(chess, level, random)
      const second = royalChoice(centralCannon, level, random)
      const stone = stoneChoice(board, 2, level, random)
      assert.ok(['e5', 'c5', 'e6', 'c6', 'd5', 'd6', 'Nf6', 'g6'].includes(first.san))
      assert.ok(centralCannon.moves.includes(second) && !centralCannon.cells[second.to])
      assert.ok(stone !== 112 && Math.abs(stone % 15 - 7) <= 1 && Math.abs(Math.floor(stone / 15) - 7) <= 1)
      return [first.san, `${second.from}-${second.to}`, stone]
    })
    for (const game of [0, 1, 2]) assert.ok(new Set(replies.map(r => r[game])).size > 1)
  }
  const kingsPawn = ['e5', 'Nf3'].reduce((p, san) => advance(p, p.moves.find(m => m.san === san)), chess)
  const continuations = [0, .49, .95].map(f => royalChoice(kingsPawn, 3, () => f).san)
  assert.ok(continuations.every(m => ['Nf6', 'Nc6', 'd6'].includes(m)) && new Set(continuations).size > 1)
})

test('Hard forces mate in two instead of chasing checks in Chess and Chinese Chess', () => {
  const chess = western('8/8/8/8/5k2/8/2q5/7K b - - 0 1')
  const xiangqi = chinese(Object.assign(Array(90).fill(''), { 3: 'r', 4: 'k', 9: 'r', 49: 'P', 85: 'K' }), 2)
  for (const root of [chess, xiangqi]) {
    const chosen = royalChoice(root, 3, () => .5)
    const reply = advance(root, chosen)
    assert.ok(reply.moves.length > 0)
    for (const response of reply.moves) {
      const next = advance(reply, response)
      assert.ok(next.moves.some(m => advance(next, m).ending?.winner === 2), `${root.kind} missed the forced win`)
    }
  }
})

test('Hard Gomoku prevents a two-ended four rather than starting an unrelated line', () => {
  const board = Array(225).fill(0)
  for (const i of [51, 55, 52, 65, 93, 56]) board[i] = 1
  for (const i of [130, 154, 99, 113, 124]) board[i] = 2
  const choice = stoneChoice(board, 2, 3, () => .5)
  // Black can play 79 between 65 and 93, then win at either 37 or 107.
  assert.ok([37, 79, 107].includes(choice), `Ignored the fork at 79 to play ${choice}`)
})

test('cross-device saves keep both wins, the best score and untouched games', () => {
  const games = [{ id: 'school', modes: [{ levels: 12 }] }, { id: 'pairs', modes: [{ levels: 18 }] }]
  const remote = readStatus({
    modes: { school: 0, pairs: 0 },
    stages: { 'school:0': { next: 1, best: 80, cleared: [2] }, 'pairs:0': { next: 5, best: 10, cleared: [4] } },
  }, games)
  const edit = record({ modes: {}, stages: {} }, games[0], 0, 1, { cleared: true, score: 50 })
  const merged = mergeStatus(remote, edit, games)
  assert.deepEqual(merged.stages['school:0'], { next: 3, best: 80, cleared: [2, 1] })
  assert.deepEqual(merged.stages['pairs:0'], remote.stages['pairs:0'])
  assert.deepEqual(merged.modes, remote.modes)
  assert.deepEqual(mergeStatus(merged, edit, games), merged)
})

test('cloud saves reject unknown modes, invalid levels and device preferences', () => {
  const games = [{ id: 'school', modes: [{ levels: 12 }] }]
  const status = { modes: { school: 0 }, stages: {} }
  assert.throws(() => readStatus({ ...status, modes: { school: 9 } }, games))
  assert.throws(() => readStatus({ ...status, stages: { 'school:0': { next: 1, cleared: [13], best: 0 } } }, games))
  assert.throws(() => readStatus({ ...status, favorites: ['school'] }, games))
})

test('every parking lesson and sliding lot has a legal solution without overlap', () => {
  for (const lesson of lessons) {
    let car = lesson.start
    assert.ok(!parked(lesson, car))
    for (const move of drivingRoute(lesson, car)) {
      car = steering(lesson, car).find(option => option.move === move).state
      const front = neighbor(car.rear, 6, directions[car.direction])
      assert.ok(front >= 0 && !lesson.cones.includes(front) && !lesson.cones.includes(car.rear))
    }
    assert.ok(parked(lesson, car))
  }
  for (const layout of exitLots) {
    let cars = vehicles(layout)
    assert.ok(!escaped(cars))
    for (const { car, by } of exitRoute(cars)) {
      cars = slides(cars).find(option => option.move.car === car && option.move.by === by).state
      const occupied = cars.flatMap(v => range(v.length).map(i => v.at + i * v.step))
      assert.equal(new Set(occupied).size, occupied.length)
      assert.ok(occupied.every(i => i >= 0 && i < 36))
    }
    assert.ok(escaped(cars))
  }
})

test('chess handles promotion choice, castling, en passant, checkmate and repetition', () => {
  const play = (position, san) => advance(position, position.moves.find(move => move.san === san))
  const promo = western('4k3/P7/8/8/8/8/8/4K3 w - - 0 1')
  assert.deepEqual(promo.moves.filter(m => m.from === 8).map(m => m.promotion).sort(), ['b', 'n', 'q', 'r'])
  const castle = ['e4', 'e5', 'Nf3', 'Nc6', 'Be2', 'Nf6', 'O-O'].reduce(play, western())
  assert.deepEqual(castle.cells.slice(61), ['R', 'K', ''])
  const ep = ['e4', 'a6', 'e5', 'd5', 'exd6'].reduce(play, western())
  assert.equal(ep.cells[19], 'P')
  assert.equal(ep.cells[27], '')
  const threatened = ['f3', 'e5', 'g4'].reduce(play, western())
  assert.equal(advance(threatened, royalChoice(threatened, 3)).ending.winner, 2)
  const history = [western()]
  for (const san of ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']) {
    history.push(play(history.at(-1), san))
  }
  assert.equal(repeated(history.slice(0, -1), history.at(-1)).winner, 0)
})

test('Chinese chess keeps generals shielded, respects horse legs, river and cannon screens', () => {
  const setup = pieces => Object.assign(Array(90).fill(''), { 4: 'k', 85: 'K' }, pieces)
  const options = (board, from) => armyMoves(board, 1).filter(m => m.from === from).map(m => m.to)
  const shield = setup({ 40: 'R' })
  assert.ok(!options(shield, 40).includes(39))
  assert.ok(inCheck(moveArmy(shield, 40, 39), 1))
  const blocked = setup({ 49: 'P', 82: 'H', 73: 'P', 47: 'E', 57: 'P' })
  assert.ok(!options(blocked, 82).includes(65))
  assert.ok(!options(blocked, 47).includes(31) && !options(blocked, 47).includes(67))
  assert.ok(!options(blocked, 49).includes(50))
  const screened = setup({ 49: 'P', 64: 'C', 37: 'P', 10: 'r' })
  assert.ok(options(screened, 64).includes(10))
  screened[37] = ''
  assert.ok(!options(screened, 64).includes(10))
  const start = armyMoves(startingArmy, 1)
  const replies = start.reduce((n, m) => n + armyMoves(moveArmy(startingArmy, m.from, m.to), 2).length, 0)
  assert.deepEqual([start.length, replies], [44, 1920])
  const trapped = chinese(setup({ 12: 'R', 14: 'R', 49: 'P' }), 2)
  assert.equal(trapped.check, false)
  assert.equal(trapped.ending.winner, 1)
})

test('freestyle Gomoku blocks threats and prioritizes a winning line without wrapping rows', () => {
  const board = Array(225).fill(0)
  for (const i of [0, 1, 2, 3]) board[i] = 1
  for (const mode of [2, 3]) assert.equal(stoneChoice(board, 2, mode), 4)
  for (const i of [45, 61, 77, 93]) board[i] = 2
  for (const mode of [1, 2, 3]) assert.equal(stoneChoice(board, 2, mode), 109)
  board[109] = 2
  assert.deepEqual(fiveInARow(board), [45, 61, 77, 93, 109])
  board.fill(0)
  board.fill(1, 13, 18)
  assert.equal(fiveInARow(board), undefined)
})

test('opposite fingers within 50 ms tie; an early tap only costs a point in Cup mode', () => {
  const ready = tapLane({ phase: 'ready', first: 0 }, 1, 0)
  assert.equal(tapLane(ready, 1, 20), ready)
  const early = tapLane(tapLane(ready, 2, 30), 1, 45)
  assert.equal(award(early, false).point, 0)
  assert.equal(award(early, true).point, 2)
  const first = tapLane({ phase: 'go' }, 2, 500)
  assert.equal(award(tapLane(first, 1, 550), true).point, 0)
  assert.equal(award(tapLane(first, 1, 551), true).point, 2)
})

test('both halves return shots at the paddle edge, and missing gives the other player a point', () => {
  for (const round of [0, 1]) {
    const ball = serveBall(0, round)
    ball.y = round ? court.height - court.inset - 11 : court.inset + 11
    const paddles = round ? [160, 70] : [70, 160]
    const hit = rally(ball, paddles, 88, .04)
    assert.equal(hit.bounced, true)
    assert.ok(hit.ball.vy * ball.vy < 0)
    let miss = rally(ball, paddles.reverse(), 88, .04)
    for (let i = 0; !miss.point && i < 30; i++) miss = rally(miss.ball, paddles, 88, .04)
    assert.equal(miss.point, round + 1)
  }
})

test('sowing awards another turn, skips the opposite basket, and sweeps both rows after a capture', () => {
  const sprout = plantGarden(false)
  const bonus = sow(sprout, 2)
  assert.ok(bonus.extra)
  assert.equal(bonus.next.turn, 1)
  const wrap = sow({ ...sprout, cups: [1, 0, 0, 6, 0, 2, 2, 2, 2, 1] }, 3)
  assert.deepEqual(wrap.drops.map(drop => drop.at), [4, 5, 6, 7, 8, 0])
  const capture = sow({ ...plantGarden(true), cups: [1, 0, 0, 0, 0, 8, 1, 2, 1, 4, 1, 12] }, 0)
  assert.equal(capture.captured, 5)
  assert.equal(capture.done, true)
  assert.deepEqual(capture.next.cups, [0, 0, 0, 0, 0, 13, 0, 0, 0, 0, 0, 17])
})

test('both explorers can reach the keys and unlock the route to both stars', () => {
  for (const shores of islands) {
    for (const shore of shores) {
      const reachable = new Set([shore.indexOf('S')])
      for (const at of reachable) for (const step of nearby(shore, at, false)) reachable.add(step)
      assert.ok(reachable.has(shore.indexOf('K')))
      assert.ok(!reachable.has(shore.indexOf('T')))
    }
    let team = landing(shores)
    for (let i = 0; i < 64; i++) {
      const move = explore(shores, team, guide(shores, team))
      team = move.team
      if (move.done) break
    }
    assert.ok(team.keys.every(Boolean))
    assert.ok(team.positions.every((position, i) => shores[i][position] === 'T'))
  }
})

test('rookie races wait for a tap; timely boosts win either mode on every circuit', () => {
  for (let level = 1; level <= 12; level++) for (const sprint of [false, true]) {
    const track = circuit(level, sprint)
    let race = startingLine
    for (let i = 0; i < 1800 && race.car < track.laps && race.rival < track.laps; i++) {
      race = raceStep(track, race, 1 / 30)
      if (!canBoost(track, race) || (!sprint && race.car !== track.gates[race.gate])) continue
      if (!sprint) assert.deepEqual(raceStep(track, race, 60), race)
      race = boost(track, race)
      assert.equal(boost(track, race), race)
    }
    assert.equal(race.car, track.laps)
    assert.equal(race.boosts, track.gates.length)
  }
  const track = circuit(1, true)
  const missed = raceStep(track, startingLine, 30)
  assert.equal(missed.rival, 1)
  assert.ok(missed.car < 1)
})

test('no road starts solved, and rotations alone can connect every tile', () => {
  for (let level = 1; level <= roadPlans.length; level++) for (const mode of [0, 1]) {
    const { tiles, size, route, solution } = roadPuzzle(level, mode)
    const travel = () => routeTo(tiles, size, route[0], route.at(-1))
    assert.notEqual(travel().length, route.length)
    for (const i of route.slice(1, -1)) {
      for (let n = 0; n < 3 && tiles[i] !== solution[i]; n++) tiles[i] = rotateRoad(tiles[i])
    }
    assert.deepEqual(travel(), route)
  }
})

test('each tow job has a walkable route from the last stop and back to the garage', () => {
  for (let level = 1; level <= rescueMaps.length; level++) {
    const { tiles, size, start, garage, jobs } = town(level)
    let cell = start
    assert.ok(jobs.length > 0)
    for (const car of jobs) for (const target of [car, garage]) {
      const path = routeTo(tiles, size, cell, target)
      assert.ok(path.length >= 2)
      for (const next of path.slice(1)) {
        assert.ok(tiles[next] && directions.some(dir => neighbor(cell, size, dir) === next))
        cell = next
      }
      assert.equal(cell, target)
    }
  }
})

test('each parking lot can be completed with nonintersecting paths', () => {
  for (let level = 1; level <= lotCount; level++) {
    const lot = parkingLot(level)
    const occupied = [...lot.paths.flat(), ...lot.trees]
    assert.equal(new Set(occupied).size, occupied.length)
    let state = emptyLot(lot)
    for (const route of lot.paths) for (const cell of route.slice(1)) state = parkAt(lot, state, cell)
    assert.equal(state.complete, true, `Lot ${level}`)
    assert.deepEqual(state.travel, lot.paths)
  }
})

test('a car can take a legal detour rather than the original predefined route', () => {
  const lot = parkingLot(1)
  let state = emptyLot(lot)
  for (const cell of [13, 9, 8, 4, 0, 11, 7, 3]) state = parkAt(lot, state, cell)
  assert.equal(state.complete, true)
  assert.deepEqual(state.travel[0], [12, 13, 9, 8, 4, 0])
})

test('gentle car games wait indefinitely, then accept a single correct tap', () => {
  for (let level = 1; level <= 24; level++) {
    const star = driveStep(250, 4, 0, 2, 0, level)
    assert.equal(star.missed, false)
    assert.equal(star.hit, false)
    assert.ok(driveStep(star.y, .02, 2, 2, 0, level).hit)
    for (const hz of [30, 60, 120]) for (let i = 0; i < 3 + Math.ceil(level / 2); i++) {
      let truck = truckStep(234, 0, 10, level, 0, i)
      assert.ok(truck.waiting)
      truck = truckStep(truck.distance, .001, 1 / hz, level, 0, i)
      for (let frame = 0; frame < hz && !truck.hit; frame++) truck = truckStep(truck.distance, truck.jump, 1 / hz, level, 0, i)
      assert.ok(truck.hit)
    }
  }
})

test('additional routes have distinct steering, reachable wash spots and unambiguous deliveries', () => {
  const routes = new Set()
  const patterns = new Set()
  for (let i = 0; i < 12; i++) {
    const route = range(17 + i).map(turn => starLane(turn, 13 + i))
    assert.ok(route.every(lane => [0, 1, 2].includes(lane)))
    routes.add(route.slice(0, 10).join(''))
    const spots = washSpots(9 + i)
    patterns.add(JSON.stringify(spots))
    for (const [x, y] of spots) {
      assert.ok(x >= 25 && x <= 335 && y >= 25 && y <= 263)
      assert.equal(spots.filter(([a, b]) => Math.hypot(a - x, b - y) < 49).length, 1)
    }
    for (let turn = 0; turn < 2 + Math.ceil((11 + i) / 2); turn++) {
      const { homes, item } = deliveryOrder(11 + i, turn)
      assert.equal(homes.filter(symbol => symbol === item).length, 1)
    }
  }
  assert.equal(routes.size, 12)
  assert.equal(patterns.size, 12)
})

test('all orchards have a safe first apple and no unreachable fruit squares', () => {
  const layout = new Set()
  for (let level = 1; level <= 36; level++) {
    const map = grove(level, 1)
    layout.add(`${map.size}:${[...map.rocks].sort().join(',')}`)
    const seen = new Set([map.start[0]])
    for (const cell of seen) {
      for (const dir of directions) {
        const next = neighbor(cell, map.size, dir)
        if (next >= 0 && !map.rocks.has(next)) seen.add(next)
      }
    }
    assert.equal(seen.size, map.open.length)
    let snake = newSnake(map)
    for (let i = 0; i < 3; i++) snake = advanceSnake(map, snake, 'right', seeded(level))
    assert.equal(snake.eaten, 1)
    assert.ok(seen.has(snake.apple) && !snake.body.includes(snake.apple))
    assert.equal(advanceSnake(map, { ...snake, eaten: map.target - 1, apple: snake.body[0] + 1 }, 'right').status, 'won')
  }
  assert.equal(layout.size, 36)
})

test('gentle edges wrap, classic costs a heart and endless ends on a crash', () => {
  for (const mode of [0, 1, 2]) {
    const map = grove(1, mode)
    const snake = { ...newSnake(map), body: [map.size - 1, map.size - 2] }
    const next = advanceSnake(map, snake, 'right')
    if (!mode) assert.equal(next.body[0], 0)
    else assert.equal(next.status, mode === 1 ? 'retry' : 'lost')
  }
})

test('all 36 brick layouts are distinct and clearable by moving the paddle', () => {
  const layouts = new Set()
  for (let level = 1; level <= 36; level++) {
    let game = serve(newBricks(level, 0))
    layouts.add(game.blocks.map(b => `${b.x},${b.y}`).join(':'))
    for (let frame = 0; frame < 280 * 60 && game.status === 'moving'; frame++) {
      game = tickBricks(game, 1 / 60, game.ball.x + Math.sin(frame / 57) * 29).next
    }
    assert.equal(game.status, 'won', `Brick Bounce ${level}`)
  }
  assert.equal(layouts.size, 36)
})

test('Block Party has 24 named layouts with gentle and classic difficulty', () => {
  assert.equal(blockNames.length, 24)
  const layouts = new Set()
  for (let level = 1; level <= 24; level++) {
    const gentle = newBlockout(level, 0)
    const classic = newBlockout(level, 1)
    layouts.add(gentle.blocks.map(b => `${b.x},${b.y}`).join(':'))
    assert.equal(gentle.lives, 5)
    assert.equal(classic.lives, 3)
    assert.ok(gentle.blocks.length > 0)
  }
  assert.equal(layouts.size, 24)
  const started = serveBlockout(newBlockout(1, 0))
  assert.equal(started.status, 'moving')
  assert.ok(started.ball.vy < 0)
  assert.equal(tickBlockout(started, 1 / 60, started.ball.x).next.status, 'moving')
})

test('each Cloud Hop route can be finished with single, well-timed jumps', () => {
  for (const hz of [30, 60, 120]) {
    for (const mode of [0, 1]) {
      for (let level = 1; level <= 24; level++) {
        let run = jump(newRun(level, mode))
        for (let frame = 0; frame < 90 * hz && run.status === 'moving'; frame++) {
          const cloud = run.clouds.find(c => c.x + c.width >= bunnyX - 8)
          if (!run.jumps && cloud.x + cloud.width - bunnyX < 15) run = jump(run)
          run = tickRun(run, 1 / hz)
        }
        assert.equal(run.status, 'won', `mode ${mode}, level ${level}, ${hz} Hz`)
      }
    }
  }
})

test('each Sudoku has a unique solution and each word has a straight path', () => {
  for (const mode of [0, 1, 2]) {
    for (let level = 1; level <= 24; level++) {
      const { givens, answer, size } = sudokuGrid(mode, level)
      assert.equal(countSolutions(givens, size), 1)
      assert.equal(countSolutions(answer, size), 1)
      assert.ok(givens.every((value, i) => !value || value === answer[i]))
      const board = wordBoard(mode, level)
      for (const word of board.words) {
        const path = board.paths[word]
        assert.equal(path.map(i => board.letters[i]).join(''), word)
        assert.ok(path.slice(1).every((pos, i) => pos - path[i] === path[1] - path[0]))
      }
    }
  }
})

test('the star is reachable from every square through two-way maze paths', () => {
  for (const mode of [0, 1]) for (let level = 1; level <= 30; level++) {
    const maze = makeMaze(level, mode)
    assert.notEqual(maze.start, maze.goal)
    const reachable = new Set([maze.goal])
    for (const cell of reachable) {
      for (const next of maze.paths[cell]) {
        assert.ok(maze.paths[next].has(cell))
        reachable.add(next)
      }
    }
    assert.equal(reachable.size, maze.paths.length)
  }
})

test('themed decks have distinct pairs, and popping the largest groups can clear the bonus gardens', () => {
  for (const { count, faces } of pairBoards) {
    assert.ok(new Set(faces).size >= count)
  }
  for (let level = 19; level <= 30; level++) {
    const { size, colors, target, bonus, moves, random } = garden(level)
    let cells = refill([], new Set(range(size * size)), size, colors, random(0))
    let progress = 0
    for (let turn = 1; turn <= moves && progress < target; turn++) {
      const group = bestCluster(cells, size)
      assert.ok(group.size >= 2 && cells.every(color => color >= 0 && color < 5))
      progress += group.size * (cells[[...group][0]] === bonus ? 2 : 1)
      cells = refill(cells, group, size, colors, random(turn))
    }
    assert.ok(progress >= target, `Garden ${level}`)
  }
})

test('each no-spawn number puzzle can be merged to one tile', () => {
  for (const board of mergeBoards) {
    const frontier = [board]
    const visited = new Set([board.join()])
    const goal = board.reduce((sum, n) => sum + n, 0)
    let solved = false
    for (const cells of frontier) {
      if (cells.includes(goal)) { solved = true; break }
      for (const direction of directions) {
        const { next } = slide(cells, direction)
        const key = next.join()
        if (visited.has(key)) continue
        visited.add(key)
        frontier.push(next)
      }
    }
    assert.ok(solved, `Unsolvable board ${board.join()}`)
  }
})

test('one move cannot merge a tile twice; full boards may still have moves', () => {
  const grid = [2, 2, 4, 0, 4, 4, 4, 4, ...Array(8).fill(0)]
  const move = slide(grid, 'left')
  assert.deepEqual(move.next.slice(0, 8), [4, 4, 0, 0, 8, 8, 0, 0])
  assert.equal(move.points, 20)
  assert.equal(noMoves(Array(16).fill(2)), false)
  assert.equal(noMoves(Array.from({ length: 16 }, (_, i) => 2 ** (i + 1))), true)
})

test('bubbles only join on sides; refill preserves gravity and a legal move', () => {
  const grid = [0, 1, 2, 1, 1, 0, 2, 2, 1]
  const group = cluster(grid, 3, 1)
  assert.deepEqual([...group].sort(), [1, 3, 4])
  const next = refill(grid, group, 3, 3, seeded(17))
  assert.deepEqual(next.slice(6), [2, 2, 1])
  assert.equal(next[3], 0)
  assert.ok(bestCluster(next, 3).size >= 2)
})

test('every box chain has a scoring move until the entire board is filled', () => {
  for (let level = 1; level <= boxChains.length; level++) {
    let state = chainBoard(level)
    while (state.edges.includes(0)) {
      const next = drawEdge(state, chooseEdge(state))
      assert.ok(next.owners.filter(Boolean).length > state.owners.filter(Boolean).length)
      assert.equal(next.player, 1)
      state = next
    }
    assert.ok(state.owners.every(owner => owner === 1))
  }
})

test('disc puzzles have a forced win within the move budget against every legal reply', () => {
  const legal = board => range(7).filter(i => !board[i])
  for (let level = 1; level <= discPuzzles.length; level++) {
    const { cells, limit } = discOpening(level)
    assert.ok(!fourLine(cells))
    const solvable = legal(cells).some(start => {
      const first = dropDisc(cells, start, 1)
      if (fourLine(first)) return true
      return limit === 2 && legal(first).every(col => {
        const reply = dropDisc(first, col, 2)
        return !fourLine(reply) && legal(reply).some(end => fourLine(dropDisc(reply, end, 1)))
      })
    })
    assert.ok(solvable, `Puzzle ${level}`)
  }
})

test('the shared last side can claim two boxes without giving up the turn', () => {
  let state = newBoxes(2)
  for (const edge of [0, 1, 2, 3, 6, 8]) state = drawEdge(state, edge)
  const next = drawEdge(state, 7)
  assert.deepEqual(next.owners, [state.player, state.player, 0, 0])
  assert.equal(next.player, state.player)
  assert.equal(drawEdge(next, 7), next)
})

test('four-in-a-row detects diagonals, respects gravity and blocks immediate wins', () => {
  let cells = Array(42).fill(0)
  for (const col of [0, 1, 2]) cells = dropDisc(cells, col, 1)
  assert.equal(chooseColumn(cells, true), 3)
  for (const i of [29, 23, 17]) cells[i] = 1
  assert.deepEqual(fourLine(cells), [17, 23, 29, 35])
})
