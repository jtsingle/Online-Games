import { useState } from 'react'
import { Target, Undo2 } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import type { Direction } from './grid'
import { useSteer } from './hooks'
import { Arrows } from './controls'
import { addTile, classicTargets, mergeBoards, noMoves, slide, targets } from './puzzles'

export function Numbers({ level, paused, finish }: PlayProps) {
  const target = targets[level - 1]
  const puzzle = mergeBoards[level - classicTargets.length - 1]
  const [board, setBoard] = useState(() => ({
    cells: puzzle ?? addTile(addTile(Array<number>(16).fill(0))), score: 0,
  }))
  const [history, save] = useState<typeof board[]>([])
  const [merged, mark] = useState<number[]>([])
  function move(direction: Direction) {
    if (paused) return
    const { next, points, combined, changed } = slide(board.cells, direction)
    if (!changed) { audio.play('bump'); return }
    const cells = puzzle ? next : addTile(next)
    const score = board.score + points
    save(puzzle ? [...history.slice(-63), board] : [board])
    setBoard({ cells, score })
    mark(combined)
    if (cells.includes(target)) {
      finish({ cleared: true, score, title: `You made ${target}!`, message: `You scored ${score} points.` })
    } else if (noMoves(cells)) {
      finish({ cleared: false, score, title: 'Board full', message: `You reached ${Math.max(...cells)} and scored ${score}. Try keeping a big tile in a corner.` })
    } else audio.play(points ? 'match' : 'step')
  }
  const swipe = useSteer(paused, move)
  return (
    <>
      <div className="status"><span><Target />Make {target}</span><span>Score: {board.score}</span></div>
      <div className="board number-board" aria-label="Number tiles" {...swipe}>
        {board.cells.map((tile, i) => (
          <div key={`${i}-${tile}`} className={merged.includes(i) ? 'bump' : ''}
            data-power={tile && Math.log2(tile)}>{tile || ''}</div>
        ))}
      </div>
      <div className="tools">
        <Arrows move={move} />
        <div className="tool-line">
          <p>{puzzle ? 'Merge down to one tile.' : 'Swipe to add equal tiles.'}</p>
          <button className="plain mini" disabled={!history.length} onClick={() => {
            setBoard(history[history.length - 1])
            save(history.slice(0, -1))
            mark([])
          }}><Undo2 />Undo</button>
        </div>
      </div>
    </>
  )
}
