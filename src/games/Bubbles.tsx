import { useState } from 'react'
import { Flower2, Heart, Leaf, Lightbulb, Moon, Star, Sun } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { range } from './grid'
import { useDelay } from './hooks'
import { bestCluster, cluster, refill } from './puzzles'

const shapes = [Heart, Star, Leaf, Moon, Sun]
const names = ['heart', 'star', 'leaf', 'moon', 'sun']

export function Bubbles({ level, mode, paused, finish }: PlayProps) {
  const size = 5 + Math.floor((level - 1) / 6)
  const colors = 3 + Math.floor((level - 1) / 7)
  const target = 14 + level * 3
  const [cells, fill] = useState(() => refill([], new Set(range(size * size)), size, colors))
  const [popped, count] = useState(0)
  const [moves, setMoves] = useState(Math.ceil(target / (level > 12 ? 3 : 3.5)) + 2)
  const [score, setScore] = useState(0)
  const [hint, setHint] = useState(new Set<number>())
  const [miss, setMiss] = useState(-1)
  const [burst, setBurst] = useState(new Set<number>())
  useDelay(!paused && burst.size > 0, 180, () => {
    fill(refill(cells, burst, size, colors))
    setBurst(new Set())
  })
  function pop(cell: number) {
    if (paused || burst.size) return
    const group = cluster(cells, size, cell)
    setHint(new Set())
    if (group.size < 2) { setMiss(cell); audio.play('bump'); return }
    setMiss(-1)
    setBurst(group)
    const next = popped + group.size
    const points = score + group.size ** 2
    setScore(points)
    count(next)
    setMoves(moves - 1)
    if (next >= target) {
      finish({ cleared: true, title: 'Garden in bloom!', message: `${next} bubbles popped for ${points} points.`, score: points })
    } else if (mode && moves === 1) {
      finish({ cleared: false, title: 'Out of moves', message: `${next} of ${target} bubbles popped. Try the largest groups first.`, score: points })
    } else audio.play(group.size >= 5 ? 'star' : 'pop')
  }
  return (
    <>
      <div className="status"><span><Flower2 />{popped} / {target}</span>
        <span>{mode ? `${moves} moves left` : `Score: ${score}`}</span>
      </div>
      <div className="board bubble-board" data-game="">
        <div className="board-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
          {cells.map((color, i) => {
            const Shape = shapes[color]
            return (
              <button key={`${color}-${i}`} className={`bubble type-${color} ${hint.has(i) ? 'lit' : ''} ${burst.has(i) ? 'burst' : ''} ${miss === i ? 'miss' : ''}`}
                aria-label={`${names[color]} bubble ${i + 1}`} onClick={() => pop(i)}>
                <Shape fill="currentColor" size="45%" strokeWidth={1} />
              </button>
            )
          })}
        </div>
      </div>
      <div className="tools">
        <p aria-live="polite">{miss >= 0 ? 'That one needs a matching neighbor.' : 'Pop two or more touching shapes.'}</p>
        <button className="secondary mini" onClick={() => { setMiss(-1); setHint(bestCluster(cells, size)) }} disabled={burst.size > 0}>
          <Lightbulb />Hint
        </button>
      </div>
    </>
  )
}
