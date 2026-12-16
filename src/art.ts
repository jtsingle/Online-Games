import pairs from './art/pairs.webp'
import snake from './art/snake.webp'
import bricks from './art/bricks.webp'
import maze from './art/maze.webp'
import bubbles from './art/bubbles.webp'
import jigsaw from './art/jigsaw.webp'
import dots from './art/dots.webp'
import four from './art/four.webp'
import runner from './art/runner.webp'
import numbers from './art/numbers.webp'
import sudoku from './art/sudoku.webp'
import words from './art/words.webp'
import orchard from './art/orchard.webp'
import drive from './art/drive.webp'
import wash from './art/wash.webp'
import garage from './art/garage.webp'
import park from './art/park.webp'
import truck from './art/truck.webp'
import delivery from './art/delivery.webp'
import race from './art/race.webp'
import road from './art/road.webp'
import horns from './art/horns.webp'
import tow from './art/tow.webp'
import traffic from './art/traffic.webp'
import bus from './art/bus.webp'
import wheels from './art/wheels.webp'
import paddles from './art/paddles.webp'
import three from './art/three.webp'
import treasure from './art/treasure.webp'
import picnic from './art/picnic.webp'
import pebbles from './art/pebbles.webp'

export const covers = {
  pairs, snake, bricks, maze, bubbles, jigsaw, dots, four, runner, numbers, sudoku, words,
  drive, wash, garage, park, truck, delivery,
  race, road, horns, tow, traffic, bus,
  wheels, paddles, three, treasure, picnic, pebbles,
}
export const pictures = [
  runner, pairs, orchard, maze, bubbles, words, bricks, sudoku, numbers, dots, four, jigsaw,
  drive, wash, garage, park, truck, delivery, race, road, horns, tow, traffic, bus,
]
export type GameId = keyof typeof covers
export { orchard }
