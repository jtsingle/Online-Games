import { useEffect, useEffectEvent, useRef, type PointerEvent } from 'react'
import type { Direction } from './grid'

export function useKey(enabled: boolean, handle: (event: KeyboardEvent) => void) {
  const press = useEffectEvent(handle)
  useEffect(() => {
    if (!enabled) return
    function down(event: KeyboardEvent) {
      if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.defaultPrevented) press(event)
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [enabled])
}

export function useSteer(paused: boolean, move: (dir: Direction) => void) {
  const origin = useRef<{ x: number; y: number; id: number } | null>(null)
  useKey(!paused, event => {
    const arrow: Record<string, Direction> = {
      ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left',
    }
    if (arrow[event.key]) {
      event.preventDefault()
      move(arrow[event.key])
    }
  })
  function drag(event: PointerEvent) {
    const point = origin.current
    if (!point || paused || event.pointerId !== point.id) return
    const dx = event.clientX - point.x
    const dy = event.clientY - point.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return
    origin.current = null
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
  }
  return {
    onPointerDown(event: PointerEvent) {
      if (!event.isPrimary || paused) return
      event.currentTarget.setPointerCapture(event.pointerId)
      origin.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
    },
    onPointerMove: drag,
    onPointerUp(event: PointerEvent) { drag(event); origin.current = null },
    onPointerCancel() { origin.current = null },
  }
}

export function useDelay(enabled: boolean, delay: number, tick: () => void, turn = 0) {
  const act = useEffectEvent(tick)
  useEffect(() => {
    if (!enabled) return
    const timer = window.setTimeout(() => act(), delay)
    return () => window.clearTimeout(timer)
  }, [enabled, delay, turn])
}

export function useFrames(enabled: boolean, step: (seconds: number) => void) {
  const advance = useEffectEvent(step)
  useEffect(() => {
    if (!enabled) return
    let previous = performance.now()
    let request: number
    function frame(now: number) {
      const dt = Math.min(0.05, (now - previous) / 1000)
      previous = now
      if (dt > 0) advance(dt)
      request = requestAnimationFrame(frame)
    }
    request = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(request)
  }, [enabled])
}
