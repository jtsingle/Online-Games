import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import type { Direction } from './grid'

export function Arrows({ move }: { move: (dir: Direction) => void }) {
  return (
    <div className="arrows" data-game="">
      <button aria-label="Move left" onClick={() => move('left')}><ArrowLeft /></button>
      <button aria-label="Move up" onClick={() => move('up')}><ArrowUp /></button>
      <button aria-label="Move down" onClick={() => move('down')}><ArrowDown /></button>
      <button aria-label="Move right" onClick={() => move('right')}><ArrowRight /></button>
    </div>
  )
}
