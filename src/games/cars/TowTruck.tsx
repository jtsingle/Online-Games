import { useState } from 'react'
import { CarFront, House, Truck } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { Arrows } from '../controls'
import { directions, neighbor, type Direction } from '../grid'
import { useKey } from '../hooks'
import { StreetMap } from './StreetMap'
import { center, heading, town } from './streets'
import { TopCar } from './Vehicles'

export function TowTruck({ level, paused, finish }: PlayProps) {
  const [{ size, tiles, start, garage, jobs }] = useState(() => town(level))
  const [truck, drive] = useState({ cell: start, last: start, steps: 0, done: 0, towing: false })
  const { cell, last, steps, done, towing } = truck
  const car = jobs[done]
  const goal = towing ? garage : car
  const facing = steps ? heading(last, cell, size) : 0

  function move(direction: Direction) {
    if (paused || done === jobs.length) return
    const to = neighbor(cell, size, direction)
    if (to < 0 || !tiles[to]) { audio.play('bump'); return }
    const arrived = to === goal
    const delivered = arrived && towing
    drive({ cell: to, last: cell, steps: steps + 1, done: done + Number(delivered), towing: arrived ? !towing : towing })
    if (delivered && done + 1 === jobs.length) {
      finish({ cleared: true, title: 'Rescue complete!', message: `All cars are home. You made ${steps + 1} moves.` })
    } else audio.play(delivered ? 'star' : arrived ? 'hitch' : 'step')
  }
  useKey(!paused, event => {
    const dir = directions.find(d => event.key.toLowerCase() === `arrow${d}`)
    if (dir) { event.preventDefault(); move(dir) }
  })
  return (
    <>
      <div className="status">
        <span><Truck />{done} / {jobs.length} home</span>
        <span>{towing ? <House /> : <CarFront />}{towing ? 'To the garage' : 'Find the car'}</span>
      </div>
      <div className="board car-scene streets" data-game="">
        <StreetMap size={size} tiles={tiles}>
          <g transform={`translate(${center(garage, size)})`}>
            <path d="M-37 -8L0 -35L37 -8V34H-37Z" fill="var(--cp-paper)" stroke="var(--cp-ink)" strokeWidth="4" />
            <path d="M-44 -8L0 -40L44 -8" fill="none" stroke="var(--cp-danger)" strokeWidth="10" strokeLinejoin="round" />
            <rect x="-25" y="-6" width="50" height="39" rx="5" fill="var(--cp-road)" />
            <CarFront x="-18" y="-6" width="36" height="36" color="var(--cp-paper)" />
          </g>
          {done < jobs.length && (
            <g transform={`translate(${center(towing ? last : car, size)}) rotate(${towing ? facing * 90 : 0})`}>
              {towing ? <path d="M0 -66V0" stroke="var(--cp-warning)" strokeWidth="8" /> :
                <circle r="39" fill="var(--cp-paper)" stroke="var(--cp-danger)" strokeWidth="4" />}
              <g transform="scale(.77)"><TopCar paint="var(--cp-danger)" shape={1} /></g>
            </g>
          )}
          <g transform={`translate(${center(cell, size)}) rotate(${facing * 90})`}>
            <TopCar paint="var(--cp-warning)" shape={3} />
            <path d="M-14 15H14M0 15V38Q9 42 9 33" fill="none" stroke="var(--cp-ink)" strokeWidth="5" strokeLinecap="round" />
          </g>
        </StreetMap>
        <div className="board-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
          {tiles.map((tile, i) => {
            const dir = heading(cell, i, size)
            return (
              <button key={i} disabled={!tile || dir < 0} aria-label={`Drive to square ${i + 1}`}
                onClick={() => move(directions[dir])} />
            )
          })}
        </div>
      </div>
      <div className="tools">
        <Arrows move={move} />
        <p aria-live="polite">{towing ? 'Hooked up! Head for the garage.' : 'Drive to the red car.'}</p>
      </div>
    </>
  )
}
