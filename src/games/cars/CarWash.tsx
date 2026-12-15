import { useState, type PointerEvent } from 'react'
import { Bubbles, Check, Droplet, Droplets, Sparkles, SprayCan, Brush, Leaf, Snowflake, Paintbrush } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { useDelay } from '../hooks'
import { SideCar } from './Vehicles'
import { washSpots } from './jobs'

const tools = [SprayCan, Bubbles, Brush, Sparkles]
const names = ['Spray', 'Soap', 'Scrub', 'Dry']
const colors = ['var(--cp-warning)', 'var(--cp-link)', 'var(--cp-danger)', 'var(--cp-success)']

function Spot({ step, level }: { step: number; level: number }) {
  if (!step && level > 8) {
    const theme = Math.floor((level - 9) / 4)
    const Shape = [Leaf, Snowflake, Paintbrush][theme]
    const color = ['var(--cp-success)', 'var(--cp-link)', 'var(--cp-accent)'][theme]
    return <Shape size="88%" fill={color} color="var(--cp-paper)" strokeWidth={2} />
  }
  if (step === 0) return (
    <svg viewBox="0 0 48 48" aria-hidden>
      <path d="M9 14Q4 3 18 9Q26 -2 31 12Q45 7 40 22Q52 33 37 33Q35 46 23 39Q9 48 10 35Q-5 27 9 14Z" fill="var(--cp-dirt)" />
      <circle cx="18" cy="17" r="4" fill="var(--cp-warning)" opacity=".45" />
      <circle cx="27" cy="30" r="6" fill="var(--cp-ink)" opacity=".23" />
    </svg>
  )
  const Icon = [Droplets, Droplet, Bubbles, Droplets][step]
  return <Icon size="86%" strokeWidth={1.6} color="var(--cp-paper)" fill="var(--cp-link)" />
}

export function CarWash({ level, paused, finish }: PlayProps) {
  const [step, setStep] = useState(0)
  const [clean, wipe] = useState<number[]>([])
  const spots = washSpots(level)
  const done = clean.length === spots.length
  const Tool = tools[step]
  useDelay(!paused && done, 460, () => {
    if (step === 3) {
      finish({ cleared: true, title: 'Squeaky clean!', message: 'You washed, scrubbed and polished the whole car.' })
    } else {
      audio.play('match')
      setStep(step + 1)
      wipe([])
    }
  })
  function rub(index: number) {
    if (paused || done || index < 0 || clean.includes(index)) return
    audio.play(step === 3 ? 'star' : step === 0 ? 'spray' : 'pop')
    wipe(previous => previous.includes(index) ? previous : [...previous, index])
  }
  function wash(event: PointerEvent) {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) * 360 / rect.width
    const y = (event.clientY - rect.top) * 288 / rect.height
    const closest = spots.map(([sx, sy], i) => clean.includes(i) ? Infinity : Math.hypot(sx - x, sy - y))
    const distance = Math.min(...closest)
    if (distance < 31) rub(closest.indexOf(distance))
  }
  return (
    <>
      <div className="status"><span><Tool />{names[step]}</span><span>{clean.length} / {spots.length}</span></div>
      <div className="board car-scene wash-bay" data-game=""
        onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); wash(event) }}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) wash(event) }}>
        <svg viewBox="0 0 360 288" aria-hidden>
          <path d="M0 208H360V288H0Z" fill="var(--cp-link)" opacity=".18" />
          <ellipse cx="180" cy="231" rx="153" ry="18" fill="var(--cp-link)" opacity=".25" />
          <SideCar paint={colors[(level - 1) % 4]} shape={level % 4} wagon={level % 2 === 0} />
          <g fill="var(--cp-paper)" opacity=".65">
            <circle cx="34" cy="48" r="12" /><circle cx="63" cy="28" r="7" />
            <circle cx="307" cy="59" r="24" /><circle cx="272" cy="36" r="9" />
          </g>
          {clean.map(i => {
            const [x, y] = spots[i]
            const Icon = [Droplet, Bubbles, Droplets, Sparkles][step]
            return <Icon key={i} x={x - 14} y={y - 14} width="28" height="28" color="var(--cp-paper)" fill={step === 3 ? 'var(--cp-warning)' : 'var(--cp-glass)'} />
          })}
        </svg>
        {spots.map(([x, y], i) => !clean.includes(i) && (
          <button key={`${step}-${i}`} className="wash-spot bump" aria-label={`${names[step]} spot ${i + 1}`}
            style={{ left: `${100 * x / 360}%`, top: `${100 * y / 288}%` }}
            onClick={event => { if (!event.detail) rub(i) }}>
            <Spot step={step} level={level} />
          </button>
        ))}
      </div>
      <div className="tools">
        <div className="wash-steps">
          {tools.map((Icon, i) => (
            <div key={names[i]} aria-current={step === i ? 'step' : undefined}>
              {i < step ? <Check /> : <Icon />} {names[i]}
            </div>
          ))}
        </div>
        <p>Rub the spots or tap one at a time.</p>
      </div>
    </>
  )
}
