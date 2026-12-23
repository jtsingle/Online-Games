import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Heart, Play, Star } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { blockField, blockNames, newBlockout, paddleWidth, serveBlockout, tickBlockout } from './blockoutEngine'
import { useFrames, useKey } from './hooks'

const colors = ['#ef6a8a', '#f3a84b', '#55b88a', '#5aa9e6', '#8d78d9']

export function Blockout({ level, mode, paused, finish }: PlayProps) {
  const [game, update] = useState(() => newBlockout(level, mode))
  const target = useRef(160)
  const held = useRef(0)
  const { ball, wide, lives, blocks, paddle, drops, score, status } = game
  const width = paddleWidth(game)
  const moving = status === 'moving'

  useFrames(!paused, dt => {
    if (held.current) target.current = paddle + held.current * dt * 360
    if (!moving && !held.current && paddle === target.current) return
    const { next, cue } = tickBlockout(game, dt, target.current)
    target.current = next.paddle
    update(next)
    if (next.status === 'won') {
      finish({ cleared: true, title: 'Block party complete!', score: next.score, message: `${next.score} points. All the blocks are gone!` })
    } else if (next.status === 'lost') {
      finish({ cleared: false, title: 'Great try!', score: next.score, message: `${next.score} points. ${next.blocks.length} blocks left.` })
    } else if (cue) audio.play(cue)
  })

  function aim(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    target.current = (event.clientX - rect.left) * blockField.width / rect.width
  }
  function launch() {
    if (status !== 'ready' || paused) return
    update(serveBlockout(game))
    audio.play('jump')
  }
  useKey(!paused, event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      held.current = event.key === 'ArrowLeft' ? -1 : 1
    } else if (event.code === 'Space' && !moving) {
      event.preventDefault()
      launch()
    }
  })
  useEffect(() => {
    function release() { held.current = 0 }
    window.addEventListener('keyup', release)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', release)
    }
  }, [])

  function hold(direction: number) {
    return {
      onPointerDown(event: PointerEvent) {
        event.currentTarget.setPointerCapture(event.pointerId)
        held.current = direction
      },
      onLostPointerCapture() { held.current = 0 },
      onClick(event: { detail: number }) {
        if (!event.detail) target.current = paddle + 24 * direction
      },
    }
  }

  return (
    <>
      <div className="status">
        <span><Heart fill="currentColor" />{lives}</span>
        <span>{blocks.length} blocks</span>
        <span>{score} pts</span>
      </div>
      <div className="board blockout-board">
        <svg viewBox="0 0 320 376" aria-label={`Block Party level: ${blockNames[level - 1]}`}
          onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); aim(event) }}
          onPointerMove={event => {
            if (event.pointerType === 'mouse' || event.currentTarget.hasPointerCapture(event.pointerId)) aim(event)
          }}>
          <defs>
            <linearGradient id="block-sky" x2="0" y2="1">
              <stop stopColor="var(--cp-cloud)" />
              <stop offset="1" stopColor="var(--cp-surface)" />
            </linearGradient>
            <radialGradient id="block-ball" cx=".35" cy=".28">
              <stop stopColor="#fff" />
              <stop offset=".5" stopColor="#ffd85a" />
              <stop offset="1" stopColor="#f3a84b" />
            </radialGradient>
          </defs>
          <rect width="320" height="376" fill="url(#block-sky)" />
          {blocks.map((block, i) => {
            const color = colors[block.band]
            const d = block.depth
            return (
              <g key={i} transform={`translate(${block.x} ${block.y})`}>
                {block.hits === 2 && <rect width={block.width} height={block.height} rx="3" fill="#fff" opacity=".45" />}
                <path d={`M0 0 L${d * .45} ${-d * .22} L${block.width + d * .45} ${-d * .22} L${block.width} 0 Z`} fill="#fff" opacity=".28" />
                <rect width={block.width} height={block.height} rx="3" fill={color} stroke="#fff" strokeOpacity=".7" />
                <path d={`M${block.width} 0 L${block.width + d * .45} ${-d * .22} L${block.width + d * .45} ${block.height - d * .22} L${block.width} ${block.height} Z`} fill="#2d3150" opacity=".18" />
                {block.star && <Star x={block.width / 2 - 5} y="2" width="10" height="10" fill="#fff" color="#fff" />}
              </g>
            )
          })}
          {drops.map((drop, i) => (
            <Star key={i} x={drop.x - 9} y={drop.y - 9} width="18" height="18" color="var(--cp-warning)" fill="var(--cp-warning)" />
          ))}
          <circle cx={ball.x} cy={ball.y} r={blockField.radius} fill="url(#block-ball)" stroke="#fff" />
          <rect x={paddle - width / 2} y={blockField.paddleY} width={width} height="14" rx="7" fill={wide > 0 ? 'var(--cp-warning)' : 'var(--cp-accent)'} />
          <rect x={paddle - width / 2 + 4} y={blockField.paddleY + 3} width={width - 8} height="4" rx="2" fill="#fff" opacity=".45" />
        </svg>
      </div>
      <div className="tools">
        <div className="brick-keys" data-game="">
          <button className="key" aria-label="Paddle left" {...hold(-1)}><ArrowLeft /></button>
          {!moving ? <button className="primary" onClick={launch}><Play size={18} />Launch</button> :
            <strong>{wide > 0 ? `Wide ${Math.ceil(wide)}s` : 'Drag to steer'}</strong>}
          <button className="key" aria-label="Paddle right" {...hold(1)}><ArrowRight /></button>
        </div>
        <p>Drag on the board or use the arrows. Catch stars for a wide paddle!</p>
      </div>
    </>
  )
}
