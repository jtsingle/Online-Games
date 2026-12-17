import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, CloudCheck, CloudOff, CloudUpload, Home as House, Pause, Play, RotateCcw, Settings2, Settings as Gear, UserRound, Volume2, VolumeX } from 'lucide-react'
import { audio } from './audio'
import type { Account } from './cloud'
import { AccountPanel } from './components/Account'
import { Brand, Home, type Group } from './components/Home'
import { Launch, ResultPanel, SettingsPanel } from './components/Panels'
import { Panel } from './components/ui/dialog'
import { games } from './library'
import type { Game, Outcome } from './model'
import { progress, record, useProfile, type Settings } from './progress'
import './games/games.css'
import './games/puzzles.css'
import './games/boards.css'
import './games/arcade.css'
import './games/cars/cars.css'
import './games/two/two.css'
import './games/strategy/strategy.css'
import './games/tablet.css'

type Session = { game: Game; mode: number; level: number; attempt: number }
const linkedGame = () => games.find(g => `#${g.id}` === location.hash)
const shelfLinks: Partial<Record<Group, string>> = { Cars: '#cars', 'For two': '#two' }
const shelfUrl = (group: Group) => location.pathname + location.search + (shelfLinks[group] ?? '')

function linkedShelf(previous: Group = 'All games'): Group {
  const group = linkedGame()?.group
  if (location.hash === '#cars' || group === 'Cars') return 'Cars'
  if (location.hash === '#two' || group === 'For two') return 'For two'
  return shelfLinks[previous] ? 'All games' : previous
}

export default function App() {
  const [client, setClient] = useState<typeof import('./cloud')>()
  const [account, setAccount] = useState<Account>()
  const [checking, check] = useState(!!import.meta.env.VITE_FIREBASE_PROJECT_ID)
  useEffect(() => {
    if (!import.meta.env.VITE_FIREBASE_PROJECT_ID) return
    let stopped = false
    let unsubscribe: (() => void) | undefined
    import('./cloud').then(api => {
      if (stopped) return
      setClient(api)
      unsubscribe = api.watch(player => {
        setAccount(player)
        check(false)
      })
    }).catch(() => {
      if (!stopped) check(false)
    })
    return () => { stopped = true; unsubscribe?.() }
  }, [])
  if (checking) return <div className="frame"><Brand /><p role="status">Opening games…</p></div>
  return <Arcade key={account?.uid} account={account} client={client} />
}

