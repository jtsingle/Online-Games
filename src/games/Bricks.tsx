import { memo, useEffect, useRef, useState, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Heart, Play, Star } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { field, newBricks, paddleWidth, serve, tickBricks, type BrickGame } from './brickEngine'
import { useFrames, useKey } from './hooks'

const colors = ['var(--cp-accent)', 'var(--cp-warning)', 'var(--cp-success)', 'var(--cp-link)', 'var(--cp-danger)']

const Blocks = memo(function Blocks({ blocks }: { blocks: BrickGame['blocks'] }) {
  return (
    <g>
      {blocks.map(b => (
        <g key={`${b.x}-${b.y}`} transform={`translate(${b.x} ${b.y})`}>
          <rect width={b.width} height="17" rx="4" fill={colors[b.band]} />
          <rect x="2" y="2" width={b.width - 4} height="4" rx="2" fill="var(--cp-surface)" opacity=".3" />
          {b.hits === 2 && <rect width={b.width} height="17" rx="4" fill="url(#stripe)" />}
          {b.gift && (b.gift === 'star'
            ? <Star x={b.width / 2 - 5} y="4" width="10" height="10" color="var(--cp-surface)" />
            : <Heart x={b.width / 2 - 5} y="4" width="10" height="10" color="var(--cp-surface)" />)}
        </g>
      ))}
    </g>
  )
})

export function Bricks({ level, mode, paused, finish }: PlayProps) {
  const [game, update] = useState(() => newBricks(level, mode))
  const target = useRef(160)
  const held = useRef(0)
  const { ball, wide, lives, blocks, paddle, drops, score, status } = game
  const width = paddleWidth(game)
  const moving = status === 'moving'
  useFrames(!paused, dt => {
    if (held.current) target.current = paddle + held.current * dt * 340
    if (!moving && !held.current && paddle === target.current) return
    const { next, cue } = tickBricks(game, dt, target.current)
    target.current = next.paddle
    update(next)
    if (next.status === 'won') {
      finish({ cleared: true, title: 'Every brick cleared!', score: next.score, message: `${next.score} points and ${next.lives} hearts left.` })
    } else if (next.status === 'lost') {
      finish({ cleared: false, title: 'Nice bounce!', score: next.score, message: `${next.score} points. ${next.blocks.length} bricks left. Try aiming with the paddle edges.` })
    } else if (cue) audio.play(cue)
  })

  function aim(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    target.current = (event.clientX - rect.left) * field.width / rect.width
  }
  function launch() {
    if (status !== 'ready' || paused) return
    update(serve(game))
    audio.play('jump')
  }
  useKey(!paused, event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      held.current = event.key === 'ArrowLeft' ? -1 : 1
    } else if (event.code === 'Space' && !moving) { event.preventDefault(); launch() }
  })
  useEffect(() => {
    function release() { held.current = 0 }
    release()
    window.addEventListener('keyup', release)
    window.addEventListener('blur', release)
    return () => { window.removeEventListener('keyup', release); window.removeEventListener('blur', release) }
  }, [paused])
  function hold(direction: number) {
    return {
      onPointerDown(event: PointerEvent) {
        event.currentTarget.setPointerCapture(event.pointerId)
        target.current = paddle + 16 * direction
        held.current = direction
      },
      onLostPointerCapture() { held.current = 0 },
      onClick(event: { detail: number }) { if (!event.detail) target.current = paddle + 24 * direction },
    }
  }
  return (
    <>
      <div className="status">
        <span><Heart fill="currentColor" />{lives}</span><span>{blocks.length} bricks</span><span>{score} pts</span>
      </div>
      <div className="board brick-board">
        <svg viewBox="0 0 320 376" aria-label="Brick field"
          onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); aim(event) }}
          onPointerMove={event => {
            if (event.pointerType === 'mouse' || event.currentTarget.hasPointerCapture(event.pointerId)) aim(event)
          }}>
          <defs>
            <pattern id="stripe" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect width="3" height="7" fill="var(--cp-surface)" opacity=".45" />
            </pattern>
            <radialGradient id="shine" cx=".36" cy=".28">
              <stop stopColor="var(--cp-surface)" /><stop offset="1" stopColor="var(--cp-accent)" />
            </radialGradient>
          </defs>
          <Blocks blocks={blocks} />
          {drops.map((d, i) => {
            const Icon = d.gift === 'heart' ? Heart : Star
            return <Icon key={i} x={d.x - 9} y={d.y - 9} width="18" height="18"
              color={d.gift === 'heart' ? 'var(--cp-danger)' : 'var(--cp-warning)'} fill="currentColor" />
          })}
          {!moving && <path d={`M${paddle} ${ball.y - 12} l${paddle > 160 ? -32 : 32} -80`} stroke="var(--cp-accent)" strokeDasharray="3 7" strokeWidth="2" />}
          <circle cx={ball.x} cy={ball.y} r={field.radius} fill="url(#shine)" stroke="var(--cp-accent)" />
          <rect x={paddle - width / 2} y={field.paddleY} width={width} height="13" rx="6" fill={wide ? 'var(--cp-warning)' : 'var(--cp-accent)'} />
          <rect x={paddle - width / 2 + 3} y={field.paddleY + 2} width={width - 6} height="4" rx="2" fill="var(--cp-surface)" opacity=".4" />
        </svg>
      </div>
      <div className="tools">
        <div className="brick-keys" data-game="">
          <button className="key" aria-label="Paddle left" {...hold(-1)}><ArrowLeft /></button>
          {!moving ? <button className="primary" onClick={launch}><Play size={18} />Launch</button> :
            <strong>{wide > 0 ? `Wide ${Math.ceil(wide)}s` : 'Slide to steer'}</strong>}
          <button className="key" aria-label="Paddle right" {...hold(1)}><ArrowRight /></button>
        </div>
        <p>Drag on the board. Catch stars for a wider paddle.</p>
      </div>
    </>
  )
}
