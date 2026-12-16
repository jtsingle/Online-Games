import type { Game } from './model'
import { Pairs } from './games/Pairs'
import { Snake } from './games/Snake'
import { Bricks } from './games/Bricks'
import { Maze } from './games/Maze'
import { Bubbles } from './games/Bubbles'
import { Jigsaw } from './games/Jigsaw'
import { Dots } from './games/Dots'
import { Four } from './games/Four'
import { Runner } from './games/Runner'
import { Numbers } from './games/Numbers'
import { Sudoku } from './games/Sudoku'
import { Words } from './games/Words'
import { classicTargets, pairBoards, targets } from './games/puzzles'
import { brickPictures } from './games/brickEngine'
import { boxChains, discPuzzles } from './games/duels'
import { neighborhoods } from './games/cars/jobs'
import { lotCount } from './games/cars/lots'
import { wordThemes } from './games/wordSearch'
import { pictures } from './art'
import { StarDrive } from './games/cars/StarDrive'
import { CarWash } from './games/cars/CarWash'
import { Garage } from './games/cars/Garage'
import { Parking } from './games/cars/Parking'
import { Truck } from './games/cars/Truck'
import { Delivery } from './games/cars/Delivery'
import { PocketRacers } from './games/cars/PocketRacers'
import { RoadBuilder } from './games/cars/RoadBuilder'
import { HornParade } from './games/cars/HornParade'
import { TowTruck } from './games/cars/TowTruck'
import { TrafficTown } from './games/cars/TrafficTown'
import { CountingBus } from './games/cars/CountingBus'
import { roadPlans, rescueMaps } from './games/cars/streets'
import { ReadySetWheels } from './games/two/ReadySetWheels'
import { PocketPaddles } from './games/two/PocketPaddles'
import { SunMoon } from './games/two/SunMoon'
import { PicnicPairs } from './games/two/PicnicPairs'
import { PebbleGarden } from './games/two/PebbleGarden'
import { TreasureTeam } from './games/two/TreasureTeam'
import { islands } from './games/two/islands'
import { ParkingSchool } from './games/cars/ParkingSchool'
import { LotEscape } from './games/cars/LotEscape'
import { exitLots, lessons } from './games/cars/parkingRules'
import { ChessGame, Gomoku, Xiangqi } from './games/strategy/Strategy'

function extended(previous: number, levels = previous + 12) {
  return { levels, newFrom: previous + 1 }
}

export const featured: Game = {
  id: 'snake', name: 'Orchard Snake', group: 'Arcade', tag: '36 levels', Play: Snake,
  how: 'Swipe or use the arrows to guide the snake to the apples. Avoid the stones and your tail.',
  modes: [
    { name: 'Gentle', ...extended(24), help: 'Slow and friendly. Edges wrap around. If you bump into something, just turn.' },
    { name: 'Classic', ...extended(24), help: 'Watch the edges! You have three hearts in each orchard.' },
    { name: 'Endless', levels: 1, help: 'One heart. The snake gets faster as you eat. Beat your best score!' },
  ],
  levelLabel: level => ['Apple Grove', 'River Bend', 'Hilltop Farm', 'Golden Valley', 'Stone Creek', 'Blossom Bay'][Math.floor((level - 1) / 6)],
}

export const carFeature: Game = {
  id: 'drive', name: 'Star Drive', group: 'Cars', tag: '24 roads', Play: StarDrive,
  how: 'Steer to the stars with the arrows or tap a lane on the road.',
  modes: [
    { name: 'Cruise', ...extended(12), help: 'The stars wait until you reach them. Follow the glowing arrow.' },
    { name: 'Rally', ...extended(12), help: 'Pick up speed and steer in time. You can miss two stars.' },
  ],
  levelLabel: level => level <= 12 ? '' : ['Sand Dunes', 'Lakeside', 'Pine Forest'][Math.floor((level - 13) / 4)],
}