function Arcade({ client, account }: { client?: typeof import('./cloud'); account?: Account }) {
  const { profile: local, update, warning } = useProfile()
  const profile = account?.status ? { ...local, ...account.status } : local
  const [accountOpen, showAccount] = useState(false)
  const [group, select] = useState<Group>(() => linkedShelf())
  const [picked, pick] = useState<Game | undefined>(linkedGame)
  const [session, setSession] = useState<Session>()
  const [settingsOpen, showSettings] = useState(false)
  const [paused, pause] = useState(false)
  const [result, setResult] = useState<Outcome>()
  const [audioWarning, noAudio] = useState(false)
  const scroll = useRef(0)
  const ended = useRef(false)
  const { settings } = profile
  const blocked = paused || accountOpen || settingsOpen || !!picked || !!result
  const theme = session && !blocked && session.game.id !== 'horns' ? games.indexOf(session.game) : null
  const entry = session && progress(profile, session.game, session.mode)
  const total = session?.game.modes[session.mode].levels ?? 0
  const complete = total > 1 && entry?.cleared.length === total

  useEffect(() => {
    document.documentElement.dataset.calm = String(settings.calm)
    audio.configure(settings, theme)
  }, [settings, theme])

  useEffect(() => {
    const fail = () => noAudio(true)
    function click(event: MouseEvent) {
      audio.unlock()
      if (event.target instanceof Element && event.target.closest('button') &&
        !event.target.closest('[data-game], [data-quiet]')) audio.play('tap')
    }
    function goBack() {
      setSession(undefined)
      select(linkedShelf)
      pick(linkedGame())
      pause(false)
      setResult(undefined)
      showSettings(false)
      showAccount(false)
      requestAnimationFrame(() => window.scrollTo(0, scroll.current))
    }
    window.addEventListener('audio-unavailable', fail)
    window.addEventListener('popstate', goBack)
    document.addEventListener('pointerdown', audio.unlock, true)
    document.addEventListener('keydown', audio.unlock, true)
    document.addEventListener('click', click, true)
    return () => {
      window.removeEventListener('audio-unavailable', fail)
      window.removeEventListener('popstate', goBack)
      document.removeEventListener('pointerdown', audio.unlock, true)
      document.removeEventListener('keydown', audio.unlock, true)
      document.removeEventListener('click', click, true)
    }
  }, [])

  useEffect(() => {
    document.title = session ? `${session.game.name} | Online Games` : 'Online Games'
    if (!session) return
    const hide = () => { if (document.hidden) pause(true) }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !blocked) pause(true)
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('keydown', key)
    }
  }, [session, blocked])

  function change(values: Partial<Settings>) {
    update(previous => ({ ...previous, settings: { ...previous.settings, ...values } }))
  }

  function favorite(id: string) {
    update(previous => ({
      ...previous,
      favorites: previous.favorites.includes(id)
        ? previous.favorites.filter(item => item !== id)
        : [...previous.favorites, id],
    }))
  }

  function selectShelf(value: Group) {
    select(value)
    history.replaceState(null, '', shelfUrl(value))
  }

  function save(game: Game, mode: number, level: number, outcome?: Outcome) {
    if (account) account.play(game, mode, level, outcome)
    else update(previous => record(previous, game, mode, level, outcome))
  }

  function start(game: Game, mode: number, level: number) {
    if (!session) {
      scroll.current = window.scrollY
      if (location.hash) history.replaceState(null, '', shelfUrl(group))
      history.pushState({ round: game.id }, '', `#${game.id}`)
    }
    ended.current = false
    pick(undefined)
    pause(false)
    setResult(undefined)
    setSession({ game, mode, level, attempt: (session?.attempt ?? 0) + 1 })
    save(game, mode, level)
    requestAnimationFrame(() => window.scrollTo(0, 0))
  }

  function finish(outcome: Outcome) {
    if (!session || ended.current) return
    ended.current = true
    setResult(outcome)
    audio.play(outcome.cleared ? 'win' : 'end')
    save(session.game, session.mode, session.level, outcome)
  }

  function closeOptions() {
    pick(undefined)
    if (!session && location.hash) history.replaceState(null, '', shelfUrl(group))
  }

  const home = () => history.back()
  const again = () => { if (session) start(session.game, session.mode, session.level) }
  const muteLabel = settings.muted ? 'Unmute' : 'Mute all'
  const accountLabel = !account ? 'Sign in' : account.error ? 'Sync failed' : account.saving ? 'Saving' : 'Account'
  const AccountIcon = !account ? UserRound : account.error ? CloudOff : account.saving ? CloudUpload : CloudCheck
  return (
    <div className={session ? 'frame playing' : 'frame'}>
      <header className="top">
        {session ? (
          <div className="game-heading">
            <button className="icon" aria-label="Game menu" onClick={() => pause(true)}><ChevronLeft /></button>
            <div>
              <h1>{session.game.name}</h1>
              <small>{session.game.modes[session.mode].name}{total > 1 && ` · Level ${session.level}`}</small>
            </div>
          </div>
        ) : <Brand />}
        <div className="top-actions">
          {!session && import.meta.env.VITE_FIREBASE_PROJECT_ID && (
            <button className="icon account-button" aria-label={accountLabel} title={accountLabel}
              onClick={() => showAccount(true)}>
              <AccountIcon /><span>{accountLabel}</span>
            </button>
          )}
          <button className="icon" data-quiet="" title={muteLabel} aria-label={muteLabel}
            onClick={() => change({ muted: !settings.muted })}>
            {settings.muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button className="icon" aria-label="Settings" onClick={() => showSettings(true)}><Gear /></button>
          {session && <button className="icon pause" aria-label="Pause" onClick={() => pause(true)}><Pause /></button>}
        </div>
      </header>
      {warning && <p className="warning" role="alert">{warning}</p>}
      {audioWarning && <p className="warning" role="status">This browser could not start audio. Play can continue silently.</p>}
      {session ? (
        <main className={`play-stage ${session.game.id}`} key={session.attempt} aria-label={session.game.name}>
          <session.game.Play mode={session.mode} level={session.level} paused={blocked} finish={finish} />
        </main>
      ) : (
        <Home profile={profile} group={group} select={selectShelf} choose={pick} start={start} favorite={favorite} />
      )}
      {accountOpen || (account && !account.status) ? (
        <AccountPanel client={client} account={account} close={() => showAccount(false)} />
      ) : settingsOpen ? (
        <SettingsPanel settings={settings} change={change} close={() => showSettings(false)} />
      ) : picked ? (
        <Launch game={picked} profile={profile} close={closeOptions} start={(mode, level) => start(picked, mode, level)} />
      ) : session && result ? (
        <ResultPanel result={result} again={again} complete={complete} choose={() => pick(session.game)} home={home}
          next={result.cleared && total > 1 && !complete && entry
            ? () => start(session.game, session.mode, entry.next) : undefined} />
      ) : session && paused ? (
        <Panel title="Game paused" description={session.game.how} close={() => pause(false)}>
          <button className="primary" onClick={() => pause(false)}><Play size={19} fill="currentColor" />Resume</button>
          <button className="secondary" onClick={again}><RotateCcw size={19} />Restart</button>
          <button className="secondary" onClick={() => pick(session.game)}><Settings2 size={19} />Game options</button>
          <button className="plain" onClick={home}><House size={19} />All games</button>
        </Panel>
      ) : null}
    </div>
  )
}
