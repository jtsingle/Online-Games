import { useState } from 'react'
import { CarFront, Check, TrafficCone } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { range, seeded, shuffle } from '../grid'
import { useDelay } from '../hooks'
import { Emblem, TopCar } from './Vehicles'

const lights = ['Star', 'Heart', 'Leaf', 'Bolt']
const positions = [[26, 26], [74, 26], [74, 74], [26, 74]]
const paint = ['var(--cp-danger)', 'var(--cp-link)', 'var(--cp-success)', 'var(--cp-warning)']

export function TrafficTown({ level, mode, paused, finish }: PlayProps) {
  const total = 3 + Math.floor((level - 1) * .9)
  const [queue, setQueue] = useState(() => {
    const random = seeded(731 * level)
    const lanes = level <= 2 ? shuffle(range(4), random) : shuffle(range(12).map(i => i % 4), random)
    return lanes.slice(0, total)
  })
  const [crossing, open] = useState(-1)
  const [wrong, setWrong] = useState(-1)
  const counts = lights.map((_, i) => queue.filter(lane => lane === i).length)
  const longest = Math.max(...counts)
  const moving = crossing >= 0
  const allowed = (lane: number) => mode ? counts[lane] === longest : queue[0] === lane
  function signal(lane: number) {
    if (paused || moving || !counts[lane]) return
    if (!allowed(lane)) {
      setWrong(lane)
      audio.play('bump')
      return
    }
    setWrong(-1)
    open(lane)
    audio.play('engine')
  }
  useDelay(moving && !paused, 900, () => {
    const next = [...queue]
    next.splice(queue.indexOf(crossing), 1)
    setQueue(next)
    open(-1)
    if (!next.length) {
      finish({ cleared: true, title: 'All clear!', message: `All ${total} cars made it across.` })
    } else audio.play('bell')
  })
  return (
    <>
      <div className="status">
        <span><CarFront />{total - queue.length} / {total} across</span>
        <span><TrafficCone />{moving ? 'Go!' : 'Your turn'}</span>
      </div>
      <div className="board car-scene crossing" data-game="">
        <svg viewBox="0 0 360 360" aria-hidden>
          <path d="M0 180H360M180 0V360" stroke="var(--cp-paper)" strokeWidth="94" />
          <path d="M0 180H360M180 0V360" stroke="var(--cp-road)" strokeWidth="82" />
          {counts.map((count, i) => (
            <g key={i} transform={`rotate(${90 * i} 180 180)`}>
              <path d="M180 0V115" stroke="var(--cp-paper)" strokeWidth="2" strokeDasharray="9 8" />
              <path d="M141 128H219" stroke="var(--cp-paper)" strokeWidth="10" strokeDasharray="7 5" />
              <circle cx="36" cy="34" r="25" fill="var(--cp-tree)" />
              <circle cx="32" cy="28" r="20" fill="var(--cp-success)" />
              <circle cx="64" cy="28" r="11" fill="var(--cp-tree)" />
              <circle cx="34" cy="69" r="8" fill="var(--cp-warning)" />
              {range(count).map(j => (
                <g key={j} transform={`translate(159 ${103 - j * 40})`}>
                  <g className={crossing === i ? j === 0 ? 'go-through' : 'pull-up' : ''}
                    style={{ animationPlayState: paused ? 'paused' : 'running' }}>
                    <g transform="rotate(180) scale(.51)"><TopCar paint={paint[i]} shape={i} /></g>
                  </g>
                </g>
              ))}
            </g>
          ))}
          {!moving && queue.length > 0 && (
            <g>
              <circle cx="180" cy="180" r="35" fill="var(--cp-warning)" stroke="var(--cp-paper)" strokeWidth="4" />
              {mode ? <text x="180" y="194" fill="var(--cp-ink)" textAnchor="middle" fontWeight="800" fontSize="42">{longest}</text>
                : <Emblem shape={queue[0]} x={180} y={180} size={46} />}
            </g>
          )}
        </svg>
        {lights.map((name, i) => (
          <button key={name} className={`signal ${crossing === i ? 'green' : ''} ${wrong === i ? 'wrong-light' : ''}`}
            style={{ left: `${positions[i][0]}%`, top: `${positions[i][1]}%` }}
            aria-current={!moving && !!counts[i] && (!mode || wrong >= 0) && allowed(i)}
            aria-label={`Open ${name} light`} disabled={!counts[i] || moving} onClick={() => signal(i)}>
            {crossing === i ? <Check /> : <svg viewBox="0 0 48 48" aria-hidden><Emblem x={24} y={24} size={34} shape={i} /></svg>}
          </button>
        ))}
      </div>
      <div className="tools">
        <p aria-live="polite">{moving ? 'Here it comes!' : mode ? `Pick a line of ${longest}.` :
          wrong >= 0 ? 'Try the matching picture.' : 'Tap the light that matches the sign.'}</p>
      </div>
    </>
  )
}
