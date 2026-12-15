import { useRef, useState, type PointerEvent } from 'react'
import { Check, ParkingSquare, RotateCcw } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { cellAt, range } from '../grid'
import { emptyLot, parkAt, parkingLot } from './lots'
import { Emblem, TopCar } from './Vehicles'

const paint = ['var(--cp-danger)', 'var(--cp-warning)', 'var(--cp-success)', 'var(--cp-link)']

export function Parking({ level, mode, paused, finish }: PlayProps) {
  const [lot] = useState(() => parkingLot(level))
  const { size, paths, trees } = lot
  const [state, update] = useState(() => emptyLot(lot))
  const live = useRef(state)
  const last = useRef(-1)
  const { travel, active } = state
  const parked = paths.filter((route, i) => travel[i].at(-1) === route.at(-1)).length
  const x = (i: number) => (i % size) * 100 + 50
  const y = (i: number) => Math.floor(i / size) * 100 + 50
  const points = (path: number[]) => path.map(i => `${x(i)},${y(i)}`).join(' ')
  const hint = paths[active][travel[active].length]

  function visit(cell: number) {
    if (paused) return
    const next = parkAt(lot, live.current, cell, !mode)
    if (next === live.current) return
    live.current = next
    update(next)
    if (next.complete) finish({ cleared: true, title: 'All parked!', message: `${paths.length} cars found their spaces.` })
    else audio.play(paths.some(p => p.at(-1) === cell) ? 'horn' : 'step')
  }
  function follow(event: PointerEvent) {
    const cell = cellAt(event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY, size)
    if (cell < 0 || cell === last.current) return
    const from = last.current
    if (from >= 0 && (from % size === cell % size || Math.floor(from / size) === Math.floor(cell / size))) {
      const step = Math.sign(cell - from) * (from % size === cell % size ? size : 1)
      for (let i = from + step; i !== cell; i += step) visit(i)
    }
    visit(cell)
    last.current = cell
  }
  return (
    <>
      <div className="status"><span><ParkingSquare />{parked} / {paths.length} parked</span>
        <button className="plain mini" onClick={() => { live.current = emptyLot(lot); update(live.current) }}><RotateCcw />Clear</button>
      </div>
      <div className="board car-scene lot" data-game=""
        onPointerDown={event => { last.current = -1; event.currentTarget.setPointerCapture(event.pointerId); follow(event) }}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) follow(event) }}
        onPointerUp={follow}>
        <svg viewBox={`0 0 ${size * 100} ${size * 100}`} aria-hidden>
          {range(size ** 2).map(i => (
            <rect key={i} x={x(i) - 47} y={y(i) - 47} width="94" height="94" rx="15" fill="var(--cp-road)" />
          ))}
          {trees.map(i => (
            <g key={i} transform={`translate(${x(i)} ${y(i)})`}>
              <circle cy="7" r="34" fill="var(--cp-tree)" />
              <circle r="31" fill="var(--cp-success)" />
              <circle cx="-10" cy="-10" r="8" fill="var(--cp-field)" opacity=".6" />
            </g>
          ))}
          {paths.map((path, i) => {
            const goal = path[path.length - 1]
            const head = travel[i][travel[i].length - 1]
            const done = goal === head
            return (
              <g key={i} strokeLinecap="round" strokeLinejoin="round">
                {!mode && <polyline points={points(path)} fill="none" stroke={paint[i]} strokeWidth="9" strokeDasharray="5 19" />}
                <rect x={x(goal) - 39} y={y(goal) - 39} width="78" height="78" rx="13" stroke={paint[i]} strokeWidth="8" fill="none" />
                {!done && <Emblem shape={i} x={x(goal)} y={y(goal)} size={43} />}
                <polyline points={points(travel[i])} fill="none" stroke={paint[i]} strokeWidth="17" />
                <circle cx={x(path[0])} cy={y(path[0])} r="12" fill={paint[i]} />
                <g transform={`translate(${x(head)} ${y(head)}) scale(1.1)`}><TopCar paint={paint[i]} shape={i} /></g>
                {done && <Check x={x(goal) + 5} y={y(goal) - 39} color="var(--cp-paper)" width={34} height={34} strokeWidth={4} />}
              </g>
            )
          })}
        </svg>
        <div className="board-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
          {range(size ** 2).map(i => (
            <button key={i} aria-label={`Parking square ${i + 1}`} className={!mode && i === hint ? 'next-square' : ''}
              onClick={e => { if (!e.detail) visit(i) }} />
          ))}
        </div>
      </div>
      <div className="tools"><p>{mode ? 'Draw paths from cars to matching spots.' : 'Follow the glowing squares. Tap or draw.'}</p></div>
    </>
  )
}
