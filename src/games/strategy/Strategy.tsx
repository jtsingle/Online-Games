import { useState, type PointerEvent } from 'react'
import { ArrowUpDown, Check, Undo2 } from 'lucide-react'
import { audio } from '../../audio'
import type { Outcome, PlayProps } from '../../model'
import { cellAt, range } from '../grid'
import { useDelay } from '../hooks'
import { fiveInARow, size } from './gomoku'
import { advance, chinese, repeated, western, type Ending, type Move, type Position } from './royal'
import { ComputerTurn } from './ComputerTurn'
import { characters, owner } from './xiangqi'
import { ChessPiece, RiverBoard, StoneBoard } from './Pieces'

const teams = { chess: ['White', 'Black'], xiangqi: ['Red', 'Black'], gomoku: ['Black', 'White'] }
const names: Record<string, string> = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' }

function Turn({ kind, side, mode }: { kind: keyof typeof teams; side: number; mode: number }) {
  return (
    <div className="status players strategy-status" aria-live="polite">
      {teams[kind].map((color, i) => (
        <span key={color} aria-current={i + 1 === side} data-player={i + 1}>
          <i data-color={color} />{mode ? (i ? 'CPU' : 'You') : `P${i + 1}`} · {color}
        </span>
      ))}
    </div>
  )
}

function outcome(ending: Ending, mode: number): Outcome {
  const { winner, reason } = ending
  return {
    cleared: !!winner && (!mode || winner === 1),
    title: !winner ? 'A draw!' : !mode ? `Player ${winner} wins!` : winner === 1 ? 'You win!' : 'Computer wins',
    message: reason,
  }
}

function address(i: number, width: number) {
  return String.fromCharCode(97 + i % width) + (width - Math.floor(i / width))
}

type Frame = { position: Position; last?: Move }

function Royals({ mode, paused, finish, east }: PlayProps & { east: boolean }) {
  const [history, setHistory] = useState<Frame[]>(() => [{ position: east ? chinese() : western() }])
  const [selected, select] = useState(-1)
  const [promotion, promote] = useState<Move[]>([])
  const [flipped, flip] = useState(false)
  const { position, last } = history[history.length - 1]
  const { cells, moves, side, check, ending } = position
  const width = east ? 9 : 8
  const ai = mode > 0 && side === 2
  const playable = moves.filter(m => m.from === selected)
  const checked = check ? cells.indexOf(side === 1 ? 'K' : 'k') : -1
  const label = (piece: string) => east ? characters[piece] : names[piece.toLowerCase()]

  function play(move: Move) {
    const next = advance(position, move)
    next.ending ??= repeated(history.map(frame => frame.position), next)
    setHistory([...history, { position: next, last: move }])
    select(-1)
    promote([])
    audio.play(next.check ? 'bell' : cells[move.to] || move.san?.includes('x') ? 'pop' : 'step')
  }
  function tap(i: number) {
    if (paused || ai || ending || promotion.length) return
    if (owner(cells[i]) === side) {
      select(selected === i ? -1 : i)
      audio.play('tap')
      return
    }
    const options = playable.filter(move => move.to === i)
    if (options.length > 1) promote(options)
    else if (options.length) play(options[0])
    else { select(-1); audio.play('bump') }
  }
  function undo() {
    select(-1)
    promote([])
    setHistory(history.slice(0, mode && !ai ? -2 : -1))
  }
  useDelay(!paused && !!ending, 570, () => { if (ending) finish(outcome(ending, mode)) })

  const message = ending ? ending.reason :
    selected >= 0 ? `${label(cells[selected])} · ${playable.length ? 'Tap a marked space' : 'No legal moves'}` :
      check ? 'Check! Protect your king.' : 'Tap a piece to see its moves.'

  return (
    <>
      <Turn kind={position.kind} side={side} mode={mode} />
      <div className={`board strategy-board ${east ? 'river-board' : 'chess-board'}`} data-game="">
        {east && <RiverBoard />}
        <div className="board-grid">
          {cells.map((_, index) => {
            const i = flipped ? cells.length - 1 - index : index
            const man = cells[i]
            const team = owner(man)
            const destination = playable.some(m => m.to === i)
            const square = address(i, width)
            const state = [
              east ? 'river-cell' : (i % 8 + Math.floor(i / 8)) % 2 ? 'chess-shade' : 'chess-light',
              last && (i === last.to || i === last.from) ? 'last-play' : '',
              destination ? (man ? 'capture' : 'destination') : '',
              i === checked ? 'checked' : '',
            ].join(' ')
            return (
              <button key={i} className={state} data-square={square} aria-pressed={i === selected}
                aria-label={`${square}${man ? `, ${teams[position.kind][team - 1]} ${label(man)}` : ''}${destination ? ', legal move' : ''}`}
                disabled={ai || !!ending || !!promotion.length} onClick={() => tap(i)}>
                {man && (east ? <span className="chinese-man" lang="zh" data-color={team === 1 ? 'Red' : 'Black'}>{characters[man]}</span> :
                  <ChessPiece piece={man} />)}
                {!east && index % 8 === 0 && <small className="rank">{square[1]}</small>}
                {!east && index >= 56 && <small className="file">{square[0]}</small>}
              </button>
            )
          })}
        </div>
        {!!promotion.length && (
          <div className="promotion" role="group" aria-label="Choose a promotion">
            <strong>Promote your pawn</strong>
            <div>
              {promotion.map(move => move.promotion && (
                <button key={move.promotion} onClick={() => play(move)} aria-label={`Promote to ${names[move.promotion]}`}>
                  <ChessPiece piece={side === 1 ? move.promotion.toUpperCase() : move.promotion} />
                </button>
              ))}
            </div>
            <button className="plain" onClick={() => promote([])}>Cancel</button>
          </div>
        )}
      </div>
      <div className="tools">
        {ai && !ending ? (
          <ComputerTurn paused={paused} play={index => play(moves[index])}
            request={{ game: 'royal', mode, position,
              past: history.map(({ position: { key, check, side } }) => ({ key, check, side })) }} />
        ) : <p role="status"><strong>{message}</strong></p>}
        <div className="tool-line">
          <button className="secondary mini" disabled={!!ending || history.length === 1} onClick={undo}><Undo2 />Undo</button>
          <button className="secondary mini" disabled={!!promotion.length} onClick={() => flip(!flipped)}><ArrowUpDown />Flip board</button>
        </div>
        <p className="move-note">{last ? `Move ${history.length - 1} · ${last.san ?? `${address(last.from, width)} → ${address(last.to, width)}`}` :
          east ? '中国象棋 · Red moves first' : 'White moves first'}</p>
      </div>
    </>
  )
}

