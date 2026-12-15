import { useState } from 'react'
import { Eraser, Grid3X3, Lightbulb, Pencil } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { range } from './grid'
import { useKey } from './hooks'
import { peers, sudokuGrid } from './sudokuGrid'

const fruit = ['', '🍎', '🍇', '🍋', '🍒']

export function Sudoku({ level, mode, finish, paused }: PlayProps) {
  const [{ size, width, height, answer, givens }] = useState(() => sudokuGrid(mode, level))
  const [cells, fill] = useState(givens)
  const [notes, jot] = useState(() => cells.map(() => 0))
  const [pencil, toggle] = useState(false)
  const [selected, select] = useState(givens.indexOf(0))
  const [hints, count] = useState(0)
  const digits = range(size).map(i => i + 1)
  const label = (value: number) => mode ? value || '' : fruit[value]
  function enter(at: number, value: number, hint = false) {
    if (paused || at < 0 || givens[at]) return
    if (pencil && !hint && value) {
      if (cells[at]) return
      jot(notes.map((n, i) => at === i ? n ^ (1 << value) : n))
      audio.play('step')
      return
    }
    const next = [...cells]
    next[at] = value
    fill(next)
    jot(notes.map((n, i) => i === at ? 0 : peers(size, i, at) ? n & ~(1 << value) : n))
    if (hint) { count(hints + 1); select(at); toggle(false) }
    if (next.every((v, i) => v === answer[i])) {
      finish({ cleared: true, title: 'Puzzle solved!', message: 'Every row, column and box is complete.' })
    } else {
      const conflict = value && next.some((v, i) => i !== at && v === value && peers(size, i, at))
      audio.play(conflict ? 'bump' : hint ? 'star' : 'step')
    }
  }
  function hint() {
    const at = cells[selected] !== answer[selected] ? selected : cells.findIndex((v, i) => v !== answer[i])
    enter(at, answer[at], true)
  }
  useKey(!paused, event => {
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      enter(selected, 0)
    } else if (digits.includes(Number(event.key))) enter(selected, Number(event.key))
  })
  return (
    <>
      <div className="status"><span><Grid3X3 />{cells.filter(v => !v).length} empty</span><span>Hints: {hints}</span></div>
      <div className="board sudoku-board" data-game="" style={{ gridTemplateColumns: `repeat(${size}, 1fr)`, gridTemplateRows: `repeat(${size}, 1fr)` }}>
        {cells.map((value, i) => {
          const conflict = value && cells.some((v, j) => i !== j && v === value && peers(size, i, j))
          const row = Math.floor(i / size), col = i % size
          return (
            <button key={i} className={`${givens[i] ? 'given' : ''} ${peers(size, selected, i) ? 'related' : ''} ${conflict ? 'conflict' : ''}`}
              style={{ fontSize: `${53 / size}cqw`, borderTopWidth: row ? row % height ? 1 : 3 : 0,
                borderLeftWidth: col ? col % width ? 1 : 3 : 0 }}
              aria-label={`Row ${row + 1}, column ${col + 1}: ${label(value) || 'empty'}${givens[i] ? ', given' : ''}`}
              aria-pressed={selected === i} onClick={() => { select(i); audio.play('tap') }}>
              {value ? label(value) : notes[i] > 0 && (
                <span className="marks">{digits.map(d => <small key={d}>{notes[i] & (1 << d) ? d : ''}</small>)}</span>
              )}
            </button>
          )
        })}
      </div>
      <div className="tools">
        <div className={`digits size-${size}`} data-game="">
          {digits.map(d => (
            <button className="key" key={d} disabled={!!givens[selected]} onClick={() => enter(selected, d)}>{label(d)}</button>
          ))}
        </div>
        <div className="tool-line">
          {mode !== 0 && <button className="secondary mini" aria-pressed={pencil} onClick={() => toggle(!pencil)}><Pencil />Notes</button>}
          <button className="secondary mini" disabled={!!givens[selected]} onClick={() => enter(selected, 0)}><Eraser />Erase</button>
          <button className="plain mini" onClick={hint}><Lightbulb />Hint</button>
        </div>
        {givens[selected] !== 0 && <p>This clue is fixed. Pick a blank space.</p>}
      </div>
    </>
  )
}
