import { useState } from 'react'
import { ArrowLeft, ArrowRight, ShoppingBasket } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { range } from '../grid'
import { useDelay } from '../hooks'
import { Player, Players } from '../Players'
import { plantGarden, sow } from './garden'

function Stones({ count }: { count: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      {range(count).map(i => {
        const ring = i < 10 ? 37 : 25
        const angle = Math.PI * 2 * (i < 10 ? i / Math.min(10, count) : (i - 10) / (count - 10))
        return <circle key={i} cx={50 + ring * Math.sin(angle)} cy={50 - ring * Math.cos(angle)}
          r={count > 10 ? 6 : 10} stroke="var(--cp-surface)" strokeWidth="1.5" />
      })}
      <text x="50" y="62" fill="var(--cp-text)" fontSize="36" fontWeight="750" textAnchor="middle">{count}</text>
    </svg>
  )
}

export function PebbleGarden({ mode, paused, finish }: PlayProps) {
  const [game, setGame] = useState(() => plantGarden(mode === 1))
  const [sowing, animate] = useState<ReturnType<typeof sow>>()
  const [step, tick] = useState(0)
  const [message, say] = useState('Player 1, pick a cup on the bottom row.')
  const { width, turn } = game
  const frame = sowing?.drops[step]
  const cups = frame?.cups ?? game.cups
  const scores = [cups[width], cups[2 * width + 1]]

  function pick(pit: number) {
    if (paused || sowing) return
    animate(sow(game, pit))
    tick(0)
    audio.play('step')
  }
  useDelay(!paused && !!sowing, 185, () => {
    if (!sowing) return
    if (step + 1 < sowing.drops.length) {
      tick(step + 1)
      audio.play('step')
      return
    }
    const { next, extra, captured, done } = sowing
    animate(undefined)
    setGame(next)
    if (done) {
      const a = next.cups[width], b = next.cups[2 * width + 1]
      finish({
        cleared: a !== b, title: a === b ? 'A draw!' : `Player ${a > b ? 1 : 2} wins!`,
        message: `${a} to ${b} pebbles. The last stones went to their owners.`,
      })
      return
    }
    audio.play(extra || captured ? 'match' : 'flip')
    say(extra ? `Basket! Player ${turn} goes again.` :
      `${captured ? `${captured} captured! ` : ''}Player ${next.turn}, pick a cup.`)
  }, step)

  return (
    <>
      <Players turn={turn} computer={false} scores={scores} />
      <div className="board pebble-board" data-game="">
        {[2, 1].map(player => {
          const end = player * (width + 1) - 1
          const Arrow = player === 1 ? ArrowRight : ArrowLeft
          return (
            <div key={player} data-player={player} className="pebble-row">
              <div className="pebble-route">
                <Player player={player} /><Arrow />
                <span className={frame?.at === end ? 'help-glow' : ''}><ShoppingBasket size={20} />{cups[end]}</span>
              </div>
              <div className="pebble-cups">
                {range(width).map(i => {
                  const pit = player === 1 ? i : end - i - 1
                  return (
                    <button key={pit} disabled={!!sowing || player !== turn || !cups[pit]}
                      className={frame?.at === pit ? 'help-glow' : ''}
                      aria-label={`Player ${player}, cup ${i + 1}: ${cups[pit]} stones`} onClick={() => pick(pit)}>
                      <Stones count={cups[pit]} />
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className="tools">
        <p aria-live="polite"><strong>{sowing ? 'Sowing pebbles…' : message}</strong></p>
        <p>Land in your basket for another turn.</p>
      </div>
    </>
  )
}