const originalGames: Game[] = [
  {
    id: 'pairs', name: 'Animal Pairs', group: 'Puzzles', tag: '18 boards', Play: Pairs,
    how: 'Tap two cards to turn them over. Find all the matching animals.',
    modes: [
      { name: 'Peek', ...extended(6, pairBoards.length), help: 'See the animals first. Peek again whenever you like.' },
      { name: 'Memory', ...extended(6, pairBoards.length), help: 'No peeking. Try to finish in as few turns as possible.' },
    ],
    levelLabel: level => pairBoards[level - 1].theme || `${pairBoards[level - 1].count} pairs`,
  },
  carFeature,
  {
    id: 'bricks', name: 'Brick Bounce', group: 'Arcade', tag: '36 levels', Play: Bricks,
    how: 'Drag anywhere to slide the paddle. Bounce the ball to clear every brick. Catch falling stars and hearts!',
    modes: [
      { name: 'Gentle', ...extended(24, 24 + brickPictures.length), help: 'A wide paddle, a slower ball and five hearts.' },
      { name: 'Classic', ...extended(24, 24 + brickPictures.length), help: 'A faster ball and three hearts. Striped bricks need two hits.' },
    ],
    levelLabel: level => brickPictures[level - 25]?.name ?? '',
  },
  {
    id: 'wash', name: 'Car Wash', group: 'Cars', tag: '20 cars', Play: CarWash,
    how: 'Rub the spots with your finger. Spray, soap, scrub and dry until the car shines.',
    modes: [{ name: 'Sparkle', ...extended(8), help: 'The next tool appears automatically. You can tap the spots too.' }],
    levelLabel: level => level <= 8 ? 'Mud' : ['Leaves', 'Snow', 'Paint'][Math.floor((level - 9) / 4)],
  },
  {
    id: 'maze', name: 'Maze Trail', group: 'Puzzles', tag: '30 mazes', Play: Maze,
    how: 'Help the fox reach the star. Swipe, follow the path with the arrows, or tap a nearby square.',
    modes: [
      { name: 'Explorer', ...extended(18), help: 'Follow your footprints. Tap Hint for the next step.' },
      { name: 'Scout', ...extended(18), help: 'No footprints or hints. Can you find your own way?' },
    ],
  },
  {
    id: 'bubbles', name: 'Bubble Garden', group: 'Puzzles', tag: '30 levels', Play: Bubbles,
    how: 'Pop groups of two or more matching bubbles. They must touch side to side or up and down.',
    modes: [
      { name: 'Relaxed', ...extended(18), help: 'As many turns as you like. Look for the biggest groups.' },
      { name: 'Challenge', ...extended(18), help: 'Reach the target before you run out of moves.' },
    ],
  },
  {
    id: 'garage', name: 'Build a Car', group: 'Cars', tag: '18 car kits', Play: Garage,
    how: 'Tap the parts to snap them on, or drag them to the matching outlines. Choose a paint and a sticker.',
    modes: [{ name: 'Workshop', ...extended(6), help: 'Fit every part, then take a test drive to collect stars!' }],
  },
  {
    id: 'runner', name: 'Cloud Hop', group: 'Arcade', tag: '24 levels', Play: Runner,
    how: 'Tap to leap from cloud to cloud. Tap once more in midair to jump higher and catch the stars.',
    modes: [
      { name: 'Gentle', ...extended(12), help: 'Wide clouds and unlimited rescues. Collect every star you need.' },
      { name: 'Classic', ...extended(12), help: 'The wind picks up, the clouds get smaller and you have three hearts.' },
    ],
  },
  {
    id: 'jigsaw', name: 'Picture Puzzles', group: 'Puzzles', tag: '24 pictures', Play: Jigsaw,
    how: 'Drag a piece into its spot or tap a piece and then a space. Tap Preview to see the picture.',
    modes: [2, 3, 4].map(n => ({
      name: `${n * n} pieces`, ...extended(12, pictures.length), help: 'A new picture at each level. Take as long as you like.',
    })),
  },
  {
    id: 'four', name: 'Four in a Row', group: 'For two', tag: '1 or 2 players', Play: Four,
    how: 'Tap a column to drop a disc. Connect four across, down or diagonally to win.',
    modes: [
      { name: 'Two players', levels: 1, help: 'Take turns on this device.' },
      { name: 'Easy', levels: 1, help: 'Play against a friendly computer. You go first.' },
      { name: 'Tricky', levels: 1, help: 'The computer plans several moves ahead.' },
      { name: 'Puzzles', levels: discPuzzles.length, help: 'Play as the sun. Win in one or two turns against the computer.' },
    ],
    levelLabel: level => level <= 6 ? 'Win in 1' : 'Win in 2',
  },
  featured,
  {
    id: 'park', name: 'Color Parking', group: 'Cars', tag: '24 parking lots', Play: Parking,
    how: 'Draw from a car to the spot with the same picture. No crossing paths. Tap one square at a time if you prefer.',
    modes: [
      { name: 'Follow', ...extended(12, lotCount), help: 'Follow the dotted lines. The next spot lights up.' },
      { name: 'Free path', ...extended(12, lotCount), help: 'Choose your own routes. Tap a starting space to redraw that path.' },
    ],
  },
  {
    id: 'dots', name: 'Dots & Boxes', group: 'For two', tag: '1 or 2 players', Play: Dots,
    how: 'Tap between two dots to draw a line. Finish a box to claim it and take another turn. Most boxes wins!',
    modes: [
      { name: 'Two players', levels: 3, help: 'Take turns on this device.' },
      { name: 'Computer', levels: 3, help: 'You go first. Watch out for chains of boxes!' },
      { name: 'Puzzles', levels: boxChains.length, help: 'Play solo. Each line you draw must complete a box. Fill the board in one turn!' },
    ],
    levelLabel: (level, mode) => `${mode === 2 ? boxChains[level - 1].length : (level + 1) ** 2} boxes`,
  },
  {
    id: 'truck', name: 'Monster Truck Hills', group: 'Cars', tag: '24 tracks', Play: Truck,
    how: 'Tap to jump over the dirt hills and grab the flags.',
    modes: [
      { name: 'Gentle', ...extended(12), help: 'The truck waits at every ramp. Tap when the arrow lights up.' },
      { name: 'Turbo', ...extended(12), help: 'Time your own jumps. Three missed flags end the run.' },
    ],
  },
  {
    id: 'numbers', name: 'Number Merge', group: 'Puzzles', tag: '20 levels', Play: Numbers,
    how: 'Swipe to slide all the tiles. Equal neighbors add together. Reach the target before the board fills up.',
    modes: [{ name: 'Targets', ...extended(classicTargets.length, targets.length), help: 'Levels 9–20 start with all the tiles. Merge them into one without any new tiles appearing.' }],
    levelLabel: level => `Make ${targets[level - 1]}`,
  },
  {
    id: 'sudoku', name: 'Mini Sudoku', group: 'Puzzles', tag: '3 board sizes', Play: Sudoku,
    how: 'Use each symbol once in every row, column and outlined box. Tap a space, then a symbol.',
    modes: [
      { name: '4 × 4', ...extended(12), help: 'Learn with four different fruits.' },
      { name: '6 × 6', ...extended(12), help: 'Use numbers 1 to 6 in boxes of two rows and three columns.' },
      { name: '9 × 9', ...extended(12), help: 'Use numbers 1 to 9. Make pencil notes while you work.' },
    ],
  },
  {
    id: 'delivery', name: 'Delivery Van', group: 'Cars', tag: '22 routes', Play: Delivery,
    how: 'Look at the picture on the van. Tap the house with the same picture to deliver its parcel.',
    modes: [
      { name: 'Match', ...extended(10, 10 + neighborhoods.length), help: 'All the pictures stay visible. Take as long as you need.' },
      { name: 'Memory', ...extended(10, 10 + neighborhoods.length), help: 'The pictures hide after a few seconds. Tap Peek to see them again.' },
    ],
    levelLabel: level => neighborhoods[level - 11]?.[0] ?? '',
  },
  {
    id: 'words', name: 'Word Hunt', group: 'Puzzles', tag: '24 themes', Play: Words,
    how: 'Trace a word or tap its first and last letters. Find every word on the list.',
    modes: [
      { name: 'Easy', ...extended(12, wordThemes.length), help: 'Short words go right or down.' },
      { name: 'Explorer', ...extended(12, wordThemes.length), help: 'Look across, down and diagonally.' },
      { name: 'Expert', ...extended(12, wordThemes.length), help: 'Words can run in all eight directions, even backwards.' },
    ],
    levelLabel: level => wordThemes[level - 1].theme,
  },
]

