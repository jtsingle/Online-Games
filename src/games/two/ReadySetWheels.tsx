import { useState } from 'react'
import { Check, Flag, Hand, Zap } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { Player, Players } from '../Players'
import { TopCar } from '../cars/Vehicles'
import { useDelay, useKey } from '../hooks'
import { award, tapLane, type Lights } from './lights'

const waitTime = () => 1300 + Math.random() * 1800

export function ReadySetWheels({ mode, paused, finish }: PlayProps) {
  const goal = mode ? 5 : 3
  const [scores, setScores] = useState([0, 0])
  const [lights, setLights] = useState<Lights>({ phase: 'ready', first: 0 })
  const [delay, setDelay] = useState(waitTime)
  const green = lights.phase === 'go' || (lights.phase === 'photo' && !lights.early)
  const waiting = lights.phase === 'wait' || (lights.phase === 'photo' && lights.early)
  const point = lights.phase === 'between' ? lights.point : 0
  const first = lights.phase === 'ready' ? lights.first : 0
  function tap(player: number, time: number) {
    if (paused || lights.phase === 'between') return
    if (lights.phase === 'ready') audio.play('tap')
    setLights(previous => tapLane(previous, player, time))
  }
  useKey(!paused, event => {
    if (event.repeat) return
    if (event.code === 'KeyA') tap(1, event.timeStamp)
    if (event.code === 'KeyL') tap(2, event.timeStamp)
  })
  useDelay(!paused && lights.phase === 'wait', delay, () => {
    setLights({ phase: 'go' })
    audio.play('flag')
  })
  useDelay(!paused && lights.phase === 'photo', 65, () => {
    if (lights.phase !== 'photo') return
    const result = award(lights, mode === 1)
    setLights({ phase: 'between', ...result })
    if (result.point) setScores(scores.map((score, i) => score + Number(i + 1 === result.point)))
    audio.play(result.point ? 'boost' : 'bump')
  })
  useDelay(!paused && lights.phase === 'between', 1250, () => {
    if (scores.includes(goal)) {
      finish({ cleared: true, title: `Player ${point} wins!`, message: `Finish line! ${scores[0]} to ${scores[1]}.` })
    } else {
      setDelay(waitTime())
      setLights({ phase: 'ready', first: 0 })
    }
  })
  return (
    <>
      <Players turn={point} computer={false} scores={scores} />
      <div className="board car-scene dash-board" data-game="" data-phase={lights.phase}>
        {[1, 2].map(player => {
          const ready = player === first
          const y = 220 - 174 * scores[player - 1] / goal
          return (
            <button key={player} className="dash-lane" data-player={player} aria-label={`Player ${player} lane`}
              onPointerDown={event => {
                if (event.button === 0) tap(player, event.timeStamp)
              }}
              onClick={event => { if (!event.detail) tap(player, event.timeStamp) }}>
              <svg viewBox="0 0 160 270" aria-hidden>
                <path d="M80 40V270" stroke="var(--cp-paper)" strokeDasharray="13 12" strokeWidth="4" opacity=".6" />
                <rect y="19" width="160" height="20" fill="var(--cp-paper)" />
                <path d="M0 24H160 M10 34H160" stroke="var(--cp-ink)" strokeDasharray="10 10" strokeWidth="10" />
                <g className="dash-car" transform={`translate(80 ${y})`}>
                  <TopCar paint="var(--cp-team)" shape={player - 1} />
                </g>
              </svg>
              <span className="lane-control">
                <Player player={player} />
                {ready ? <Check /> : green ? <Zap /> : waiting ? <Hand /> : `P${player}`}
              </span>
            </button>
          )
        })}
        <div className="start-light" data-signal={green ? 'go' : waiting ? 'wait' : 'ready'} aria-hidden>
          {green ? <Zap /> : waiting ? <Hand /> : <Flag />}
        </div>
      </div>
      <div className="tools">
        <p role="status"><strong>{lights.phase === 'between' ? lights.message : green ? 'GO! Tap now!' :
          waiting ? 'Wait for green…' : first ? `Player ${3 - first}, tap to get ready.` : 'Both players: tap your lane.'}</strong></p>
        <p>First to {goal} points wins.</p>
      </div>
    </>
  )
}
