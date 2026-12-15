import { useState, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Heart, Star } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { range } from '../grid'
import { useFrames, useKey } from '../hooks'
import { TopCar } from './Vehicles'
import { driveStep, roadCenter, starLane } from './tracks'

type Props = PlayProps & { paint?: string; sticker?: number; testDrive?: boolean }

export function StarDrive({ level, mode, paused, finish, paint = 'var(--cp-danger)', sticker = 0, testDrive }: Props) {
  const [lane, steer] = useState(1)
  const [road, drive] = useState({ distance: 0, y: 74, stars: 0, missed: 0, index: 0 })
  const { stars, distance, y, missed, index } = road
  const route = testDrive && level > 6 ? level + 6 : level
  const goal = testDrive ? 3 + Math.floor((level - 1) / 6) : 4 + level
  const target = starLane(index, route)
  const center = (depth: number) => roadCenter(depth, distance, route)
  const waiting = !mode && y >= 251 && lane !== target
  function change(next: number) {
    if (paused || lane === next || next < 0 || next > 2) return
    audio.play('engine')
    steer(next)
  }
  function point(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const pos = (event.clientX - rect.left) * 360 / rect.width
    const depth = (event.clientY - rect.top) * 360 / rect.height
    change(Math.min(2, Math.max(0, 1 + Math.round((pos - center(depth)) / 76))))
  }
  useKey(!paused, event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      change(lane + (event.key === 'ArrowLeft' ? -1 : 1))
    }
  })
  useFrames(!paused && !waiting, dt => {
    const step = driveStep(y, dt, lane, target, mode, level)
    const won = step.hit && stars + 1 === goal
    const lost = step.missed && missed === 2
    drive({
      distance: distance + dt * 104, y: step.y, index: index + Number(step.hit || step.missed),
      stars: stars + Number(step.hit), missed: missed + Number(step.missed),
    })
    if (won || lost) {
      const count = won ? goal : stars
      finish({
        cleared: won, score: count * 10, title: won ? testDrive ? 'Ready to roll!' : 'Star driver!' : 'Good drive!',
        message: testDrive ? 'Your new car passed its test drive!' : `You collected ${count} stars on this road.`,
      })
    } else if (step.hit) audio.play('star')
    else if (step.missed) audio.play('bump')
  })
  const roadPath = range(21).map(i => `${center(i * 20 - 20)},${i * 20 - 20}`).join(' ')
  return (
    <>
      <div className="status">
        <span><Star fill="currentColor" />{stars} / {goal}</span>
        {mode ? <span><Heart />{3 - missed}</span> : <span>{testDrive ? 'Test drive' : 'Cruise'}</span>}
      </div>
      <div className="board drive-board car-scene" data-scenery={Math.floor((route - 1) / 4)} data-game="">
        <svg viewBox="0 0 360 360" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); point(e) }}
          onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e) }}>
          <polyline points={roadPath} fill="none" stroke="var(--cp-paper)" strokeWidth="238" />
          <polyline points={roadPath} fill="none" stroke="var(--cp-road)" strokeWidth="226" />
          {[-1, 1].map(side => (
            <g key={side}>
              <polyline points={roadPath} fill="none" stroke="var(--cp-paper)" opacity=".83" strokeWidth="4"
                strokeDasharray="18 20" strokeDashoffset={-distance} transform={`translate(${side * 38} 0)`} />
              {range(6).map(i => {
                const sy = (distance + i * 72 + side * 16 + 432) % 432 - 36
                return (
                  <g key={i} transform={`translate(${center(sy) + side * 146} ${sy})`}>
                    <ellipse cy="7" rx="19" ry="16" fill="var(--cp-ink)" opacity=".16" />
                    <circle r="18" fill="var(--cp-tree)" />
                    <circle cy="-6" r="14" fill="var(--cp-success)" />
                    <circle cx="-6" cy="-10" r="4" fill="var(--cp-warning)" />
                    <circle cx="7" cy="-3" r="4" fill="var(--cp-danger)" />
                  </g>
                )
              })}
            </g>
          ))}
          <g transform={`translate(${center(y) + (target - 1) * 76} ${y})`}>
            <circle r="26" fill="var(--cp-warning)" opacity=".25" />
            <Star x="-22" y="-22" width="44" height="44" strokeWidth="1.5" color="var(--cp-paper)" fill="var(--cp-warning)" />
          </g>
          <g transform={`translate(${center(299) + (lane - 1) * 76} 299)`}>
            <TopCar paint={paint} shape={sticker} />
          </g>
        </svg>
      </div>
      <div className="tools" data-game="">
        <div className="steer">
          <button className={`key ${!mode && target < lane ? 'cue' : ''}`} disabled={lane === 0} aria-label="Steer left" onClick={() => change(lane - 1)}><ArrowLeft /></button>
          <button className={`key ${!mode && target > lane ? 'cue' : ''}`} disabled={lane === 2} aria-label="Steer right" onClick={() => change(lane + 1)}><ArrowRight /></button>
        </div>
        <p>{waiting ? 'The star is waiting for you!' : 'Use the arrows or touch a lane.'}</p>
      </div>
    </>
  )
}
