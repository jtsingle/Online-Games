import { useState } from 'react'
import { ChevronDown, Lightbulb } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { chooseColumn, discHint, discOpening, dropDisc, fourLine } from './duels'
import { range } from './grid'
import { useDelay, useKey } from './hooks'
import { Player, Players } from './Players'

export function Four({ level, mode, paused, finish }: PlayProps) {
  const [puzzle] = useState(() => mode === 3 ? discOpening(level) : null)
  const [cells, setCells] = useState(() => puzzle?.cells ?? Array<number>(42).fill(0))
  const [last, mark] = useState(-1)
  const [hint, show] = useState(false)
  const placed = cells.filter(Boolean).length
  const turn = placed % 2 + 1
  const left = puzzle ? puzzle.limit - Math.ceil((placed - puzzle.cells.filter(Boolean).length) / 2) : Infinity
  const computer = mode > 0 && turn === 2
  const line = fourLine(cells)
  const done = !!line || !cells.includes(0) || left === 0
  const suggested = hint ? discHint(cells, left) : undefined
  function drop(column: number) {
    if (paused || done || cells[column]) return
    const next = dropDisc(cells, column, turn)
    show(false)
    setCells(next)
    mark(next.findIndex((v, i) => cells[i] !== v))
    audio.play('bounce')
  }
  useDelay(!paused && computer && !done, 520, () => drop(chooseColumn(cells, mode >= 2)))
  useDelay(!paused && done, 960, () => {
    const winner = line && cells[line[0]]
    if (puzzle) {
      finish({
        cleared: winner === 1,
        title: winner === 1 ? 'Four connected!' : 'Try another column',
        message: winner === 1 ? 'You found the winning line.' : 'Use Hint to look for the winning move.',
      })
      return
    }
    const lost = mode > 0 && winner === 2
    finish({
      cleared: !!winner && !lost,
      title: !winner ? 'A draw!' : lost ? 'Computer wins' : mode ? 'You win!' : `Player ${winner} wins!`,
      message: !winner ? 'The board is full. Nice work by both sides!' : 'Four discs connected in a straight line.',
    })
  })
  useKey(!paused && !computer, event => {
    if (event.key >= '1' && event.key <= '7') drop(Number(event.key) - 1)
  })
  return (
    <>
      <Players turn={turn} computer={!!mode} />
      <div className="board disc-board" data-game="">
        {range(7).map(col => (
          <button key={col} className={suggested === col ? 'help-glow' : ''} aria-label={`Drop in column ${col + 1}`}
            disabled={done || computer || !!cells[col]} onClick={() => drop(col)}>
            <ChevronDown size={20} />
            {range(6).map(row => {
              const pos = col + row * 7
              return (
                <span key={row} className={`slot ${line?.includes(pos) ? 'winner' : ''}`}>
                  {cells[pos] > 0 && (
                    <span data-player={cells[pos]} className={pos === last ? 'fall' : ''}>
                      <Player player={cells[pos]} />
                    </span>
                  )}
                </span>
              )
            })}
          </button>
        ))}
      </div>
      <div className="tools">
        <p aria-live="polite"><strong>{done ? 'Round over' : computer ? 'Computer is thinking…' : `Player ${turn}, tap a column.`}</strong></p>
        {puzzle ? (
          <div className="tool-line">
            <p>{hint && suggested === undefined ? 'Try restarting this puzzle.' : `${left} ${left === 1 ? 'move' : 'moves'} left`}</p>
            <button className="plain mini" disabled={computer || done} onClick={() => show(true)}><Lightbulb />Hint</button>
          </div>
        ) : <p>Get four across, down or diagonally.</p>}
      </div>
    </>
  )
}
