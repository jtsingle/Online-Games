import { useState } from 'react'
import { Lightbulb, Square } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { chainBoard, chooseEdge, drawEdge, newBoxes } from './duels'
import { range } from './grid'
import { useDelay } from './hooks'
import { Player, Players } from './Players'

export function Dots({ level, mode, paused, finish }: PlayProps) {
  const puzzle = mode === 2
  const [state, setState] = useState(() => puzzle ? chainBoard(level) : newBoxes(level + 1))
  const n = Math.sqrt(state.boxes.length)
  const [bonus, setBonus] = useState(false)
  const [hint, show] = useState(-1)
  const [miss, setMiss] = useState(false)
  const { edges, player, owners, last } = state
  const scores = [1, 2].map(p => owners.filter(o => o === p).length)
  const computer = mode === 1 && player === 2
  const done = !owners.includes(0)
  function draw(i: number) {
    if (paused || done || edges[i]) return
    const next = drawEdge(state, i)
    const earned = player === next.player
    if (puzzle && !earned) { setMiss(true); audio.play('bump'); return }
    setMiss(false)
    show(-1)
    setBonus(earned)
    setState(next)
    audio.play(earned ? 'match' : 'step')
  }
  useDelay(!paused && !done && computer, 530, () => draw(chooseEdge(state)), last)
  useDelay(!paused && done, 680, () => {
    if (puzzle) {
      finish({ cleared: true, title: 'Chain complete!', message: `You claimed all ${owners.length} boxes in one turn.` })
      return
    }
    const tie = scores[0] === scores[1]
    const winner = scores[0] > scores[1] ? 1 : 2
    const lost = !!mode && winner === 2
    finish({
      title: tie ? 'A draw!' : lost ? 'Computer wins' : mode ? 'You win!' : `Player ${winner} wins!`,
      message: `${scores[0]} to ${scores[1]}. You filled every box!`,
      cleared: !tie && !lost,
    })
  })
  const percent = (i: number) => `${100 * i / n}%`
  const size = percent(1)
  return (
    <>
      {puzzle ? (
        <div className="status">
          <span><Square />{scores[0]} / {owners.length} boxes</span>
          <button className="plain mini" disabled={done} onClick={() => show(chooseEdge(state))}><Lightbulb />Hint</button>
        </div>
      ) : <Players turn={player} computer={!!mode} scores={scores} />}
      <div className="board box-board" data-game="">
        <div>
          {owners.map((owner, i) => !!owner && (
            <div className="claimed bump" key={i} data-player={owner}
              style={{ left: percent(i % n), top: percent(Math.floor(i / n)), width: size, height: size }}>
              <Player player={owner} />
            </div>
          ))}
          {edges.map((owner, i) => {
            const horizontal = i < n * (n + 1)
            const index = horizontal ? i : i - n * (n + 1)
            const stride = horizontal ? n : n + 1
            const row = Math.floor(index / stride), col = index % stride
            return (
              <button key={i} className={`edge ${horizontal ? 'across' : 'down'} ${i === (puzzle ? hint : last) ? 'latest' : ''}`}
                style={{ left: percent(col), top: percent(row), [horizontal ? 'width' : 'height']: size }}
                aria-label={`${horizontal ? 'Across' : 'Down'} row ${row + 1} column ${col + 1}`}
                data-player={owner} disabled={!!owner || computer || done} onClick={() => draw(i)} />
            )
          })}
          {range((n + 1) ** 2).map(i => (
            <i key={i} style={{ left: percent(i % (n + 1)), top: percent(Math.floor(i / (n + 1))) }} />
          ))}
        </div>
      </div>
      <div className="tools">
        {puzzle ? <p aria-live="polite">{miss ? 'Try a box with three sides.' : 'Close a box on every move.'}</p> : <>
          <p aria-live="polite"><strong>{done ? 'All boxes filled!' : computer ? 'Computer is thinking…' :
            `Player ${player}, ${bonus ? 'go again!' : 'tap a line.'}`}</strong></p>
          <p>Close a box to claim it and take another turn.</p>
        </>}
      </div>
    </>
  )
}
