import { useState } from 'react'
import { Eye, PackageCheck } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { seeded, shuffle } from '../grid'
import { useDelay } from '../hooks'
import { Wheel } from './Vehicles'

const pictures = ['🍎', '🐻', '⚽', '🎈', '🧁', '🌻', '🍌', '🧸', '🥕', '🎁', '🦋', '🍓']
const colors = ['var(--cp-danger)', 'var(--cp-warning)', 'var(--cp-success)', 'var(--cp-link)']

function order(level: number, turn: number) {
  const random = seeded(level * 9029 + turn * 97)
  const homes = shuffle(pictures, random).slice(0, Math.min(4, 2 + Math.floor(level / 4)))
  return { homes, item: homes[Math.floor(random() * homes.length)] }
}

export function Delivery({ level, mode, paused, finish }: PlayProps) {
  const [turn, advance] = useState(0)
  const [destination, deliver] = useState(-1)
  const [hidden, hide] = useState(false)
  const [wrong, miss] = useState(-1)
  const goal = 2 + Math.ceil(level / 2)
  const { homes, item } = order(level, turn)
  const driving = destination !== -1
  const center = (i: number) => (i + .5) * 360 / homes.length
  useDelay(!paused && !!mode && !hidden && !driving, 3400, () => hide(true), turn)
  useDelay(!paused && driving, 960, () => {
    if (turn + 1 === goal) {
      finish({ cleared: true, title: 'All delivered!', message: `You took ${goal} parcels to the right houses.` })
    } else {
      audio.play('bell')
      advance(turn + 1)
      deliver(-1)
      hide(false)
    }
  })
  function choose(i: number) {
    if (paused || driving) return
    if (homes[i] !== item) {
      miss(i)
      audio.play('bump')
      return
    }
    audio.play('horn')
    miss(-1)
    hide(false)
    deliver(i)
  }
  return (
    <>
      <div className="status">
        <span><PackageCheck />{turn + Number(driving)} / {goal}</span>
        <span className="parcel">📦 {item}</span>
      </div>
      <div className="board car-scene village" data-game="">
        <svg viewBox="0 0 360 360" aria-hidden>
          <path d="M0 105Q78 28 184 96Q300 43 360 105V360H0Z" fill="var(--cp-field)" />
          {homes.map((_, i) => (
            <path key={i} d={`M180 294Q180 191 ${center(i)} 131`} fill="none" stroke="var(--cp-road)" strokeWidth="34" strokeLinecap="round" />
          ))}
          {homes.map((_, i) => (
            <path key={i} d={`M180 294Q180 191 ${center(i)} 131`} fill="none" stroke="var(--cp-paper)" strokeWidth="3" strokeDasharray="12 14" />
          ))}
          <g transform={driving ? `translate(${center(destination)} 168) scale(.69)` : 'translate(180 285)'}
            style={{ transition: driving ? 'transform .75s ease-in-out' : undefined }}>
            <ellipse cy="42" rx="83" ry="10" fill="var(--cp-ink)" opacity=".15" />
            <path d="M-66 23V-13H47Q69 -13 73 21L70 32H-61Z" stroke="var(--cp-ink)" strokeWidth="3" fill="var(--cp-link)" />
            <path d="M21 -10H48Q61 -9 64 8H21Z" fill="var(--cp-glass)" />
            <rect x="-76" y="-50" width="98" height="75" rx="9" fill="var(--cp-paper)" stroke="var(--cp-ink)" strokeWidth="3" />
            <text x="-27" y="4" fontSize="44" textAnchor="middle">{item}</text>
            <Wheel x={-45} y={31} radius={16} /><Wheel x={48} y={31} radius={16} />
          </g>
        </svg>
        <div className="houses">
          {homes.map((symbol, i) => (
            <button key={symbol} aria-label={hidden ? `House ${i + 1}` : `Deliver to ${symbol}`}
              disabled={driving} className={wrong === i ? 'wrong-house' : ''} onClick={() => choose(i)}>
              <svg viewBox="0 0 96 114" aria-hidden>
                <rect x="10" y="40" width="76" height="69" rx="7" stroke="var(--cp-ink)" strokeWidth="2" fill="var(--cp-paper)" />
                <path d="M4 42L48 6L92 42Z" stroke="var(--cp-ink)" strokeWidth="3" strokeLinejoin="round" fill={colors[i]} />
                <path d="M35 109V92Q48 78 61 92V109" fill={colors[i]} />
                <text x="48" y="78" fill="var(--cp-ink)" textAnchor="middle" fontSize="32">{hidden ? '?' : symbol}</text>
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div className="tools">
        <p>{driving ? 'Special delivery!' : wrong >= 0 ? 'Try another house.' : 'Tap the house that matches the van.'}</p>
        {mode === 1 && <button className="plain mini" disabled={!hidden} onClick={() => hide(false)}><Eye />Peek</button>}
      </div>
    </>
  )
}