export function ChessGame(props: PlayProps) {
  return <Royals {...props} east={false} />
}

export function Xiangqi(props: PlayProps) {
  return <Royals {...props} east />
}

export function Gomoku({ mode, paused, finish }: PlayProps) {
  const [history, setHistory] = useState<number[]>([])
  const [aim, preview] = useState(-1)
  const stones = Array<number>(size ** 2).fill(0)
  history.forEach((at, i) => { stones[at] = i % 2 + 1 })
  const side = history.length % 2 + 1
  const ai = mode > 0 && side === 2
  const win = fiveInARow(stones)
  const end = !!win || history.length === stones.length
  const last = history.at(-1)
  function place(i: number) {
    if (paused || end || i < 0 || stones[i]) return
    setHistory([...history, i])
    audio.play(side === 1 ? 'step' : 'flip')
  }
  useDelay(!paused && end, 630, () => finish(outcome({
    winner: win ? stones[win[0]] : 0, reason: win ? 'Five in a row!' : 'The board is full.',
  }, mode)))
  function locate(event: PointerEvent) {
    return cellAt(event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY, size)
  }
  return (
    <>
      <Turn kind="gomoku" side={side} mode={mode} />
      <div className="board strategy-board gomoku-board" data-game="">
        <StoneBoard />
        <div className="board-grid"
          onPointerDown={event => {
            if (!event.isPrimary || paused || ai || end) return
            event.currentTarget.setPointerCapture(event.pointerId)
            preview(locate(event))
          }}
          onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) preview(locate(event)) }}
          onPointerUp={event => {
            if (event.isPrimary && aim >= 0 && !ai) place(locate(event))
            preview(-1)
          }}
          onPointerCancel={() => preview(-1)}>
          {range(stones.length).map(i => (
            <button key={i} data-point={i} className={win?.includes(i) ? 'winning-stone' : ''}
              aria-label={`${address(i, size)}${stones[i] ? `, ${teams.gomoku[stones[i] - 1]}` : ''}`}
              disabled={ai || end} onClick={event => { if (!event.detail) place(i) }}>
              {(!!stones[i] || i === aim) &&
                <span className={`stone ${!stones[i] ? 'ghost' : ''}`} data-color={teams.gomoku[(stones[i] || side) - 1]}>
                  {i === last && <i />}
                </span>}
            </button>
          ))}
        </div>
      </div>
      <div className="tools">
        {ai && !end ? (
          <ComputerTurn paused={paused} play={place} request={{ game: 'gomoku', mode, stones, side }} />
        ) : <p role="status"><strong>{end ? 'Round over' : 'Line up five stones.'}</strong></p>}
        <div className="tool-line">
          <button className="secondary mini" disabled={!history.length || end}
            onClick={() => setHistory(history.slice(0, mode && !ai ? -2 : -1))}><Undo2 />Undo</button>
          <span className="stone-count"><Check size={17} />{history.length} moves</span>
        </div>
        <p className="move-note">五子棋 · Tap, or slide and release to place.</p>
      </div>
    </>
  )
}
