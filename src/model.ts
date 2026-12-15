import type { ComponentType } from 'react'
import type { GameId } from './art'

export type Outcome = {
  cleared: boolean
  title: string
  message: string
  score?: number
}

export type PlayProps = {
  level: number
  mode: number
  paused: boolean
  finish: (result: Outcome) => void
}

export type Game = {
  id: GameId
  name: string
  group: 'Puzzles' | 'Arcade' | 'For two' | 'Cars'
  tag: string
  how: string
  modes: { name: string; help: string; levels: number; newFrom?: number }[]
  levelLabel?: (level: number, mode: number) => string
  Play: ComponentType<PlayProps>
}
