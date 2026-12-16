import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Moon, Play, Sun } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { Players } from '../Players'
import { useFrames, useKey } from '../hooks'
import { court, rally, serveBall } from './court'

const { width, height, inset, radius } = court

export function PocketPaddles({ mode, paused, finish }: PlayProps) {
  const paddle = mode ? 88 : 122
  const goal = mode ? 5 : 3
  const [centers, move] = useState([width / 2, width / 2])
  const [ball, setBall] = useState<ReturnType<typeof serveBall>>()
  const [scores, score] = useState([0, 0])
  const [last, mark] = useState(0)
  const fingers = useRef<number[]>([])

  useEffect(() => {
    if (paused) fingers.current = []
  }, [paused])
  function position(side: number, x: number) {
    const limited = Math.max(paddle / 2, Math.min(width - paddle / 2, x))
    move(previous => previous.map((place, i) => side === i ? limited : place))
  }
  function slide(side: number, event: PointerEvent) {
    if (paused || fingers.current[side] !== event.pointerId) return
    const rect = event.currentTarget.getBoundingClientRect()
    position(side, (event.clientX - rect.left) * width / rect.width)
  }
  function serve() {
    if (paused || ball || scores.includes(goal)) return
    mark(0)
    setBall(serveBall(mode, scores[0] + scores[1]))
    audio.play('jump')
  }
  useKey(!paused, event => {
    const code = event.code
    if (code === 'Space' && !event.repeat) { event.preventDefault(); serve() }
    if (!['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(code)) return
    event.preventDefault()
    const side = code.startsWith('Arrow') ? 1 : 0
    position(side, centers[side] + (code === 'KeyA' || code === 'ArrowLeft' ? -25 : 25))
  })
  useFrames(!paused && !!ball, dt => {
    if (!ball) return
    const step = rally(ball, centers, paddle, dt)
    if (!step.point) {
      setBall(step.ball)
      if (step.bounced) audio.play('bounce')
      return
    }
    const next = scores.map((value, i) => value + Number(step.point === i + 1))
    score(next)
    mark(step.point)
    setBall(undefined)
    if (next.includes(goal)) {
      finish({ cleared: true, title: `Player ${step.point} wins!`, message: `Game over: ${next[0]} to ${next[1]}.` })
    } else audio.play('star')
  })

  return (
    <>
      <Players turn={last} computer={false} scores={scores} />
      <div className="board paddle-table" data-game="">
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden>
          <path d="M0 200H320 M0 46H320 M0 354H320" stroke="var(--cp-border-strong)" strokeWidth="2" strokeDasharray="8 6" />
          <circle cx={width / 2} cy={height / 2} r="49" fill="var(--cp-surface)" stroke="var(--cp-border-strong)" strokeWidth="2" />
          {centers.map((x, i) => {
            const Symbol = i ? Moon : Sun
            return (
              <g key={i} transform={`translate(${x} ${i ? inset - 9 : height - inset + 9})`} data-player={i + 1}>
                <rect x={-paddle / 2} y="-9" width={paddle} height="18" rx="9" fill="var(--cp-team)" />
                <Symbol x="-12" y={i ? -36 : 12} color="var(--cp-team)" strokeWidth={3} />
              </g>
            )
          })}
          <circle cx={ball?.x ?? width / 2} cy={ball?.y ?? height / 2} r={radius} fill="var(--cp-warning)" stroke="var(--cp-text)" strokeWidth="2" />
        </svg>
        {centers.map((x, i) => (
          <div key={i} className="paddle-control" role="slider" tabIndex={0}
            aria-label={`Player ${i + 1} paddle`} aria-valuenow={Math.round(x)}
            aria-valuemin={paddle / 2} aria-valuemax={width - paddle / 2}
            onPointerDown={event => {
              if (paused || event.button !== 0 || fingers.current[i] !== undefined) return
              event.currentTarget.setPointerCapture(event.pointerId)
              fingers.current[i] = event.pointerId
              slide(i, event)
            }}
            onPointerMove={event => slide(i, event)}
            onLostPointerCapture={event => {
              if (fingers.current[i] === event.pointerId) delete fingers.current[i]
            }}
          />
        ))}
      </div>
      <div className="tools" data-game="">
        <button className="primary hop" onClick={serve} disabled={!!ball}>
          <Play size={18} />{ball ? `First to ${goal}` : 'Serve'}
        </button>
        <p aria-live="polite">{last ? `Player ${last} scores!` : 'Player 1: bottom. Player 2: top.'}</p>
      </div>
    </>
  )
}
