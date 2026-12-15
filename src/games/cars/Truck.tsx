import { useState } from 'react'
import { ArrowUp, Flag, Heart } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { useFrames, useKey } from '../hooks'
import { ramp, truckStep } from './tracks'
import { SideCar } from './Vehicles'

export function Truck({ level, mode, paused, finish }: PlayProps) {
  const [track, set] = useState({ distance: 234, jump: 0, height: 0, waiting: false, flags: 0, missed: 0, turn: 0, hill: 0 })
  const { jump, waiting, height, flags, missed, turn, distance, hill } = track
  const rise = ramp(level, hill).height
  const goal = 3 + Math.ceil(level / 2)
  function leap() {
    if (paused || jump > 0) return
    set({ ...track, jump: .001, waiting: false })
    audio.play('jump')
  }
  useKey(!paused, event => {
    if ((event.key === 'ArrowUp' || event.code === 'Space') && !event.repeat) {
      event.preventDefault()
      leap()
    }
  })
  useFrames(!paused && !waiting, dt => {
    const step = truckStep(distance, jump, dt, level, mode, hill)
    const total = flags + Number(step.hit)
    const misses = missed + Number(step.missed)
    set({ ...step, turn: turn + dt * 380, flags: total, missed: misses, hill: hill + Number(step.distance > distance) })
    if (total === goal || (mode && misses === 3)) {
      finish({ cleared: total === goal, title: total === goal ? 'Flag champion!' : 'Good jumping!',
        message: `You collected ${total} flags.`, score: total * 10 })
    } else if (step.hit) audio.play('flag')
    else if (step.missed) audio.play('bump')
  })
  return (
    <>
      <div className="status">
        <span><Flag fill="currentColor" />{flags} / {goal}</span>
        {mode ? <span><Heart />{3 - missed}</span> : <span>Gentle hills</span>}
      </div>
      <button className="board car-scene hills" aria-label="Jump truck" data-game="" onClick={leap}>
        <svg viewBox="0 0 360 300" aria-hidden>
          <circle cx="269" cy="60" r="32" fill="var(--cp-warning)" />
          <path d="M0 195Q90 57 180 185Q270 98 360 172V286H0Z" fill="var(--cp-success)" opacity=".35" />
          <path d="M0 219Q126 111 197 211Q309 152 360 204V286H0Z" fill="var(--cp-success)" opacity=".58" />
          <path d="M0 248H360V300H0Z" fill="var(--cp-dirt)" />
          <path d="M0 251H360" stroke="var(--cp-warning)" strokeWidth="9" />
          <g transform={`translate(${distance + 80} 249)`}>
            <path transform={`scale(1 ${rise / 43})`} d="M-64 3Q-47 -3 -22 -29Q-1 -52 23 -28L63 3"
              fill="var(--cp-dirt)" stroke="var(--cp-warning)" strokeWidth="6" vectorEffect="non-scaling-stroke" />
            {distance >= 0 && <g transform={`translate(0 ${43 - rise})`}>
              <path d="M0 -38V-111" stroke="var(--cp-ink)" strokeWidth="3" />
              <path d="M0 -113L38 -99L0 -86Z" fill="var(--cp-accent)" stroke="var(--cp-paper)" strokeWidth="2" />
            </g>}
          </g>
          <ellipse cx="80" cy="251" rx="48" ry="7" fill="var(--cp-ink)" opacity=".24" />
          <g transform={`translate(18 ${158 - height}) rotate(${jump * 20 - (jump ? 10 : 0)} 62 70) scale(.34)`}>
            <SideCar monster turn={turn} paint="var(--cp-warning)" shape={3} />
          </g>
        </svg>
      </button>
      <div className="tools" data-game="">
        <button className={`primary hop ${waiting ? 'cue' : ''}`} disabled={!!jump} onClick={leap}><ArrowUp />Jump!</button>
        <p>{waiting ? 'Ready to jump!' : 'Jump through the flags.'}</p>
      </div>
    </>
  )
}
