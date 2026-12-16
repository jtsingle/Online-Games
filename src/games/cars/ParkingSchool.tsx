import { useState } from 'react'
import { ArrowDown, ArrowUp, CornerUpLeft, CornerUpRight, Lightbulb, ParkingSquare, TrafficCone, Undo2 } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { range } from '../grid'
import { useKey } from '../hooks'
import { drivingRoute, lessons, parked, steering, type CarPose, type Control } from './parkingRules'
import { center } from './streets'
import { TopCar } from './Vehicles'

const pedals = [
  { action: 'left', label: 'Left', key: 'ArrowLeft', Icon: CornerUpLeft },
  { action: 'forward', label: 'Forward', key: 'ArrowUp', Icon: ArrowUp },
  { action: 'reverse', label: 'Reverse', key: 'ArrowDown', Icon: ArrowDown },
  { action: 'right', label: 'Right', key: 'ArrowRight', Icon: CornerUpRight },
] as const

function pose({ rear, direction }: CarPose) {
  return `translate(${center(rear, 6)}) rotate(${direction * 90}) translate(0 -50)`
}

export function ParkingSchool({ level, mode, finish, paused }: PlayProps) {
  const lot = lessons[level - 1]
  const [history, update] = useState([lot.start])
  const [hint, showHint] = useState(false)
  const [blocked, bump] = useState(false)
  const car = history[history.length - 1]
  const guide = mode === 0 || hint ? drivingRoute(lot, car)[0] : undefined

  function drive(action: Control) {
    if (paused || parked(lot, car)) return
    const next = steering(lot, car).find(choice => choice.move === action)
    if (!next) { bump(true); audio.play('bump'); return }
    bump(false)
    showHint(false)
    update([...history, next.state])
    if (parked(lot, next.state)) {
      finish({ cleared: true, title: 'Parked perfectly!', message: `You lined up the car in ${history.length} moves.` })
    } else audio.play(action === 'reverse' ? 'horn' : 'engine')
  }
  useKey(!paused, event => {
    const pedal = pedals.find(p => p.key === event.key)
    if (pedal && !event.repeat) { event.preventDefault(); drive(pedal.action) }
  })
  return (
    <>
      <div className="status"><span><ParkingSquare />Moves: {history.length - 1}</span>
        <button className="plain mini" disabled={history.length === 1} onClick={() => {
          update(history.slice(0, -1)); showHint(false); bump(false)
        }}><Undo2 />Undo</button>
      </div>
      <div className="board car-scene school-lot">
        <svg viewBox="0 0 600 600" aria-label="Parking lesson">
          {range(36).map(i => (
            <g key={i} transform={`translate(${center(i, 6)})`}>
              <rect x="-49" y="-49" width="98" height="98" rx="7" fill="var(--cp-road)" />
              {lot.cones.includes(i) && <>
                <ellipse cy="28" rx="33" ry="10" fill="var(--cp-ink)" opacity=".38" />
                <TrafficCone x="-34" y="-35" width="68" height="68" color="var(--cp-paper)" fill="var(--cp-warning)" />
              </>}
            </g>
          ))}
          <g transform={pose(lot.goal)}>
            <rect x="-45" y="-95" width="90" height="190" rx="12" fill="var(--cp-success)" strokeWidth="6"
              stroke="var(--cp-paper)" strokeDasharray="16 6" />
            <ArrowUp x="-31" y="-80" width="62" height="62" color="var(--cp-paper)" strokeWidth="3.5" />
            <text textAnchor="middle" y="58" fill="var(--cp-paper)" fontSize="70" fontWeight="800">P</text>
          </g>
          <g transform={pose(car)} className="school-car">
            <g transform="scale(1.62 2.32)"><TopCar paint="var(--cp-warning)" /></g>
            <ArrowUp x="-19" y="-71" width="38" height="38" color="var(--cp-ink)" strokeWidth="3" />
          </g>
        </svg>
      </div>
      <div className="tools">
        <div className="school-keys" data-game="">
          {pedals.map(({ action, label, Icon }) => (
            <button key={action} className={`key ${action === guide ? 'cue' : ''}`} onClick={() => drive(action)}>
              <Icon />{label}
            </button>
          ))}
        </div>
        <div className="tool-line">
          <p role="status">{blocked ? 'Not enough room. Try another way.' : 'Match the arrows in the green bay.'}</p>
          {!!mode && <button className="plain mini" onClick={() => { showHint(true); bump(false) }}><Lightbulb />Hint</button>}
        </div>
      </div>
    </>
  )
}
