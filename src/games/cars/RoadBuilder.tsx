import { useState } from 'react'
import { Flag, Lightbulb, RotateCw } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { useDelay } from '../hooks'
import { StreetMap } from './StreetMap'
import { center, heading, roadPuzzle, rotateRoad, routeTo } from './streets'
import { TopCar } from './Vehicles'

export function RoadBuilder({ level, mode, paused, finish }: PlayProps) {
  const [plan] = useState(() => roadPuzzle(level, mode))
  const { size, route, solution } = plan
  const [tiles, setTiles] = useState(plan.tiles)
  const [turns, count] = useState(0)
  const [hint, showHint] = useState(false)
  const [step, drive] = useState(0)
  const start = route[0], goal = route[route.length - 1]
  const path = routeTo(tiles, size, start, goal)
  const connected = path.length === route.length
  const firstWrong = route.find(i => tiles[i] !== solution[i])
  const position = connected ? path[step] : start
  const facing = connected && step > 0 ? heading(path[step - 1], position, size) : heading(start, route[1], size)
  function turn(i: number) {
    if (paused || connected) return
    const next = [...tiles]
    next[i] = rotateRoad(next[i])
    setTiles(next)
    count(turns + 1)
    showHint(false)
    audio.play(next[i] === solution[i] ? 'bolt' : 'step')
  }
  useDelay(!paused && connected, 160, () => {
    if (position === goal) {
      finish({ cleared: true, title: 'Road complete!', message: `Your car made it to the flag in ${turns} turns.` })
    } else {
      if (!step) audio.play('engine')
      drive(step + 1)
    }
  }, step)
  return (
    <>
      <div className="status">
        <span><RotateCw />Turns: {turns}</span>
        {mode ? <button className="plain mini" disabled={connected} onClick={() => showHint(true)}><Lightbulb />Hint</button> :
          <span><Flag />{size} x {size}</span>}
      </div>
      <div className="board car-scene streets" data-game="">
        <StreetMap size={size} tiles={tiles}>
          <g transform={`translate(${center(goal, size)})`}>
            <circle r="39" fill="var(--cp-paper)" stroke="var(--cp-tree)" strokeWidth="4" />
            <Flag x="-26" y="-25" width="54" height="54" color="var(--cp-ink)" fill="var(--cp-danger)" />
          </g>
          <g transform={`translate(${center(position, size)}) rotate(${facing * 90})`}>
            <TopCar paint="var(--cp-danger)" />
          </g>
        </StreetMap>
        <div className="board-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
          {tiles.map((tile, i) => {
            const locked = !tile || i === start || i === goal || connected || (!mode && tile === solution[i])
            const lit = !connected && i === firstWrong && (!mode || hint)
            return (
              <button key={i} aria-label={`Turn tile ${i + 1}`} disabled={locked}
                className={lit ? 'next-square' : ''} onClick={() => turn(i)}>
                {!locked && <RotateCw size={19} />}
              </button>
            )
          })}
        </div>
      </div>
      <div className="tools"><p aria-live="polite">{connected ? 'Here comes the car!' :
        hint ? 'Turn the marked tile until it fits.' : mode ? 'Connect every road piece.' : 'Tap the glowing piece to turn it.'}</p></div>
    </>
  )
}
