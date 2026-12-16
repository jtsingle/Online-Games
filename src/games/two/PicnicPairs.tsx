import { useState } from 'react'
import { EyeOff, Utensils } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { shuffle } from '../grid'
import { useDelay } from '../hooks'
import { Player, Players } from '../Players'

const snacks = ['🍓', '🍌', '🍉', '🥨', '🍪', '🍒', '🍇', '🍎', '🥕', '🧁', '🥐', '🥝']

export function PicnicPairs({ mode, paused, finish }: PlayProps) {
  const count = [3, 6, 10][mode]
  const cols = mode === 0 ? 3 : 4
  const [deck] = useState(() => {
    const menu = shuffle(snacks).slice(0, count)
    return shuffle([...menu, ...menu])
  })
  const [preview, peek] = useState(mode === 0)
  const [turn, pass] = useState(1)
  const [owners, claim] = useState<Record<string, number>>({})
  const [up, flip] = useState<number[]>([])
  const [bonus, again] = useState(false)
  const scores = [1, 2].map(side => Object.values(owners).filter(owner => owner === side).length)
  const miss = up.length === 2

  useDelay(miss && !paused, 1050, () => {
    flip([])
    pass(3 - turn)
  })
  function choose(i: number) {
    const snack = deck[i]
    if (paused || preview || miss || up.includes(i) || owners[snack]) return
    if (!up.length) {
      flip([i])
      again(false)
      audio.play('flip')
    } else if (deck[up[0]] !== snack) {
      flip([up[0], i])
      audio.play('bump')
    } else {
      claim({ ...owners, [snack]: turn })
      flip([])
      again(true)
      const [a, b] = scores
      if (a + b + 1 === count) {
        const one = a + Number(turn === 1)
        const two = b + Number(turn === 2)
        finish({
          cleared: one !== two, title: one === two ? 'A draw!' : `Player ${one > two ? 1 : 2} wins!`,
          message: `${one} to ${two}. You found all ${count} pairs!`,
        })
      } else audio.play('match')
    }
  }

  return (
    <>
      <Players turn={turn} computer={false} scores={scores} />
      <div className="board pair-board picnic-board" data-game="">
        <div className="board-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {deck.map((snack, i) => {
            const owner = owners[snack]
            const visible = preview || up.includes(i) || !!owner
            return (
              <button key={i} className={`pair-card ${visible ? 'open' : ''}`} data-player={owner}
                aria-label={`Card ${i + 1}${visible ? `, ${snack}` : ''}${owner ? `, Player ${owner}` : ''}`}
                disabled={preview || !!owner || miss} onClick={() => choose(i)}>
                {visible ? <span className="bump">{snack}</span> : <Utensils size="40%" />}
                {owner && <span className="snack-owner"><Player player={owner} /></span>}
              </button>
            )
          })}
        </div>
      </div>
      <div className="tools">
        {preview ? <>
          <p>Look together. Remember the snacks!</p>
          <button className="primary" onClick={() => peek(false)}><EyeOff size={19} />Hide &amp; play</button>
        </> : <p aria-live="polite"><strong>{miss ? `Pass to Player ${3 - turn}.` : bonus ?
          `A pair! Player ${turn} goes again.` : `Player ${turn}, pick ${up.length ? 'one more' : 'two cards'}.`}</strong></p>}
      </div>
    </>
  )
}
