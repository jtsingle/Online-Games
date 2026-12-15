import { useState } from 'react'
import { Check, Eye, Hand, Music2, RotateCcw } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { useDelay } from '../hooks'
import { Emblem } from './Vehicles'

const horns = ['tootDo', 'tootMi', 'tootSol', 'tootHigh'] as const
const badges = ['Star', 'Heart', 'Leaf', 'Bolt']
const paints = ['var(--cp-danger)', 'var(--cp-link)', 'var(--cp-success)', 'var(--cp-warning)']
const tunes = [
  [0, 1], [2, 3], [1, 0, 2], [0, 3, 0],
  [2, 2, 1], [1, 2, 3, 0], [2, 0, 1, 0], [3, 1, 1, 2],
  [0, 2, 3, 2, 0], [1, 3, 0, 0, 2], [2, 1, 3, 1, 2, 0], [0, 3, 2, 0, 1, 3],
]

function ParadeCar({ i, lit }: { i: number; lit: boolean }) {
  return (
    <svg viewBox="0 0 150 146" aria-hidden>
      <ellipse cx="75" cy="118" rx="59" ry="10" fill="var(--cp-ink)" opacity=".13" />
      <g fill="var(--cp-ink)">
        <rect x="23" y="95" width="22" height="28" rx="6" />
        <rect x="105" y="95" width="22" height="28" rx="6" />
      </g>
      <path d="M17 87Q17 74 30 66L39 43Q44 32 57 32H93Q106 32 111 43L120 66Q133 74 133 87V105Q133 113 120 113H30Q17 113 17 105Z"
        fill={paints[i]} stroke="var(--cp-ink)" strokeWidth="3" />
      <path d="M41 65L49 46Q51 42 59 42H91Q99 42 101 46L109 65Z" fill="var(--cp-glass)" stroke="var(--cp-ink)" strokeWidth="3" />
      <path d="M54 59L63 48M66 59L75 48" stroke="var(--cp-paper)" opacity=".7" strokeWidth="4" />
      <rect x="20" y="102" width="110" height="6" rx="3" fill="var(--cp-paper)" />
      <Emblem x={75} y={84} shape={i} size={30} />
      {[37, 113].map(x => (
        <g key={x}>
          {lit && <path d={`M${x} 85l-26 56h52Z`} fill="var(--cp-warning)" opacity=".65" />}
          <circle cx={x} cy="85" r="11" stroke="var(--cp-ink)" strokeWidth="3" fill={lit ? 'var(--cp-warning)' : 'var(--cp-paper)'} />
          {lit && <circle cx={x} cy="85" r="6" fill="var(--cp-paper)" />}
        </g>
      ))}
      {lit && <Music2 x="59" y="0" width="32" height="32" color="var(--cp-ink)" />}
    </svg>
  )
}

export function HornParade({ level, mode, paused, finish }: PlayProps) {
  const tune = tunes[level - 1]
  const notes = mode ? [...tune, tune[1], (tune[0] + level) % 4] : tune
  const [beat, setBeat] = useState(-1)
  const [cursor, advance] = useState(0)
  const [pressed, light] = useState(-1)
  const [miss, setMiss] = useState(false)
  const playing = beat < notes.length * 2
  const complete = cursor === notes.length
  const flash = playing && beat % 2 === 0 ? notes[beat / 2] : pressed

  // Leave a gap between lights so two honks from the same car are visible.
  useDelay(!paused && playing, beat < 0 ? 550 : beat % 2 ? 200 : 530, () => {
    const next = beat + 1
    if (next % 2 === 0 && next < notes.length * 2) audio.play(horns[notes[next / 2]])
    setBeat(next)
  }, beat)
  useDelay(!paused && pressed >= 0, 270, () => light(-1), cursor * 4 + pressed)
  useDelay(!paused && complete, 320, () => {
    finish({ cleared: true, title: 'Perfect parade!', message: `You played all ${notes.length} notes in order.` })
  })

  function tap(i: number) {
    if (playing || complete || paused) return
    light(i)
    audio.play(horns[i])
    setMiss(i !== notes[cursor])
    if (i === notes[cursor]) advance(cursor + 1)
  }
  function replay() {
    light(-1)
    advance(0)
    setMiss(false)
    setBeat(-1)
  }
  return (
    <>
      <div className="status">
        <span aria-live="polite">{playing ? <><Eye />Watch</> : <><Hand />Your turn</>}</span>
        <span><Music2 />{cursor} / {notes.length}</span>
      </div>
      <div className="board car-scene parade" data-game="">
        {badges.map((badge, i) => (
          <button key={badge} aria-label={`${badge} horn`} disabled={playing || complete}
            aria-pressed={flash === i} className={flash === i ? 'headlights' : ''} onClick={() => tap(i)}>
            <ParadeCar i={i} lit={flash === i} />
          </button>
        ))}
      </div>
      <div className="tools car-scene">
        <div className="tune" aria-label="Horn pattern">
          {notes.map((note, i) => {
            const visible = !mode || i < cursor || (playing && i === beat / 2)
            return (
              <span key={i} style={{ background: visible ? paints[note] : 'var(--cp-surface)' }}
                aria-current={playing ? beat === i * 2 : cursor === i} aria-label={visible ? badges[note] : 'Hidden note'}>
                {i < cursor ? <Check /> : visible ? (
                  <svg viewBox="0 0 36 36" aria-hidden><Emblem shape={note} x={18} y={18} /></svg>
                ) : '?'}
              </span>
            )
          })}
        </div>
        <div className="tool-line">
          <p aria-live="polite">{playing ? 'Watch the lights.' : miss ? 'Try that note again.' : 'Tap in the same order.'}</p>
          <button className="plain mini" onClick={replay} disabled={playing || complete}><RotateCcw />Replay</button>
        </div>
      </div>
    </>
  )
}