const newCars: Game[] = [
  {
    id: 'race', name: 'Pocket Racers', group: 'Cars', tag: '12 circuits', Play: PocketRacers,
    how: 'Your car has a star. Tap Boost when it reaches a lightning bolt to race ahead.',
    modes: [
      { name: 'Rookie', levels: 12, help: 'Both cars wait at each bolt. Tap the glowing button when you are ready.' },
      { name: 'Sprint', levels: 12, help: 'The cars keep moving. Time your boosts to beat the blue car.' },
    ],
  },
  {
    id: 'road', name: 'Road Builder', group: 'Cars', tag: 'Turn the tiles', Play: RoadBuilder,
    how: 'Tap the road pieces to turn them. Join every piece from the car to the flag.',
    modes: [
      { name: 'Guided', levels: roadPlans.length, help: 'Turn the glowing tile. Pieces lock when they fit.' },
      { name: 'Builder', levels: roadPlans.length, help: 'Turn any loose piece. Try Hint to find one that needs a turn.' },
    ],
  },
  {
    id: 'tow', name: 'Tow Truck Rescue', group: 'Cars', tag: '12 rescue maps', Play: TowTruck,
    how: 'Drive the yellow truck to the little car. Tow it back to the garage.',
    modes: [
      { name: 'Helper', levels: rescueMaps.length, help: 'Tap the arrow on the road or steer with the buttons.' },
      { name: 'Navigator', levels: rescueMaps.length, help: 'Find a short route yourself. Hint shows the next turn.' },
    ],
  },
  {
    id: 'horns', name: 'Horn Parade', group: 'Cars', tag: 'Music & memory', Play: HornParade,
    how: 'Watch the headlights. When they stop, tap the cars in the same order.',
    modes: [
      { name: 'Follow', levels: 12, help: 'The pictures stay in order to help you. Play with or without sound.' },
      { name: 'Memory', levels: 12, help: 'Remember a longer tune. Replay it as often as you like.' },
    ],
  },
  {
    id: 'traffic', name: 'Traffic Town', group: 'Cars', tag: '12 crossings', Play: TrafficTown,
    how: 'Tap a traffic light to let one car through. Help all the cars cross.',
    modes: [
      { name: 'Match', levels: 12, help: 'Pick the light with the same shape as the sign in the middle.' },
      { name: 'Busy town', levels: 12, help: 'Let the longest line go first. If two lines tie, either one works.' },
    ],
  },
  {
    id: 'bus', name: 'Counting Bus', group: 'Cars', tag: 'Count to 8', Play: CountingBus,
    how: 'Tap animals to put them on the bus. Tap again to take them off. Press Go when the number matches.',
    modes: [
      { name: 'Count', levels: 12, help: 'Fill the marked seats. Visit three stops on each route.' },
      { name: 'Add', levels: 12, help: 'Some passengers are on the bus already. How many more do you need?' },
    ],
  },
]

