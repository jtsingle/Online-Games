import { useState } from 'react'
import { Flag, Play, Star, Zap } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { range } from '../grid'
import { useFrames, useKey } from '../hooks'
import { boost, canBoost, circuit, raceStep, startingLine } from './racing'
import { TopCar } from './Vehicles'

function course(level: number) {
  const bends = 2 + (level - 1) % 4
  const depth = 4 + Math.floor((level - 1) / 4) * 3
  function point(lap: number, lane: number) {
    const angle = lap * Math.PI * 2
    const radius = 117 + lane + depth * Math.sin(angle * bends + level)
    return { x: 180 + radius * Math.sin(angle), y: 180 - radius * Math.cos(angle) }
  }
  function pose(lap: number, lane: number) {
    const { x, y } = point(lap, lane)
    const next = point(lap + .001, lane)
    const angle = Math.atan2(next.y - y, next.x - x) * 180 / Math.PI
    return `translate(${x} ${y}) rotate(${angle + 90})`
  }
  const line = range(120).map(i => {
    const { x, y } = point(i / 120, 0)
    return `${x},${y}`
  }).join(' ')
  return { pose, line }
}

export function PocketRacers({ mode, level, paused, finish }: PlayProps) {
  const [track] = useState(() => circuit(level, mode === 1))
  const [{ pose, line }] = useState(() => course(level))
  const [race, update] = useState(startingLine)
  const [started, start] = useState(false)
  const ready = canBoost(track, race)
  const waiting = !mode && track.gates[race.gate] === race.car
  const lap = Math.min(track.laps, Math.floor(race.car) + 1)
  const turbo = race.turbo > 0

  function accelerate() {
    if (paused) return
    if (!started) {
      start(true)
      audio.play('engine')
    } else if (ready) {
      update(boost(track, race))
      audio.play('boost')
    }
  }
  useKey(!paused, event => {
    if (event.code === 'Space' && !event.repeat) { event.preventDefault(); accelerate() }
  })
  useFrames(started && !waiting && !paused, dt => {
    const next = raceStep(track, race, dt)
    update(next)
    if (Math.max(next.car, next.rival) >= track.laps) {
      const won = next.car >= next.rival
      finish({
        cleared: won, title: won ? 'First place!' : 'Close race!',
        message: `${next.boosts} of ${track.gates.length} boosts. ${won ? 'Your star car won!' : 'Try the glowing bolts again.'}`,
        score: next.boosts * 10 + (won ? 30 : 0),
      })
    } else if (!ready && canBoost(track, next)) audio.play('chime')
    else if (Math.floor(next.car) > Math.floor(race.car)) audio.play('flag')
  })
  return (
    <>
      <div className="status">
        <span><Flag />Lap {lap} / {track.laps}</span>
        <span><Zap />{race.boosts} / {track.gates.length}</span>
      </div>
      <button className="board car-scene circuit" data-game="" aria-label="Race track" onClick={accelerate}>
        <svg viewBox="0 0 360 360" aria-hidden>
          <defs>
            <pattern id="checks" width="16" height="16" patternUnits="userSpaceOnUse">
              <rect width="16" height="16" fill="var(--cp-paper)" />
              <path d="M0 0h8v8H0zM8 8h8v8H8z" fill="var(--cp-ink)" />
            </pattern>
          </defs>
          {[0, 90, 180, 270].map(turn => (
            <g key={turn} transform={`rotate(${turn} 180 180)`}>
              <circle cx="23" cy="30" r="19" fill="var(--cp-tree)" />
              <circle cx="23" cy="24" r="17" fill="var(--cp-success)" />
              <circle cx="47" cy="17" r="10" fill="var(--cp-tree)" />
              <circle cx="45" cy="14" r="8" fill="var(--cp-success)" />
            </g>
          ))}
          <g fill="none" strokeLinejoin="round">
            <polygon points={line} stroke="var(--cp-paper)" strokeWidth="84" />
            <polygon points={line} stroke="var(--cp-danger)" strokeDasharray="10 10" strokeWidth="84" />
            <polygon points={line} stroke="var(--cp-road)" strokeWidth="70" />
            <polygon points={line} stroke="var(--cp-paper)" strokeDasharray="9 12" strokeWidth="2" opacity=".75" />
          </g>
          <rect x="-35" y="-8" width="70" height="16" transform={pose(0, 0)} fill="url(#checks)" />
          {track.gates.map((gate, i) => i >= race.gate && Math.floor(gate) === lap - 1 && (
            <g key={gate} transform={pose(gate, 17)}>
              <circle r="15" fill="var(--cp-warning)" stroke="var(--cp-paper)" strokeWidth="2" />
              <Zap x="-11" y="-11" width="22" height="22" fill="var(--cp-paper)" color="var(--cp-ink)" />
            </g>
          ))}
          <g transform={`${pose(race.rival, -17)} scale(.47)`}><TopCar paint="var(--cp-link)" shape={2} /></g>
          <g transform={`${pose(race.car, 17)} scale(.5)`}>
            {turbo && <path d="M-16 30L-10 61L0 49L10 61L16 30Z" fill="var(--cp-warning)" />}
            <TopCar paint="var(--cp-danger)" />
          </g>
          <circle cx="180" cy="180" r="53" fill="var(--cp-paper)" stroke="var(--cp-tree)" strokeWidth="3" />
          {ready ? <Zap x="151" y="151" width="58" height="58" color="var(--cp-ink)" fill="var(--cp-warning)" /> :
            <Star x="153" y="153" width="54" height="54" color="var(--cp-danger)" fill="var(--cp-danger)" />}
        </svg>
      </button>
      <div className="tools" data-game="">
        <button className={`primary hop ${ready ? 'cue' : ''}`} disabled={started && !ready} onClick={accelerate}>
          {started ? <><Zap />Boost</> : <><Play />Start race</>}
        </button>
        <p aria-live="polite">{!started ? 'Drive the red star car.' : ready ? 'Tap the bolt!' : turbo ? 'Zoom!' : 'Watch for the next bolt.'}</p>
      </div>
    </>
  )
}
