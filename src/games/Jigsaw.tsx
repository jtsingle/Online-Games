import { useRef, useState, type PointerEvent } from 'react'
import { Eye, Puzzle } from 'lucide-react'
import { audio } from '../audio'
import { pictures } from '../art'
import type { PlayProps } from '../model'
import { cellAt, range, shuffle } from './grid'

// Trace clockwise. A shared boundary has equal and opposite tabs on the two pieces.
function outline(index: number, n: number) {
  const col = index % n, row = Math.floor(index / n)
  let x = col * 100, y = row * 75
  let path = `M ${x},${y}`
  function edge(dx: number, dy: number, tab: number) {
    const depth = tab * 16 / Math.hypot(dx, dy)
    const at = (t: number, h = 0) => `${x + dx * t + h * dy * depth},${y + dy * t - h * dx * depth}`
    if (tab) {
      path += ` L ${at(.4)} C ${at(.49)} ${at(.23, 1)} ${at(.5, 1)} C ${at(.77, 1)} ${at(.51)} ${at(.6)}`
    }
    path += ` L ${at(1)}`
    x += dx
    y += dy
  }
  const side = (i: number) => i % 2 ? 1 : -1
  edge(100, 0, row ? side(index) : 0)
  edge(0, 75, col < n - 1 ? side(index + 1) : 0)
  edge(-100, 0, row < n - 1 ? -side(index + n) : 0)
  edge(0, -75, col ? -side(index) : 0)
  return path + ' Z'
}

export function Jigsaw({ mode, level, paused, finish }: PlayProps) {
  const size = mode + 2
  const picture = pictures[level - 1]
  const board = useRef<HTMLDivElement>(null)
  const [tray] = useState(() => shuffle(range(size ** 2)))
  const [paths] = useState(() => range(size ** 2).map(i => outline(i, size)))
  const [placed, place] = useState<number[]>([])
  const [picked, pick] = useState(-1)
  const [preview, show] = useState(false)
  const [wrong, miss] = useState(-1)
  const [pointer, drag] = useState<{ x: number; y: number }>()
  const start = useRef({ x: 0, y: 0 })
  const fullWidth = 100 * size, fullHeight = 75 * size

  function select(i: number) {
    pick(i)
    show(false)
    miss(-1)
    audio.play('flip')
  }
  function drop(target: number, piece = picked) {
    if (paused || piece < 0 || target < 0 || placed.includes(piece)) return
    show(false)
    if (target !== piece) { miss(target); audio.play('bump'); return }
    place([...placed, piece])
    miss(-1)
    pick(-1)
    if (placed.length + 1 === paths.length) {
      finish({ cleared: true, title: 'Picture complete!', message: `All ${paths.length} pieces fit perfectly.` })
    } else audio.play('match')
  }
  function move(event: PointerEvent) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 6) {
      drag({ x: event.clientX, y: event.clientY })
    }
  }
  function cutout(piece: number, id: string) {
    const x = piece % size * 100, y = Math.floor(piece / size) * 75
    return (
      <svg viewBox={`${x - 18} ${y - 18} 136 111`} aria-hidden>
        <defs><clipPath id={id}><path d={paths[piece]} /></clipPath></defs>
        <image href={picture} width={fullWidth} height={fullHeight} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />
        <path d={paths[piece]} fill="none" stroke="var(--cp-border-strong)" strokeWidth={1.25} />
      </svg>
    )
  }
  return (
    <>
      <div className="status"><span><Puzzle />{placed.length} / {paths.length} pieces</span>
        <button className="plain mini" aria-pressed={preview} onClick={() => show(!preview)}>
          <Eye />{preview ? 'Hide' : 'Preview'}
        </button>
      </div>
      <div className="board picture-board" ref={board} data-game="">
        <svg viewBox={`0 0 ${fullWidth} ${fullHeight}`} aria-hidden>
          <defs>
            <clipPath id="completed">{placed.map(i => <path key={i} d={paths[i]} />)}</clipPath>
          </defs>
          <image href={picture} width={fullWidth} height={fullHeight} preserveAspectRatio="xMidYMid slice" opacity={mode ? .07 : .23} />
          <image href={picture} width={fullWidth} height={fullHeight} preserveAspectRatio="xMidYMid slice" clipPath={preview ? undefined : 'url(#completed)'} />
          {!preview && paths.map((d, i) => (
            <path key={i} d={d} stroke={wrong === i ? 'var(--cp-danger)' : 'var(--cp-border-strong)'} strokeWidth={wrong === i ? 3 : 1} fill="none" />
          ))}
        </svg>
        <div className="board-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
          {paths.map((_, i) => (
            <button key={i} disabled={placed.includes(i)} aria-label={`Space ${i + 1}`} onClick={() => { show(false); drop(i) }} />
          ))}
        </div>
      </div>
      <div className="tools">
        <p aria-live="polite">{wrong !== -1 ? 'Not quite. Try another space.' : picked < 0 ? 'Pick a piece or drag it into place.' : 'Tap its space in the picture.'}</p>
        <div className={`tray tray-${size}`} data-game="">
          {tray.map((piece, i) => (
            <button key={piece} disabled={placed.includes(piece)} aria-pressed={picked === piece} aria-label={`Piece ${i + 1}`}
              onClick={event => { if (!event.detail) select(piece) }}
              onPointerDown={event => {
                if (paused || !event.isPrimary) return
                event.currentTarget.setPointerCapture(event.pointerId)
                start.current = { x: event.clientX, y: event.clientY }
                select(piece)
              }} onPointerMove={move} onPointerCancel={() => drag(undefined)}
              onPointerUp={event => {
                drag(undefined)
                if (board.current) drop(cellAt(board.current.getBoundingClientRect(), event.clientX, event.clientY, size), piece)
              }}>
              {!placed.includes(piece) && cutout(piece, `part-${piece}`)}
            </button>
          ))}
        </div>
        {pointer && picked !== -1 && <div className="held" style={{ left: pointer.x, top: pointer.y }}>{cutout(picked, 'dragging')}</div>}
      </div>
    </>
  )
}
