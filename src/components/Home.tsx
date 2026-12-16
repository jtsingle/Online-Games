import { CarFront, Gamepad2, Heart, Play, Sparkles, UsersRound } from 'lucide-react'
import { covers, orchard } from '../art'
import { carFeature, carGames, featured, gameShelf, teamFeature, twoPlayerGames } from '../library'
import type { Game } from '../model'
import { currentMode, progress, type Profile } from '../progress'

const groups = ['All games', 'Cars', 'Arcade', 'Puzzles', 'For two', 'Favorites'] as const
export type Group = typeof groups[number]

type Props = {
  profile: Profile
  group: Group
  select: (group: Group) => void
  choose: (game: Game) => void
  start: (game: Game, mode: number, level: number) => void
  favorite: (id: string) => void
}

export function Brand() {
  return (
    <h1 className="brand">
      <span><Gamepad2 aria-hidden size={32} strokeWidth={2.6} /></span>
      Online Games
    </h1>
  )
}

export function Home({ profile, group, select, choose, start, favorite }: Props) {
  const cars = group === 'Cars'
  const together = group === 'For two'
  const listed = cars ? carGames : together ? twoPlayerGames : gameShelf.filter(game => group === 'All games' || group === game.group ||
    (group === 'Favorites' && profile.favorites.includes(game.id)))
  const pick = cars ? carFeature : together ? teamFeature : featured
  const featuredMode = currentMode(profile, pick)
  const next = progress(profile, pick, featuredMode).next
  return (
    <main className="lobby">
      <section className={`spotlight ${cars ? 'car-feature' : together ? 'team-feature' : ''}`} aria-label="Featured game">
        <img src={cars || together ? covers[pick.id] : orchard} alt="" fetchPriority="high" />
        <div>
          <div className="eyebrow">
            {cars ? <><CarFront size={18} /> Car games</> : together ? <><UsersRound size={18} /> For two</> :
              <><Sparkles size={16} /> Featured game</>}
          </div>
          <h2>{pick.name}</h2>
          <p>{cars ? 'Collect the gold stars' : together ? 'Team up on one device' : `${featured.modes[0].levels} levels & endless play`}</p>
          <button className="primary" onClick={() => start(pick, featuredMode, next)}>
            <Play size={19} fill="currentColor" /> {next === 1 ? 'Play now' : `Play level ${next}`}
          </button>
        </div>
      </section>
      <nav aria-label="Filter games" className="filters">
        {groups.map(item => (
          <button key={item} aria-pressed={group === item} aria-label={item} onClick={() => select(item)}>
            {item === 'Favorites' && <Heart size={19} fill={item === group ? 'currentColor' : 'none'} />}
            {item === 'Cars' && <CarFront size={19} />}
            {item === 'For two' && <UsersRound className="phone-label" size={20} />}
            {item === 'All games' && <span className="phone-label">All</span>}
            <span className={['All games', 'For two', 'Favorites'].includes(item) ? 'wide-label' : ''}>{item}</span>
            {item === 'All games' && <span className="count">{gameShelf.length}</span>}
          </button>
        ))}
      </nav>
      <section aria-label="Games" className="shelf">
        {listed.map(game => {
          const saved = profile.favorites.includes(game.id)
          const mode = currentMode(profile, game)
          const cleared = progress(profile, game, mode).cleared.length
          const total = game.modes[mode].levels
          return (
            <article className="tile" key={game.id}>
              <button className="tile-open" aria-label={game.name} onClick={() => choose(game)}>
                <img src={covers[game.id]} alt="" draggable="false" />
                <span className="tile-foot">
                  <span>
                    <strong>{game.name}</strong>
                    <small>{cleared && total > 1 ? `${cleared} of ${total} complete` : game.tag}</small>
                  </span>
                  <span className="start-icon"><Play size={16} fill="currentColor" /></span>
                </span>
              </button>
              <button className="favorite" aria-pressed={saved} onClick={() => favorite(game.id)}
                aria-label={`Favorite ${game.name}`}>
                <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
              </button>
            </article>
          )
        })}
      </section>
      {!listed.length && (
        <div className="empty">
          <Heart size={36} />
          <h2>Save your favorites</h2>
          <p>Tap the heart on any game to keep it here.</p>
          <button className="secondary" onClick={() => select('All games')}>See all games</button>
        </div>
      )}
    </main>
  )
}
