import assert from 'node:assert/strict'
import test from 'node:test'
import { directions, neighbor, range, seeded } from '../src/games/grid.ts'
import { advanceSnake, grove, newSnake } from '../src/games/orchard.ts'
import { newBricks, serve, tickBricks } from '../src/games/brickEngine.ts'
import { newRun, jump, tickRun, bunnyX } from '../src/games/clouds.ts'
import { chooseColumn, drawEdge, dropDisc, fourLine, newBoxes } from '../src/games/duels.ts'
import { bestCluster, cluster, makeMaze, noMoves, refill, slide } from '../src/games/puzzles.ts'
import { countSolutions, sudokuGrid } from '../src/games/sudokuGrid.ts'
import { wordBoard } from '../src/games/wordSearch.ts'
import { emptyLot, parkAt, parkingLot } from '../src/games/cars/lots.ts'
import { driveStep, truckStep } from '../src/games/cars/tracks.ts'

test('each parking lot can be completed in both guided and free drawing modes', () => {
  for (let level = 1; level <= 12; level++) for (const guided of [true, false]) {
    const lot = parkingLot(level)
    let state = emptyLot(lot)
    for (const route of lot.paths) for (const cell of route.slice(1)) state = parkAt(lot, state, cell, guided)
    assert.equal(state.complete, true, `Lot ${level}`)
    assert.deepEqual(state.travel, lot.paths)
  }
})

test('gentle car games wait indefinitely, then accept a single correct tap', () => {
  for (let level = 1; level <= 12; level++) {
    const star = driveStep(250, 4, 0, 2, 0, level)
    assert.equal(star.missed, false)
    assert.equal(star.hit, false)
    assert.ok(driveStep(star.y, .02, 2, 2, 0, level).hit)
    for (const hz of [30, 60, 120]) {
      let truck = truckStep(234, 0, 10, level, 0)
      assert.ok(truck.waiting)
      truck = truckStep(truck.distance, .001, 1 / hz, level, 0)
      for (let i = 0; i < hz && !truck.hit; i++) truck = truckStep(truck.distance, truck.jump, 1 / hz, level, 0)
      assert.ok(truck.hit)
    }
  }
})

test('all orchards have a safe first apple and no unreachable fruit squares', () => {
  const layout = new Set()
  for (let level = 1; level <= 24; level++) {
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
  assert.equal(layout.size, 24)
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

test('all 24 brick layouts are distinct and clearable by moving the paddle', () => {
  const layouts = new Set()
  for (let level = 1; level <= 24; level++) {
    let game = serve(newBricks(level, 0))
    layouts.add(game.blocks.map(b => `${b.x},${b.y}`).join(':'))
    for (let frame = 0; frame < 280 * 60 && game.status === 'moving'; frame++) {
      game = tickBricks(game, 1 / 60, game.ball.x + Math.sin(frame / 57) * 29).next
    }
    assert.equal(game.status, 'won', `Brick Bounce ${level}`)
  }
  assert.equal(layouts.size, 24)
})

test('each Cloud Hop route can be finished with single, well-timed jumps', () => {
  for (const hz of [30, 60, 120]) {
    for (const mode of [0, 1]) {
      for (let level = 1; level <= 12; level++) {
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
    for (let level = 1; level <= 12; level++) {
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

test('maze hints reach the star without crossing walls or getting stuck', () => {
  for (const mode of [0, 1]) for (let level = 1; level <= 18; level++) {
    const maze = makeMaze(level, mode)
    for (const start of range(maze.paths.length)) {
      let cell = start
      for (let n = 0; cell !== maze.goal && n < maze.paths.length; n++) {
        const next = maze.hints[cell]
        assert.ok(maze.paths[cell].has(next) && maze.paths[next].has(cell))
        cell = next
      }
      assert.equal(cell, maze.goal)
    }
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
