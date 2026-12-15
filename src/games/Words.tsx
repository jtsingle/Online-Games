import { useRef, useState, type PointerEvent } from 'react'
import { Check, Lightbulb, Search } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { cellAt } from './grid'
import { line, wordBoard } from './wordSearch'

export function Words({ mode, level, paused, finish }: PlayProps) {
  const [{ words, letters, size, paths, theme }] = useState(() => wordBoard(mode, level))
  const [found, setFound] = useState<Record<string, number[]>>({})
  const [start, setStart] = useState(-1)
  const [drag, trace] = useState<number[]>([])
  const [hint, mark] = useState(-1)
  const [text, say] = useState('Trace a word or tap its ends.')
  const origin = useRef(-1)
  const count = Object.keys(found).length
  function check(from: number, to: number) {
    setStart(-1)
    mark(-1)
    const path = line(from, to, size)
    const name = path.map(i => letters[i]).join('')
    const word = words.find(w => w === name || w === [...name].reverse().join(''))
    if (!word || found[word]) {
      audio.play('bump')
      say(word ? 'You already found this one.' : 'Look for a straight line of letters.')
      return
    }
    setFound({ ...found, [word]: path })
    say(`${word} found!`)
    if (count + 1 === words.length) {
      finish({ cleared: true, title: 'Word wizard!', message: `You found all ${words.length} words in ${theme}.` })
    } else audio.play('match')
  }
  function tap(i: number) {
    if (start < 0 || start === i) {
      const cancel = start === i
      setStart(cancel ? -1 : i)
      say(cancel ? 'Trace a word or tap its ends.' : 'Now tap the other end.')
      audio.play('step')
    } else check(start, i)
  }
  const locate = (event: PointerEvent) =>
    cellAt(event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY, size)
  function begin(event: PointerEvent) {
    if (paused || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    origin.current = locate(event)
    trace([origin.current])
  }
  function release(event: PointerEvent) {
    const to = locate(event)
    const from = origin.current
    origin.current = -1
    trace([])
    if (paused || from < 0 || to < 0) return
    if (from === to) tap(to)
    else check(from, to)
  }
  const x = (i: number) => i % size + .5
  const y = (i: number) => Math.floor(i / size) + .5
  const strokes = [...Object.values(found), drag]
  return (
    <>
      <div className="status"><span><Search />{theme}</span><span>{count} / {words.length} words</span></div>
      <div className="board word-board" data-game="" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
        onPointerDown={begin} onPointerMove={event => {
          if (origin.current >= 0) trace(line(origin.current, locate(event), size))
        }} onPointerUp={release} onPointerCancel={() => { origin.current = -1; trace([]) }}>
        <svg viewBox={`0 0 ${size} ${size}`} aria-hidden>
          {strokes.map((path, i) => path.length > 0 && (
            <line key={i} x1={x(path[0])} y1={y(path[0])}
              x2={x(path[path.length - 1])} y2={y(path[path.length - 1])}
              stroke={i === count ? 'var(--cp-accent)' : 'var(--cp-success)'} strokeOpacity=".25" strokeLinecap="round" strokeWidth=".82" />
          ))}
        </svg>
        {letters.map((letter, i) => (
          <button key={i} aria-pressed={i === start} className={i === hint ? 'help-glow' : ''}
            style={{ fontSize: `${52 / size}cqw` }} onClick={event => { if (!event.detail) tap(i) }}>
            {letter}
          </button>
        ))}
      </div>
      <div className="tools">
        <div className="word-list">
          {words.map(word => <span key={word} className={found[word] && 'done'}>{found[word] && <Check size={14} />}{word}</span>)}
        </div>
        <div className="tool-line">
          <p aria-live="polite">{text}</p>
          <button className="plain mini" onClick={() => {
            const word = words.find(w => !found[w])
            if (word) { mark(paths[word][0]); setStart(-1); say(`Start ${word} here.`) }
          }}><Lightbulb />Hint</button>
        </div>
      </div>
    </>
  )
}
