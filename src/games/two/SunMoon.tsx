import { useState } from 'react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { boardLines, winningLine } from '../duels'
import { Player, Players } from '../Players'

export function SunMoon({ mode, paused, finish }: PlayProps) {
  const size = 3 + mode
  const need = size === 5 ? 4 : 3
  const [lines] = useState(() => boardLines(size, size, need))
  const [cells, mark] = useState(() => Array<number>(size * size).fill(0))
  const turn = 1 + cells.filter(Boolean).length % 2
  const win = winningLine(cells, lines)

  function place(i: number) {
    if (paused || win || cells[i]) return
    const next = [...cells]
    next[i] = turn
    mark(next)
    if (winningLine(next, lines)) {
      finish({ cleared: true, title: `Player ${turn} wins!`, message: `${need} ${turn === 1 ? 'suns' : 'moons'} in a row.` })
    } else if (!next.includes(0)) {
      finish({ cleared: false, title: 'A draw!', message: 'You filled the board together. Swap sides for another game.' })
    } else audio.play(turn === 1 ? 'tootDo' : 'tootSol')
  }

  return (
    <>
      <Players turn={win ? cells[win[0]] : turn} computer={false} />
      <div className="board solar-board" data-game=""
        style={{ gridTemplate: `repeat(${size}, 1fr) / repeat(${size}, 1fr)` }}>
        {cells.map((player, i) => (
          <button key={i} data-player={player} disabled={!!win || !!player}
            aria-label={`Square ${i + 1}${player ? `, Player ${player}` : ''}`}
            className={win?.includes(i) ? 'solar-win' : ''} onClick={() => place(i)}>
            {!!player && <Player player={player} />}
          </button>
        ))}
      </div>
      <div className="tools">
        <p><strong>Get {need} in a row</strong></p>
        <p>Across, down or diagonally.</p>
      </div>
    </>
  )
}
