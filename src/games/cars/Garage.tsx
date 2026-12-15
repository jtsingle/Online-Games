import { useRef, useState, type PointerEvent } from 'react'
import { Bike, Bolt, CarFront, Check, Flag, Flower2, Gift, Heart, Leaf, Luggage, Star, Tent, Wrench } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { SideCar, Wheel } from './Vehicles'
import { StarDrive } from './StarDrive'

const targets = [[92, 199], [256, 199], [170, 106], [301, 157], [166, 43]]
const baseParts = ['Back wheel', 'Front wheel', 'Windows', 'Headlight']
const extras = [
  { name: 'Race flag', Icon: Flag }, { name: 'Luggage', Icon: Luggage }, { name: 'Bike', Icon: Bike },
  { name: 'Tent', Icon: Tent }, { name: 'Flower', Icon: Flower2 }, { name: 'Present', Icon: Gift },
]
const paints = ['danger', 'warning', 'success', 'link', 'accent']
const paintNames = ['Red', 'Gold', 'Green', 'Blue', 'Rose']
const stickers = [Star, Heart, Leaf, Bolt]
const stickerNames = ['Star', 'Heart', 'Leaf', 'Bolt']

function Part({ part, level }: { part: number; level: number }) {
  if (part === 4) {
    const { Icon } = extras[Math.floor((level - 7) / 2)]
    return <Icon size={42} color="var(--cp-ink)" />
  }
  return (
    <svg viewBox="0 0 84 72" aria-hidden>
      {part < 2 ? <Wheel x={42} y={36} radius={28} /> : part === 2 ? (
        <g stroke="var(--cp-ink)" strokeWidth="3">
          <path d="M5 48Q12 24 35 24H53Q68 24 78 48Z" fill="var(--cp-glass)" />
          <path d="M42 24V48" />
        </g>
      ) : (
        <g>
          <circle cx="42" cy="36" r="21" fill="var(--cp-warning)" stroke="var(--cp-ink)" strokeWidth="3" />
          <circle cx="34" cy="30" r="7" fill="var(--cp-paper)" />
        </g>
      )}
    </svg>
  )
}

export function Garage(props: PlayProps) {
  const { level, paused } = props
  const [parts, fit] = useState<number[]>([])
  const [color, paint] = useState((level + 1) % paints.length)
  const [sticker, stick] = useState((level - 1) % stickers.length)
  const [driving, drive] = useState(false)
  const [held, hold] = useState<{ part: number; x: number; y: number }>()
  const [miss, setMiss] = useState(false)
  const board = useRef<HTMLDivElement>(null)
  const start = useRef([0, 0])
  const extra = extras[Math.floor((level - 7) / 2)]
  const names = extra ? [...baseParts, extra.name] : baseParts
  const done = parts.length === names.length
  const finish = `var(--cp-${paints[color]})`
  if (driving) return <StarDrive {...props} paint={finish} sticker={sticker} testDrive />

  function snap(part: number) {
    if (paused || parts.includes(part)) return
    audio.play(parts.length === names.length - 1 ? 'horn' : 'bolt')
    fit([...parts, part])
    setMiss(false)
  }
  function release(event: PointerEvent, part: number) {
    hold(undefined)
    if (Math.hypot(event.clientX - start.current[0], event.clientY - start.current[1]) < 10) {
      snap(part)
      return
    }
    if (!board.current) return
    const rect = board.current.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width * 360
    const y = (event.clientY - rect.top) / rect.height * 270
    const slot = targets.findIndex(([sx, sy], i) =>
      !parts.includes(i) && (part === i || (part < 2 && i < 2)) && Math.hypot(x - sx, y - sy) < 55)
    if (slot >= 0) snap(slot)
    else { setMiss(true); audio.play('bump') }
  }
  return (
    <>
      <div className="status"><span><Wrench />{parts.length} / {names.length} parts</span><span>{level % 2 ? 'Coupe' : 'Wagon'}</span></div>
      <div ref={board} className="board car-scene garage-bay">
        <svg viewBox="0 0 360 270" aria-hidden>
          <path d="M0 185H360V270H0Z" fill="var(--cp-border-strong)" opacity=".23" />
          <path d="M20 36H340M20 55H340" stroke="var(--cp-border-strong)" strokeWidth="4" strokeDasharray="3 12" opacity=".4" />
          <ellipse cx="180" cy="231" rx="143" ry="13" fill="var(--cp-ink)" opacity=".18" />
          <SideCar paint={finish} shape={sticker} parts={parts} wagon={level % 2 === 0} />
          {extra && <g>
            <rect x="119" y="61" width="94" height="8" rx="3" fill="var(--cp-ink)" />
            <rect x="134" y="10" width="64" height="52" rx="10" fill="var(--cp-paper)"
              stroke="var(--cp-ink)" strokeWidth="3" strokeDasharray={parts.includes(4) ? undefined : '6 4'} />
            <extra.Icon x="144" y="14" width="44" height="44" color="var(--cp-ink)" opacity={parts.includes(4) ? 1 : .25} />
          </g>}
        </svg>
      </div>
      <div className="tools car-scene">
        {!done ? <>
          <div className="parts" data-game="" style={{ gridTemplateColumns: `repeat(${names.length}, 1fr)` }}>
            {names.map((name, i) => (
              <button key={name} className="key" aria-label={`Fit ${name}`} disabled={parts.includes(i)}
                onPointerDown={event => {
                  if (!event.isPrimary) return
                  event.currentTarget.setPointerCapture(event.pointerId)
                  start.current = [event.clientX, event.clientY]
                }} onPointerMove={event => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) hold({ part: i, x: event.clientX, y: event.clientY })
                }} onPointerUp={event => release(event, i)} onPointerCancel={() => hold(undefined)}
                onClick={event => { if (!event.detail) snap(i) }}>
                {parts.includes(i) ? <Check /> : <Part part={i} level={level} />}
              </button>
            ))}
            {held && <div className="held" style={{ left: held.x, top: held.y }}><Part part={held.part} level={level} /></div>}
          </div>
          <p>{miss ? 'Try the matching shape, or tap a part.' : 'Tap the parts or drag them into place.'}</p>
        </> : <>
          <div className="paint-pots" aria-label="Paint colors" role="group">
            {paints.map((name, i) => (
              <button key={name} aria-label={paintNames[i]} aria-pressed={i === color} onClick={() => paint(i)}
                style={{ background: `var(--cp-${name})` }}>{i === color && <Check />}</button>
            ))}
          </div>
          <div className="tool-line">
            {stickers.map((Icon, i) => (
              <button key={i} className="key sticker" aria-label={`${stickerNames[i]} sticker`} aria-pressed={i === sticker} onClick={() => stick(i)}>
                <Icon />
              </button>
            ))}
          </div>
          <button className="primary" onClick={() => { audio.play('engine'); drive(true) }}><CarFront />Test drive</button>
        </>}
      </div>
    </>
  )
}
