import { useState } from 'react'
import { Check, ChevronDown, Home, Music2, MousePointerClick, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react'
import { covers } from '../art'
import type { Game, Outcome } from '../model'
import { currentMode, progress, type Profile, type Settings } from '../progress'
import { range } from '../games/grid'
import { useDelay } from '../games/hooks'
import { Panel } from './ui/dialog'
import { Switch } from './ui/switch'

export function Launch({ game, profile, close, start }: {
  game: Game; profile: Profile; close: () => void; start: (mode: number, level: number) => void
}) {
  const [mode, setMode] = useState(currentMode(profile, game))
  const [level, setLevel] = useState(() => progress(profile, game, mode).next)
  const [expanded, expand] = useState(false)
  const info = game.modes[mode]
  const entry = progress(profile, game, mode)
  const label = game.levelLabel?.(level, mode)
  const sections = info.newFrom ? [
    { name: 'New levels', from: info.newFrom, to: info.levels },
    { name: 'Original levels', from: 1, to: info.newFrom - 1 },
  ] : [{ name: '', from: 1, to: info.levels }]
  return (
    <Panel title={game.name} artwork={covers[game.id]} description={game.how} close={close}>
      {game.modes.length > 1 && (
        <div className="segments" role="group" aria-label="Play mode">
          {game.modes.map((item, i) => (
            <button key={item.name} aria-pressed={mode === i} onClick={() => {
              setMode(i)
              setLevel(progress(profile, game, i).next)
            }}>{item.name}</button>
          ))}
        </div>
      )}
      <p className="tip">{info.help}</p>
      {info.levels > 1 && (
        <div>
          <button className="level-choice" aria-expanded={expanded} onClick={() => expand(!expanded)}>
            <span>Level {level}{label && <small> · {label}</small>}</span>
            <span>{entry.cleared.length}/{info.levels} <Check size={16} /><ChevronDown size={18} /></span>
          </button>
          {expanded && (
            <div className="level-sections">
              {sections.map(({ name, from, to }) => (
                <div key={from}>
                  {name && <strong>{name}</strong>}
                  <div className="level-picker">
                    {range(to - from + 1).map(i => (
                      <button key={from + i} aria-pressed={level === from + i} aria-label={`Level ${from + i}`}
                        onClick={() => { setLevel(from + i); expand(false) }}>
                        {from + i}
                        {entry.cleared.includes(from + i) && <Check size={13} />}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {entry.best > 0 && <div className="best"><Trophy size={16} /> Best score: {entry.best}</div>}
      <button className="primary" onClick={() => start(mode, level)}><Play size={20} fill="currentColor" />Play</button>
    </Panel>
  )
}

export function SettingsPanel({ settings, change, close }: {
  settings: Settings; change: (values: Partial<Settings>) => void; close: () => void
}) {
  return (
    <Panel title="Settings" close={close}>
      <div className="setting-row">
        <strong>{settings.muted ? <VolumeX /> : <Volume2 />} Mute all</strong>
        <Switch label="Mute all" checked={settings.muted} onChange={muted => change({ muted })} />
      </div>
      {(['music', 'effects'] as const).map(channel => {
        const music = channel === 'music'
        const label = music ? 'Background music' : 'Sound effects'
        const volume = music ? 'musicVolume' : 'effectsVolume'
        return (
          <div className="setting" key={channel}>
            <div className="setting-row">
              <strong>{music ? <Music2 /> : <MousePointerClick />} {label}</strong>
              <Switch label={label} checked={settings[channel]} onChange={enabled => change({ [channel]: enabled })} />
            </div>
            <div className="setting-row">
              <input type="range" aria-label={`${label} volume`} min={0} max={100} value={settings[volume]}
                disabled={!settings[channel]} onChange={event => change({ [volume]: event.target.valueAsNumber })} />
              <output>{settings[volume]}%</output>
            </div>
          </div>
        )
      })}
      <div className="setting-row">
        <strong>Reduce motion</strong>
        <Switch label="Reduce motion" checked={settings.calm} onChange={calm => change({ calm })} />
      </div>
      <p className="tip">Music plays during games. Favorites and settings stay in this browser.</p>
      <button className="primary" onClick={close}>Done</button>
    </Panel>
  )
}

export function ResultPanel({ result, next, again, choose, home, complete }: {
  result: Outcome; next?: () => void; again: () => void; choose: () => void; home: () => void; complete: boolean
}) {
  // Keep the completed board visible while the winning touch finishes its click.
  const [visible, reveal] = useState(false)
  useDelay(!visible, 520, () => reveal(true))
  if (!visible) return <div className="result-guard" aria-hidden />
  return (
    <Panel title={result.title} description={result.message}>
      {result.cleared && (
        <div className="prize">
          <Trophy size={50} strokeWidth={1.8} />
          {complete && <strong>All levels complete!</strong>}
          {range(12).map(i => <i key={i} style={{ left: `${i * 8 + 6}%`, animationDelay: `${i % 4 * 90}ms` }} />)}
        </div>
      )}
      {next && <button className="primary" onClick={next}><Play size={20} />Next level</button>}
      <button className={next ? 'secondary' : 'primary'} onClick={again}><RotateCcw size={19} />Play again</button>
      <div className="button-row">
        <button className="plain" onClick={choose}>Game options</button>
        <button className="plain" onClick={home}><Home size={18} />All games</button>
      </div>
    </Panel>
  )
}
