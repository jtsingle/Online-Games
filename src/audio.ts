import type { Settings } from './progress'
import { effect, fallbackTracks, melody, type cues } from './score'

const offlineClips: Record<string, string> | undefined = import.meta.env.OFFLINE_CLIPS
const soundUrl = (name: string) => offlineClips?.[name] ?? `./sounds/${name}.wav`

class ArcadeAudio {
  private ctx?: AudioContext
  private effects?: GainNode
  private music?: GainNode
  private options?: Settings
  private timer?: number
  private theme: number | null = null
  private failed = false
  private clips = new Map<string, HTMLAudioElement>()
  private track?: HTMLAudioElement
  private trackId?: number

  private report(error: unknown) {
    if (this.failed) return
    this.failed = true
    console.error('Audio unavailable:', error)
    window.dispatchEvent(new Event('audio-unavailable'))
  }

  unlock = () => {
    if (this.failed || typeof AudioContext === 'undefined') return
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext()
        this.effects = this.ctx.createGain()
        this.music = this.ctx.createGain()
        this.effects.connect(this.ctx.destination)
        this.music.connect(this.ctx.destination)
        this.mix()
        this.sequence()
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(error => this.report(error))
    } catch (error) {
      this.report(error)
    }
  }

  play(cue: keyof typeof cues) {
    if (this.failed || this.options?.muted || !this.options?.effects || !this.options.effectsVolume) return
    if (typeof AudioContext === 'undefined') {
      const clip = this.clips.get(cue) ?? new Audio(soundUrl(cue))
      this.clips.set(cue, clip)
      clip.volume = this.options.effectsVolume / 100
      clip.currentTime = 0
      this.playClip(clip)
      return
    }
    if (!this.effects || !this.ctx) return
    for (const { frequency, start, length, volume } of effect(cue).notes) {
      this.note(this.effects, frequency, this.ctx.currentTime + start, length, volume, cue === 'bounce' || cue === 'pop')
    }
  }

  private playClip(clip: HTMLAudioElement) {
    clip.play().catch(error => {
      if (error.name !== 'AbortError' || !clip.paused) this.report(error)
    })
  }

  configure(settings: Settings, theme: number | null) {
    this.options = settings
    this.theme = theme
    if (typeof AudioContext === 'undefined') {
      if (settings.muted || !settings.effects) this.clips.forEach(clip => clip.pause())
      if (this.failed || theme === null || !settings.music || !settings.musicVolume || settings.muted) {
        this.track?.pause()
        return
      }
      if (!this.track || this.trackId !== theme) {
        this.track?.pause()
        this.track = new Audio(soundUrl(`music-${theme % fallbackTracks}`))
        this.track.loop = true
        this.trackId = theme
      }
      this.track.volume = settings.musicVolume / 100
      this.playClip(this.track)
      return
    }
    this.mix()
    this.sequence()
  }

  private mix() {
    const s = this.options
    if (!s || !this.ctx) return
    const now = this.ctx.currentTime
    this.music?.gain.setTargetAtTime(!s.muted && s.music && this.theme !== null ? s.musicVolume / 100 : 0, now, 0.014)
    this.effects?.gain.setTargetAtTime(!s.muted && s.effects ? s.effectsVolume / 100 : 0, now, 0.008)
  }

  private note(bus: GainNode, hz: number, start: number, duration: number, volume: number, soft: boolean) {
    if (!this.ctx) return
    const osc = this.ctx.createOscillator()
    const envelope = this.ctx.createGain()
    osc.type = soft ? 'triangle' : 'sine'
    osc.frequency.value = hz
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(volume, start + 0.012)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(envelope).connect(bus)
    osc.start(start)
    osc.stop(start + duration + 0.02)
  }

  private sequence() {
    window.clearInterval(this.timer)
    const { ctx, music, theme, options } = this
    if (!music || !ctx || theme === null || !options?.music || options.muted || !options.musicVolume) return
    const { notes, duration } = melody(theme)
    let i = 0
    let start = ctx.currentTime + 0.04
    // Schedule against the audio clock so a slow animation frame cannot change the tune.
    this.timer = window.setInterval(() => {
      if (document.hidden || ctx.state !== 'running') return
      if (start + notes[i].start < ctx.currentTime) start = ctx.currentTime - notes[i].start
      while (start + notes[i].start < ctx.currentTime + 0.12) {
        const note = notes[i]
        this.note(music, note.frequency, start + note.start, note.length, note.volume, note.frequency < 200)
        i++
        if (i === notes.length) { i = 0; start += duration }
      }
    }, 65)
  }
}

export const audio = new ArcadeAudio()