export const teamFeature: Game = {
  id: 'treasure', name: 'Treasure Team', group: 'For two', tag: 'Co-op · 12 maps', Play: TreasureTeam,
  how: 'Player 1 moves Fox. Player 2 moves Bear. Take turns tapping a nearby square. Find both keys to open the gates, then collect both stars.',
  modes: [
    { name: 'Follow', levels: islands.length, help: 'Follow the arrow. A friend who reaches a key or star waits for the other.' },
    { name: 'Explore', levels: islands.length, help: 'Choose your own paths. Ask for a hint when you need one.' },
  ],
}

const newDuos: Game[] = [
  {
    id: 'wheels', name: 'Ready Set Wheels', group: 'For two', tag: 'Tap together', Play: ReadySetWheels,
    how: 'Sit side by side. Tap your own lane to get ready. When the light turns green, tap again. The quicker car moves ahead!',
    modes: [
      { name: 'Friendly', levels: 1, help: 'First to 3 points wins. If someone taps early, try that round again.' },
      { name: 'Cup', levels: 1, help: 'First to 5 points wins. Tap too soon and the other car gets the point.' },
    ],
  },
  {
    id: 'paddles', name: 'Pocket Paddles', group: 'For two', tag: 'Play together', Play: PocketPaddles,
    how: 'Put the phone between you. Player 1 slides on the bottom half, Player 2 on the top. Tap Serve, then bounce the ball past the other paddle.',
    modes: [
      { name: 'Gentle', levels: 1, help: 'Wide paddles and a slower ball. First to 3 points wins.' },
      { name: 'Speedy', levels: 1, help: 'A faster rally with smaller paddles. First to 5 points wins.' },
    ],
  },
  {
    id: 'three', name: 'Sun & Moon', group: 'For two', tag: 'Tic-tac-toe', Play: SunMoon,
    how: 'Take turns tapping empty spaces. Line up your symbols across, down or diagonally.',
    modes: [
      { name: '3 × 3', levels: 1, help: 'Get three in a row.' },
      { name: '4 × 4', levels: 1, help: 'Get three in a row on a bigger board.' },
      { name: '5 × 5', levels: 1, help: 'Get four in a row.' },
    ],
  },
  teamFeature,
  {
    id: 'picnic', name: 'Picnic Pairs', group: 'For two', tag: 'Match snacks', Play: PicnicPairs,
    how: 'Flip two cards. A match earns one point and another turn. Miss and pass the phone. Most pairs wins!',
    modes: [
      { name: 'Little', levels: 1, help: 'Look together before hiding the cards. Find 3 pairs.' },
      { name: 'Lunch', levels: 1, help: 'Find 6 pairs without a peek.' },
      { name: 'Feast', levels: 1, help: 'Remember 10 pairs on the biggest picnic blanket.' },
    ],
  },
  {
    id: 'pebbles', name: 'Pebble Garden', group: 'For two', tag: 'Turn strategy', Play: PebbleGarden,
    how: 'Tap a cup in your row. Drop its stones one by one along the arrows, skipping the other basket. Finish in your basket for another turn. Most stones wins.',
    modes: [
      { name: 'Sprout', levels: 1, help: 'Four cups each. When one row empties, everyone keeps the stones left in their own row.' },
      { name: 'Capture', levels: 1, help: 'Five cups each. Land in your own empty cup facing stones to collect both cups. Leftover stones go to their owners.' },
    ],
  },
]

