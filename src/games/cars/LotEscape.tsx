import { useRef, useState, type PointerEvent } from 'react'
import { ArrowUp, ChevronsRight, Lightbulb, ParkingSquare, Undo2 } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { escaped, exitLots, exitRoute, slides, vehicles } from './parkingRules'
import { TopCar } from './Vehicles'

const colors = ['var(--cp-link)', 'var(--cp-warning)', 'var(--cp-success)', 'var(--cp-border-strong)']
const cell = (x: number) => `${100 * x / 6}%`

export function LotEscape({ level, paused, finish }: PlayProps) {
  const [history, setHistory] = useState(() => [vehicles(exitLots[level - 1])])
  const [selected, select] = useState(0)
  const [hint, showHint] = useState(false)
  const [offset, drag] = useState(0)
  const origin = useRef<{ pointer: number; start: number; unit: number } | null>(null)
  const cars = history[history.length - 1]
  const moves = slides(cars).filter(option => option.move.car === selected)
  const suggestion = hint ? exitRoute(cars)[0] : undefined

  function slide(by: number) {
    if (paused || escaped(cars)) return
    const next = moves.find(option => option.move.by === by)
    if (!next) { audio.play('bump'); return }
    showHint(false)
    setHistory([...history, next.state])
    if (escaped(next.state)) {
      finish({ cleared: true, title: 'Clear road!', message: `You got the red car out in ${history.length} slides.` })
    } else audio.play('engine')
  }
  function begin(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (paused || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const rect = event.currentTarget.getBoundingClientRect()
    const horizontal = cars[index].step === 1
    origin.current = { pointer: event.pointerId, start: horizontal ? event.clientX : event.clientY,
      unit: (horizontal ? rect.width : rect.height) / cars[index].length }
    select(index)
    if (index !== selected) showHint(false)
  }
  function delta(event: PointerEvent) {
    const start = origin.current
    if (!start || start.pointer !== event.pointerId || paused) return 0
    const coord = cars[selected].step === 1 ? event.clientX : event.clientY
    const amounts = moves.map(option => option.move.by)
    return Math.min(Math.max(0, ...amounts), Math.max(Math.min(0, ...amounts), (coord - start.start) / start.unit))
  }
  function release(event: PointerEvent) {
    if (origin.current?.pointer !== event.pointerId) return
    const by = Math.round(delta(event))
    origin.current = null
    drag(0)
    if (by) slide(by)
  }
  function guide() {
    const best = exitRoute(cars)[0]
    if (best) { showHint(true); select(best.car) }
  }
  return (
    <>
      <div className="status">
        <span><ParkingSquare />Slides: {history.length - 1}</span>
        <button className="plain mini" disabled={history.length === 1} onClick={() => {
          setHistory(history.slice(0, -1)); showHint(false)
        }}><Undo2 />Undo</button>
      </div>
      <div className="board car-scene sliding-lot" data-game="">
        <ChevronsRight className="exit-sign" strokeWidth={3} />
        <div className="cars-grid">
          {cars.map((car, index) => {
            const horizontal = car.step === 1
            const shift = selected === index ? offset : 0
            return (
              <button key={index} className="slider-car" aria-label={index === 0 ? 'Red car' : `Vehicle ${index + 1}`}
                aria-pressed={index === selected}
                style={{ left: cell(car.at % 6 + (horizontal ? shift : 0)), top: cell(Math.floor(car.at / 6) + (horizontal ? 0 : shift)),
                  width: cell(horizontal ? car.length : 1), height: cell(horizontal ? 1 : car.length) }}
                onPointerDown={event => begin(event, index)}
                onPointerMove={event => { if (origin.current?.pointer === event.pointerId) drag(delta(event)) }}
                onPointerUp={release} onPointerCancel={() => { origin.current = null; drag(0) }}
                onClick={event => { if (!event.detail) { select(index); showHint(false) } }}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                  <g transform={`translate(50 50) rotate(${horizontal ? 90 : 0}) scale(1.58 1.24)`}>
                    <TopCar paint={index === 0 ? 'var(--cp-danger)' : colors[(index - 1) % colors.length]} shape={index % 4} />
                  </g>
                </svg>
              </button>
            )
          })}
          {!offset && moves.map(({ move, state }) => {
            const { at, length, step } = state[selected]
            const end = move.by > 0 ? at + step * (length - 1) : at
            const angle = step === 1 ? Math.sign(move.by) * 90 : move.by > 0 ? 180 : 0
            return (
              <button key={end} className={`slide-to ${suggestion?.by === move.by ? 'suggested' : ''}`}
                aria-label={`Slide to ${end + 1}`} style={{ left: cell(end % 6), top: cell(Math.floor(end / 6)) }}
                onClick={() => slide(move.by)}>
                <ArrowUp style={{ transform: `rotate(${angle}deg)` }} />
              </button>
            )
          })}
        </div>
      </div>
      <div className="tools">
        <p role="status">{hint ? 'Tap the gold arrow.' : !moves.length ? 'That car is blocked. Pick another.' :
          'Drag a car, or select it and tap an arrow.'}</p>
        <button className="secondary mini" onClick={guide}><Lightbulb />Hint</button>
      </div>
    </>
  )
}
