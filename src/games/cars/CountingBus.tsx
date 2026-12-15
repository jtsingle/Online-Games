import { useState } from 'react'
import { ArrowRight, BusFront, Check, UsersRound } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { range } from '../grid'
import { useDelay } from '../hooks'
import { Wheel } from './Vehicles'

const animals = ['Panda', 'Bunny', 'Bear', 'Kitten']

function Passenger({ kind }: { kind: number }) {
  const fur = ['var(--cp-paper)', 'var(--cp-paper)', 'var(--cp-dirt)', 'var(--cp-warning)'][kind]
  return (
    <g stroke="var(--cp-ink)" strokeWidth="1.8">
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          {kind === 1 ? (
            <g transform="rotate(12 11 -19)">
              <ellipse cx="11" cy="-19" rx="7" ry="14" fill={fur} />
              <ellipse cx="11" cy="-21" rx="3" ry="8" fill="var(--cp-accent)" stroke="none" />
            </g>
          ) : kind === 3 ? <path d="M7 -9L21 -22L22 1Z" fill={fur} /> :
            <circle cx="16" cy="-11" r="9" fill={kind === 0 ? 'var(--cp-ink)' : fur} />}
        </g>
      ))}
      <ellipse cy="4" rx="24" ry="20" fill={fur} />
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`} stroke="none">
          {kind === 0 && <ellipse cx="10" cy="2" rx="7" ry="8" fill="var(--cp-ink)" />}
          <circle cx="10" cy="1" r="3.5" fill="var(--cp-ink)" />
          <circle cx="9" cy="0" r="1.5" fill="var(--cp-paper)" />
          <ellipse cx="16" cy="10" rx="4" ry="2.5" fill="var(--cp-accent)" opacity=".5" />
        </g>
      ))}
      <ellipse cy="7" rx="2.5" ry="1.5" fill="var(--cp-ink)" />
      <path d="M-5 12Q0 17 5 12" fill="none" strokeLinecap="round" />
    </g>
  )
}

export function CountingBus({ level, mode, paused, finish }: PlayProps) {
  const [stop, advance] = useState(0)
  const [chosen, select] = useState<number[]>([])
  const [rolling, depart] = useState(false)
  const [check, prompt] = useState(false)
  const limit = Math.min(8, 3 + mode + Math.floor((level - 1) / 2))
  const target = limit - (level + stop * 2) % 3
  const onboard = mode ? 1 + (level + stop) % (target - 1) : 0
  const waiting = Math.min(8 - onboard, Math.max(4, target - onboard + 2))
  const riders = [...range(onboard), ...chosen.map(i => i + onboard)]
  const ready = riders.length === target
  const kind = (i: number) => (i + level + stop) % animals.length
  function toggle(i: number) {
    if (paused || rolling) return
    const boarded = chosen.includes(i)
    select(boarded ? chosen.filter(passenger => passenger !== i) : [...chosen, i])
    prompt(false)
    audio.play(boarded ? 'step' : 'pop')
  }
  function go() {
    if (paused || rolling) return
    if (!ready) { prompt(true); audio.play('bump'); return }
    depart(true)
    audio.play('horn')
  }
  useDelay(rolling && !paused, 890, () => {
    if (stop === 2) {
      finish({ cleared: true, title: 'Great counting!', message: 'You picked up the right number at all three stops.' })
    } else {
      depart(false)
      select([])
      advance(stop + 1)
      audio.play('chime')
    }
  })
  return (
    <>
      <div className="status">
        <span><BusFront />Stop {stop + 1} / 3</span>
        <span aria-live="polite"><UsersRound />{mode ? `${onboard} + ${chosen.length} = ${riders.length}` : `${riders.length} / ${target}`}</span>
      </div>
      <div className="board car-scene bus-stop">
        <svg viewBox="0 0 380 254" aria-label={`Bus for ${target} passengers`}>
          <circle cx="340" cy="38" r="25" fill="var(--cp-warning)" />
          <path d="M0 164Q154 5 380 159V220H0Z" fill="var(--cp-success)" opacity=".45" />
          <path d="M0 230H380" stroke="var(--cp-road)" strokeWidth="48" />
          <path d="M0 236H380" stroke="var(--cp-paper)" strokeDasharray="30 16" strokeWidth="4" />
          <g className={rolling ? 'roll-out' : ''} style={{ animationPlayState: paused ? 'paused' : 'running' }}>
            <path d="M19 184V52Q19 23 48 23H275Q304 23 312 46L335 120Q363 124 363 151V187Q363 202 344 202H41Q19 202 19 184Z"
              fill="var(--cp-warning)" stroke="var(--cp-ink)" strokeWidth="4" />
            <rect x="274" y="42" width="39" height="54" rx="9" fill="var(--cp-ink)" />
            <text x="293" y="82" textAnchor="middle" fontSize="37" fontWeight="800" fill="var(--cp-paper)">{target}</text>
            <path d="M275 107H323L331 133H275Z" fill="var(--cp-glass)" stroke="var(--cp-ink)" strokeWidth="3" />
            <path d="M21 166H350" stroke="var(--cp-ink)" strokeWidth="7" />
            <rect x="340" y="138" width="21" height="18" rx="7" fill="var(--cp-paper)" stroke="var(--cp-ink)" strokeWidth="3" />
            {range(8).map(i => (
              <g key={i} transform={`translate(${61 + i % 4 * 59} ${70 + Math.floor(i / 4) * 59})`}>
                <rect x="-27" y="-30" width="54" height="54" rx="9" fill={i < target || mode ? 'var(--cp-glass)' : 'var(--cp-road)'}
                  stroke="var(--cp-ink)" strokeWidth="2.5" />
                {i < riders.length ? <Passenger kind={kind(riders[i])} /> :
                  i < target && !mode && <circle cy="-2" r="17" fill="none" stroke="var(--cp-ink)" strokeDasharray="4 4" strokeWidth="2" />}
              </g>
            ))}
            <Wheel x={75} y={197} radius={27} /><Wheel x={294} y={197} radius={27} />
          </g>
        </svg>
        <div className="passengers" data-game="">
          {range(waiting).map(i => {
            const face = kind(i + onboard)
            return (
              <button key={i} aria-label={`${animals[face]} ${i + 1}`} disabled={rolling} aria-pressed={chosen.includes(i)} onClick={() => toggle(i)}>
                <svg viewBox="-33 -35 66 64" aria-hidden><Passenger kind={face} /></svg>
                {chosen.includes(i) && <Check size={19} strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      </div>
      <div className="tools" data-game="">
        <button className={`primary hop ${ready ? 'cue' : ''}`} onClick={go} disabled={rolling}>Go <ArrowRight /></button>
        <p aria-live="polite">{rolling ? 'All aboard!' : check ?
          riders.length > target ? 'Too many. Tap a passenger to get off.' : 'A few more can ride.' :
          `Tap animals to make ${target}.`}</p>
      </div>
    </>
  )
}