const parking: Game[] = [
  {
    id: 'school', name: 'Parking School', group: 'Cars', tag: '12 lessons', Play: ParkingSchool,
    how: 'Park the yellow car inside the green bay. Point its nose along the arrow. Turn around the back wheels and leave space for the nose.',
    modes: [
      { name: 'Guided', levels: lessons.length, help: 'Follow the glowing buttons to practice turning and reversing.' },
      { name: 'Driver', levels: lessons.length, help: 'Choose your own route. Tap Hint for the next move.' },
    ],
  },
  {
    id: 'escape', name: 'Lot Escape', group: 'Cars', tag: '12 sliding puzzles', Play: LotEscape,
    how: 'Slide the red car to the exit on the right. Each vehicle moves only along its own lane.',
    modes: [{ name: 'Puzzle', levels: exitLots.length, help: 'Drag a vehicle or tap it and choose an arrow. Hint shows one slide.' }],
  },
]

const opponents: Game['modes'] = [
  { name: 'Two players', levels: 1, help: 'Take turns on one device. Undo takes back one move.' },
  { name: 'Easy', levels: 1, help: 'Play first against a beginner computer. Take back your last turn with Undo.' },
  { name: 'Medium', levels: 1, help: 'Play first against a computer that looks for strong moves.' },
  { name: 'Hard', levels: 1, help: 'Play first against a computer that also considers your replies.' },
]

const strategy: Game[] = [
  {
    id: 'chess', name: 'Chess', group: 'For two', tag: '1 or 2 players', Play: ChessGame, modes: opponents,
    how: 'White moves first. Tap a piece, then a marked square. Trap the other king in check to win.',
  },
  {
    id: 'xiangqi', name: 'Chinese Chess', group: 'For two', tag: '中国象棋 · 1–2 players', Play: Xiangqi, modes: opponents,
    how: '中国象棋 · Red moves first. Tap a piece and a marked intersection. The generals cannot face each other. Win by leaving your opponent no legal move.',
  },
  {
    id: 'gomoku', name: 'Gomoku', group: 'For two', tag: '五子棋 · 1–2 players', Play: Gomoku, modes: opponents,
    how: '五子棋 · Black plays first. Make an unbroken line of five or more stones across, down or diagonally.',
  },
]

const prior = [...originalGames, ...newCars, ...newDuos]
export const games = [...prior, ...parking, ...strategy]
export const gameShelf = [...strategy, ...parking, ...prior]
export const carGames = [...parking, ...newCars, ...originalGames.filter(game => game.group === 'Cars')]
export const twoPlayerGames = [...strategy, ...newDuos, ...originalGames.filter(game => game.group === 'For two')]
