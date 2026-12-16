import { useState } from 'react'
import { ArrowUp, KeyRound, Lightbulb, LockKeyhole, Star, TreePine } from 'lucide-react'
import { audio } from '../../audio'
import type { PlayProps } from '../../model'
import { Player } from '../Players'
import { explore, guide, islands, landing, nearby } from './islands'

const friends = ['Fox', 'Bear']

export function TreasureTeam({ level, mode, paused, finish }: PlayProps) {
  const shores = islands[level - 1]
  const [team, setTeam] = useState(() => landing(shores))
  const [showHint, hint] = useState(false)
  const { positions, keys, turn } = team
  const open = keys.every(Boolean)
  const found = positions.map((at, i) => shores[i][at] === 'T')
  const done = found.every(Boolean)
  const choices = nearby(shores[turn], positions[turn], open)
  const next = !done && (mode === 0 || showHint) ? guide(shores, team) : -1
  function move(target: number) {
    if (paused || done) return
    const step = explore(shores, team, target)
    setTeam(step.team)
    hint(false)
    if (step.done) {
      finish({ cleared: true, title: 'Team victory!', message: `Both stars in ${step.team.moves} moves. Fox and Bear did it together!` })
    } else if (shores[turn][target] === 'T') audio.play('star')
    else if (step.team.keys[turn] !== keys[turn]) audio.play('chime')
    else audio.play('step')
  }
  return (
    <>
      <div className="status players" aria-live="polite">
        {friends.map((name, i) => (
          <span key={name} data-player={i + 1} aria-current={turn === i}>
            <Player player={i + 1} />P{i + 1} · {name}
            {found[i] ? <Star fill="currentColor" aria-label="Star collected" /> :
              keys[i] && <KeyRound aria-label="Key collected" />}
          </span>
        ))}
      </div>
      <div className="board island-board" data-game="">
        {shores.map((shore, i) => (
          <div key={i} className="shore" data-player={i + 1} aria-label={`${friends[i]} island`}>
            {[...shore].map((tile, at) => {
              const here = at === positions[i]
              const allowed = turn === i && choices.includes(at)
              const marked = allowed && at === next
              const gate = !open && tile === 'D'
              const key = !keys[i] && tile === 'K'
              const star = tile === 'T'
              const icon = here ? friends[i] : gate ? 'locked' : key ? 'key' : star ? 'star' : ''
              const rotation = [-6, 1, 6, -1].indexOf(at - positions[i]) * 90
              return (
                <button key={at} disabled={!allowed || done}
                  aria-label={`${friends[i]} square ${at + 1}${icon ? `, ${icon}` : ''}`}
                  className={`${tile === '#' ? 'woods' : ''} ${here ? 'explorer' : ''} ${marked ? 'trail-tip' : ''}`}
                  onClick={() => move(at)}>
                  {here ? <span className="bump">{i ? '🐻' : '🦊'}</span> :
                    tile === '#' ? <TreePine className="pine" /> :
                    gate ? <LockKeyhole /> : key ? <KeyRound className="gold-key" /> :
                      star ? <Star className="island-star" /> :
                        marked ? <ArrowUp strokeWidth={3} style={{ transform: `rotate(${rotation}deg)` }} /> :
                          allowed && <i />}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <div className="tools">
        <p aria-live="polite"><strong>{friends[turn]}, {open ? 'collect your star!' : 'find your key!'}</strong></p>
        <div className="tool-line">
          <p>{open ? 'The gates are open.' : 'Two keys open both gates.'}</p>
          {mode === 1 && <button className="plain mini" onClick={() => hint(true)}><Lightbulb />Hint</button>}
        </div>
      </div>
    </>
  )
}
