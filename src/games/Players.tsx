import { Moon, Sun } from 'lucide-react'

export function Player({ player }: { player: number }) {
  return player === 1 ? <Sun strokeWidth={2.8} /> : <Moon strokeWidth={2.8} />
}

export function Players({ turn, computer, scores }: { turn: number; computer: boolean; scores?: number[] }) {
  return (
    <div className="status players" aria-label="Players" aria-live="polite">
      {[1, 2].map(player => (
        <span key={player} data-player={player} aria-current={turn === player}>
          <Player player={player} />
          {player === 2 && computer ? 'Computer' : `Player ${player}`}
          {scores && <b>{scores[player - 1]}</b>}
        </span>
      ))}
    </div>
  )
}
