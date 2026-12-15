import { useRef, useState } from 'react'
import { Apple, Heart, Infinity as Unlimited } from 'lucide-react'
import type { PlayProps } from '../model'
import { audio } from '../audio'
import { directions, type Direction } from './grid'
import { useDelay, useSteer } from './hooks'
import { Arrows } from './controls'
import { advanceSnake, grove, newSnake, opposite } from './orchard'

function SnakeFace() {
  return (
    <>
      <path d="M0 -.4 v-.23 m0 .05 l-.09 -.1 M0 -.58 l.09 -.1" stroke="var(--cp-accent)" strokeWidth=".06" fill="none" />
      <ellipse rx=".51" ry=".49" fill="url(#skin)" stroke="var(--cp-field)" strokeWidth=".045" />
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <ellipse cx=".21" cy="-.1" rx=".155" ry=".19" fill="var(--cp-bg-elevated)" />
          <ellipse cx=".21" cy="-.13" rx=".105" ry=".135" fill="var(--cp-text)" />
          <circle cx=".18" cy="-.18" r=".04" fill="var(--cp-bg-elevated)" />
          <ellipse cx=".29" cy=".13" rx=".085" ry=".05" fill="var(--cp-accent)" opacity=".6" />
        </g>
      ))}
    </>
  )
}

export function Snake({ level, mode, paused, finish }: PlayProps) {
  const [map] = useState(() => grove(level, mode))
  const [snake, setSnake] = useState(() => newSnake(map))
  const turns = useRef<Direction[]>([])
  const [tick, setTick] = useState(0)
  const { body, eaten, heading, apple, lives, status } = snake
  const { size, target, rocks } = map
  const interval = [Math.max(260, 430 - level * 7), Math.max(120, 250 - level * 5), Math.max(92, 220 - eaten * 4)][mode]

  function steer(dir: Direction) {
    if (paused || status === 'won' || status === 'lost') return
    const last = turns.current.at(-1) ?? heading
    if (opposite(dir, last)) { audio.play('bump'); return }
    if (status !== 'moving') {
      setSnake({ ...snake, heading: dir, status: 'moving' })
    } else if (turns.current.length < 2 && dir !== last) turns.current.push(dir)
    audio.play('step')
  }
  const swipe = useSteer(paused, steer)
  useDelay(!paused && status === 'moving', interval, () => {
    const next = advanceSnake(map, snake, turns.current.shift() ?? heading)
    setSnake(next)
    setTick(tick + 1)
    if (next.status !== 'moving') turns.current = []
    const score = next.eaten * 10
    if (next.status === 'won') {
      finish({ cleared: true, title: 'Orchard cleared!', score, message: `You picked ${next.eaten} apples for ${score} points.` })
    } else if (next.status === 'lost') {
      finish({ cleared: false, title: 'Nice run!', score, message: `${next.eaten} apples and ${score} points. Try turning a little sooner.` })
    } else if (next.status !== 'moving') audio.play('bump')
    else if (next.eaten > eaten) audio.play('pop')
  }, tick)
  const xy = (cell: number) => `translate(${cell % size + .5} ${Math.floor(cell / size) + .5})`
  const prompt = status === 'bumped' ? 'Try another direction.' : status === 'retry' ? 'Tap an arrow to try again.' :
    status === 'ready' ? 'Swipe or tap an arrow to start.' : mode === 0 ? 'Travel through the edges to the other side.' : 'Avoid the walls, stones and your tail.'
  return (
    <>
      <div className="status">
        <span><Apple />{eaten}{mode === 2 ? ' apples' : ` / ${target}`}</span>
        <span>{eaten * 10} pts</span>
        <span><Heart fill="currentColor" />{mode ? lives : <Unlimited aria-label="Unlimited lives" />}</span>
      </div>
      <div className="board snake-board" data-mode={mode} aria-label="Apple orchard" {...swipe}>
        <svg viewBox={`0 0 ${size} ${size}`} aria-hidden>
          <defs>
            <pattern id="grass" width="2" height="2" patternUnits="userSpaceOnUse">
              <rect width="2" height="2" fill="var(--cp-field)" />
              <path d="M0 0h1v1H0z M1 1h1v1H1z" fill="var(--cp-success)" opacity=".09" />
              <path d="M.25 .26l.07 .14 .06 -.17 M1.6 1.7l.05 .13 .09 -.16" stroke="var(--cp-success)" strokeWidth=".04" fill="none" opacity=".24" />
            </pattern>
            <radialGradient id="skin" cx="35%" cy="25%" r="85%">
              <stop stopColor="var(--cp-success)" /><stop offset="1" stopColor="var(--cp-snake)" />
            </radialGradient>
          </defs>
          <rect width={size} height={size} fill="url(#grass)" />
          {[...rocks].map(cell => (
            <g key={cell} transform={xy(cell)}>
              <rect x="-.47" y="-.46" width=".94" height=".94" rx=".23" fill="var(--cp-text-muted)" />
              <rect x="-.46" y="-.46" width=".9" height=".74" rx=".23" fill="var(--cp-border-strong)" />
              <path d="M-.3 -.12Q-.28 -.32 .05 -.31" fill="none" stroke="var(--cp-sheen)" strokeWidth=".09" strokeLinecap="round" />
            </g>
          ))}
          <g transform={xy(apple)}>
            <circle r=".49" fill="var(--cp-warning)" opacity=".25" />
            <path d="M0 -.18C-.58 -.55 -.55 .54 -.08 .42Q0 .39 .08 .42C.55 .54 .58 -.55 0 -.18Z" fill="var(--cp-danger)" />
            <ellipse cx="-.15" cy="-.02" rx=".085" ry=".115" fill="var(--cp-sheen)" />
            <path d="M0 -.2Q-.03 -.55 .33 -.46Q.35 -.22 0 -.2" fill="var(--cp-snake)" />
          </g>
          {body.slice(1).map((cell, i) => (
            <g key={cell} transform={xy(cell)}>
              <circle r={i === body.length - 2 ? .36 : .47} fill="url(#skin)" />
              <circle r=".17" cy="-.06" fill="var(--cp-field)" opacity=".32" />
            </g>
          ))}
          <g transform={`${xy(body[0])} rotate(${90 * directions.indexOf(heading)})`}><SnakeFace /></g>
        </svg>
      </div>
      <div className="tools">
        <Arrows move={steer} />
        <p aria-live="polite">{prompt}</p>
      </div>
    </>
  )
}
