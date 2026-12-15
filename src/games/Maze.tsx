import { useState, type PointerEvent } from 'react'
import { Footprints, Lightbulb, Star } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { cellAt, directions, neighbor, type Direction } from './grid'
import { useSteer } from './hooks'
import { Arrows } from './controls'
import { makeMaze } from './puzzles'

export function Maze({ level, mode, paused, finish }: PlayProps) {
  const [{ size, paths, hints, goal, start }] = useState(() => makeMaze(level, mode))
  const [trail, setTrail] = useState([start])
  const [steps, setSteps] = useState(0)
  const [hint, showHint] = useState(false)
  const position = trail[trail.length - 1]
  function go(to: number) {
    if (paused || position === to) return
    if (!paths[position].has(to)) { audio.play('bump'); return }
    showHint(false)
    setTrail(trail[trail.length - 2] === to ? trail.slice(0, -1) : [...trail, to])
    setSteps(steps + 1)
    if (to === goal) finish({ cleared: true, title: 'Star found!', message: `The fox reached the star in ${steps + 1} steps.` })
    else audio.play('step')
  }
  const move = (d: Direction) => go(neighbor(position, size, d))
  const swipe = useSteer(paused, move)
  const [origin, point] = useState<[number, number]>()
  function release(event: PointerEvent) {
    swipe.onPointerUp(event)
    if (origin && Math.hypot(event.clientX - origin[0], event.clientY - origin[1]) < 12) {
      go(cellAt(event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY, size))
    }
    point(undefined)
  }
  const x = (cell: number) => cell % size + 0.5
  const y = (cell: number) => Math.floor(cell / size) + 0.5
  return (
    <>
      <div className="status"><span><Footprints />{steps} steps</span><span>{size} × {size} maze</span></div>
      <div className="board maze-board" aria-label="Fox maze" {...swipe}
        onPointerDown={event => { point([event.clientX, event.clientY]); swipe.onPointerDown(event) }}
        onPointerUp={release}>
        <svg viewBox={`0 0 ${size} ${size}`} aria-hidden>
          <defs>
            <pattern id="leaves" width=".43" height=".43" patternUnits="userSpaceOnUse">
              <circle cx=".2" cy=".2" r=".085" fill="var(--cp-surface)" opacity=".16" />
            </pattern>
          </defs>
          <rect width={size} height={size} fill="url(#leaves)" />
          <g stroke="var(--cp-bg-elevated)" strokeWidth=".76" strokeLinecap="round">
            {paths.map((exits, cell) => [...exits].filter(other => cell < other).map(other => (
              <line key={`${cell}-${other}`} x1={x(cell)} y1={y(cell)} x2={x(other)} y2={y(other)} />
            )))}
          </g>
          {!mode && trail.map(cell => <circle key={cell} cx={x(cell)} cy={y(cell)} r=".11" fill="var(--cp-accent)" opacity=".5" />)}
          {hint && <circle cx={x(hints[position])} cy={y(hints[position])} r=".27" fill="var(--cp-warning)" />}
          <Star x={x(goal) - .36} y={y(goal) - .36} width=".72" height=".72" color="var(--cp-warning)" fill="var(--cp-warning)" />
          <text x={x(position)} y={y(position) + .24} textAnchor="middle" fontSize=".72">🦊</text>
        </svg>
        <span className="sr-only" aria-live="polite">{directions.filter(d => paths[position].has(neighbor(position, size, d))).join(', ')} open</span>
      </div>
      <div className="tools">
        <Arrows move={move} />
        <div className="tool-line"><p>Swipe or tap a nearby spot.</p>
          {!mode && <button className="plain mini" aria-pressed={hint} onClick={() => showHint(!hint)}><Lightbulb />Hint</button>}
        </div>
      </div>
    </>
  )
}
