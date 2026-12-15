import { useState } from 'react'
import { ArrowUp, Heart, Infinity as Unlimited, Star } from 'lucide-react'
import { audio } from '../audio'
import type { PlayProps } from '../model'
import { bunnyX, goal, jump, newRun, starX, tickRun } from './clouds'
import { useFrames, useKey } from './hooks'

function Bunny({ hopping }: { hopping: boolean }) {
  return (
    <g fill="var(--cp-fur)" stroke="var(--cp-ink)" strokeWidth="1.2" strokeLinejoin="round">
      <circle cx="-17" cy="-13" r="6" />
      <ellipse cx="-4" cy="-13" rx="13" ry="11" />
      <ellipse cx={hopping ? -14 : -10} cy="-4" rx="8" ry="4" />
      <ellipse cx="9" cy={hopping ? -9 : -4} rx="7" ry="4" />
      <g fill="var(--cp-accent)" stroke="none">
        <path d="M-5 -23 Q-21 -24 -31 -29 L-29 -24 L-34 -21 Q-24 -15 -5 -17 Z" />
        <rect x="-13" y="-26" width="23" height="8" rx="4" />
      </g>
      <g transform={hopping ? 'rotate(-24 -4 -30)' : undefined}>
        <ellipse cx="-5" cy="-43" rx="5" ry="14" transform="rotate(-18 -5 -43)" />
        <ellipse cx="5" cy="-42" rx="5" ry="15" transform="rotate(4 5 -42)" />
        <ellipse cx="5" cy="-46" rx="2" ry="8" stroke="none" fill="var(--cp-accent)" opacity=".38" />
      </g>
      <ellipse cx="3" cy="-31" rx="15" ry="12" />
      <circle cx="9" cy="-34" r="2.4" fill="var(--cp-ink)" />
      <circle cx="10" cy="-35" r=".9" stroke="none" />
      <circle cx="5" cy="-28" r="3" fill="var(--cp-accent)" opacity=".38" stroke="none" />
      <path d="M11 -28 Q14 -25 16 -30" fill="none" />
    </g>
  )
}

export function Runner({ mode, level, paused, finish }: PlayProps) {
  const [run, setRun] = useState(() => newRun(level, mode))
  const moving = run.status === 'moving'
  function hop() {
    if (paused || run.jumps >= 2) return
    setRun(jump(run))
    audio.play('jump')
  }
  useKey(!paused, event => {
    if ((event.code === 'Space' || event.key === 'ArrowUp') && !event.repeat) {
      event.preventDefault()
      hop()
    }
  })
  useFrames(!paused && moving, dt => {
    const next = tickRun(run, dt)
    setRun(next)
    const score = next.stars * 10
    if (next.status === 'won') {
      finish({ cleared: true, title: 'Cloud champion!', message: `You collected ${next.stars} stars!`, score })
    } else if (next.status === 'lost') {
      finish({ cleared: false, title: 'Good jumping!', message: `${next.stars} stars. Tap again in the air for a double jump.`, score })
    } else if (next.status === 'rescue') audio.play('bump')
    else if (next.stars > run.stars) audio.play('star')
    else if (run.jumps && !next.jumps) audio.play('step')
  })
  return (
    <>
      <div className="status">
        <span><Star fill="currentColor" />{run.stars} / {goal(level)} stars</span>
        <span><Heart fill="currentColor" />{mode ? run.lives : <Unlimited aria-label="Unlimited lives" />}</span>
      </div>
      <button className="board sky" data-game="" aria-label="Jump on the clouds" onClick={hop}>
        <svg viewBox="0 0 360 310" aria-hidden>
          <defs>
            <path id="puff" d="M0 3 Q-5 7 0 14 Q2 25 19 24 Q34 36 52 27 Q76 34 83 25 Q101 25 100 6 Q100 0 94 0 H6 Q1 0 0 3Z" />
          </defs>
          <circle cx="284" cy="66" r="49" fill="var(--cp-warning)" opacity=".21" />
          <circle cx="284" cy="66" r="37" fill="var(--cp-warning)" opacity=".69" />
          <g fill="var(--cp-fur)" opacity=".67">
            {[0, 1, 2].map(i => (
              <g key={i} transform={`translate(${((i * 180 + 540 - run.distance * .16 % 540) % 540) - 85} ${68 + i % 2 * 43})`}>
                <ellipse rx="34" ry="11" /><ellipse cy="-7" rx="17" ry="15" /><circle cx="17" cy="-3" r="11" />
              </g>
            ))}
          </g>
          <path d="M0 310V264L51 213L90 259L158 194L236 253L282 206L360 266V310Z" fill="var(--cp-success)" opacity=".22" />
          <path d="M0 310V278Q73 219 147 291Q246 208 360 278V310Z" fill="var(--cp-success)" opacity=".34" />
          {run.clouds.map(c => (
            <g key={c.id} transform={`translate(${c.x} ${c.y})`}>
              <use href="#puff" transform={`scale(${c.width / 100} 1)`} fill="var(--cp-fur)" stroke="var(--cp-ink)" strokeOpacity=".22" />
              {c.star && <Star x={starX(c) - c.x - 13} y="-93" width="26" height="26"
                fill="var(--cp-warning)" color="var(--cp-fur)" strokeWidth="1.6" />}
            </g>
          ))}
          <g transform={`translate(${bunnyX} ${run.y})`}><Bunny hopping={run.jumps > 0} /></g>
        </svg>
      </button>
      <div className="tools" data-game="">
        <button className="primary hop" onClick={hop}><ArrowUp />{moving ? run.jumps ? 'Double jump' : 'Jump' : 'Tap to start'}</button>
        <p>{run.status === 'rescue' ? 'Back on a cloud. Keep your stars and try again!' : 'Tap twice to jump higher. Collect the stars!'}</p>
      </div>
    </>
  )
}
