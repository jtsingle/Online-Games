import { useState } from 'react'
import { Check, Eye, EyeOff, PawPrint } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { shuffle } from './grid'
import { pairCounts } from './puzzles'
import { useDelay } from './hooks'

const animals = ['🐼', '🦊', '🐵', '🐸', '🐯', '🐰', '🐳', '🐘', '🦋', '🐥', '🦁', '🐞', '🐶', '🐨', '🐙', '🦉']

export function Pairs({ level, mode, paused, finish }: PlayProps) {
  const count = pairCounts[level - 1]
  const cols = [3, 4, 3, 4, 4, 4][level - 1]
  const [deck] = useState(() => {
    const faces = shuffle(animals).slice(0, count)
    return shuffle([...faces, ...faces])
  })
  const [up, flip] = useState<number[]>([])
  const [found, match] = useState<string[]>([])
  const [peeking, peek] = useState(mode === 0)
  const [turns, turn] = useState(0)
  useDelay(!paused && peeking, 3000, () => peek(false))
  useDelay(!paused && up.length === 2, 780, () => flip([]))

  function choose(i: number) {
    if (paused || up.length === 2 || up.includes(i) || found.includes(deck[i])) return
    if (peeking) peek(false)
    if (!up.length) {
      audio.play('flip')
      flip([i])
      return
    }
    turn(turns + 1)
    if (deck[up[0]] !== deck[i]) {
      audio.play('bump')
      flip([...up, i])
      return
    }
    match([...found, deck[i]])
    flip([])
    if (found.length + 1 === count) {
      finish({ cleared: true, title: 'Perfect pairs!', message: `You found all ${count} pairs in ${turns + 1} turns.` })
    } else audio.play('match')
  }

  return (
    <>
      <div className="status"><span><PawPrint />{found.length} / {count} pairs</span><span>Turns: {turns}</span></div>
      <div className="board pair-board" data-game="">
        <div className="board-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${deck.length / cols}, 1fr)` }}>
          {deck.map((face, i) => {
            const matched = found.includes(face)
            const visible = peeking || up.includes(i) || matched
            return (
              <button key={i} className={`pair-card ${visible ? 'open' : ''} ${matched ? 'matched' : ''}`}
                aria-label={visible ? `${face}${matched ? ' matched' : ''}` : `Card ${i + 1}`}
                disabled={matched || up.length === 2} onClick={() => choose(i)}>
                {visible ? <span className="bump">{face}</span> : <PawPrint size="42%" />}
                {matched && <Check className="tick" size={16} strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      </div>
      <div className="tools">
        <p>{peeking ? 'Remember the animals!' : 'Tap two cards to find a pair.'}</p>
        {mode === 0 && <button className="secondary mini" disabled={up.length > 0} onClick={() => peek(!peeking)}>
          {peeking ? <><EyeOff />Hide</> : <><Eye />Peek</>}
        </button>}
      </div>
    </>
  )
}
