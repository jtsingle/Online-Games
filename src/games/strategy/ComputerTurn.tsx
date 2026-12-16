import { useEffect, useEffectEvent, useState } from 'react'
import Opponent from './opponent.worker.ts?worker&inline'
import type { TurnRequest } from './opponent.worker'

type Props = { paused: boolean; request: TurnRequest; play: (index: number) => void }

export function ComputerTurn({ paused, request, play }: Props) {
  const [failed, report] = useState(false)
  const getTurn = useEffectEvent(() => request)
  const deliver = useEffectEvent((index: number) => { if (!paused) play(index) })

  useEffect(() => {
    if (paused || failed || typeof Worker === 'undefined') return
    const turn = getTurn()
    const started = performance.now()
    const think = 390 + turn.mode * 65 + Math.random() * 320
    let active = true
    let timer: number
    let worker: Worker
    function fail(error: unknown) {
      if (!active) return
      active = false
      console.error('Computer move failed:', error)
      report(true)
    }
    try {
      worker = new Opponent()
    } catch (error) {
      if (!(error instanceof DOMException)) throw error
      fail(error)
      return
    }
    worker.onerror = event => fail(event.message)
    worker.onmessageerror = () => fail('Could not receive the computer move')
    worker.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (!active) return
      clearTimeout(timer)
      worker.terminate()
      if (typeof data !== 'number' || !Number.isInteger(data) ||
        (turn.game === 'royal' ? !turn.position.moves[data] : turn.stones[data] !== 0)) {
        fail('Invalid move index')
        return
      }
      timer = window.setTimeout(() => { if (active) deliver(data) }, Math.max(0, think - (performance.now() - started)))
    }
    timer = window.setTimeout(() => fail('Search timed out'), 15000)
    worker.postMessage(turn)
    // Undo, pause and restart must cancel both a running search and a pending animation.
    return () => {
      active = false
      clearTimeout(timer)
      worker.terminate()
    }
  }, [paused, failed])

  if (typeof Worker === 'undefined') return <p role="alert">Computer play requires a browser with worker support.</p>
  if (failed) return (
    <div role="alert">
      <p>Could not finish the computer move.</p>
      <button className="plain mini" onClick={() => report(false)}>Retry</button>
    </div>
  )
  return <p role="status"><strong>Computer is thinking…</strong></p>
}
