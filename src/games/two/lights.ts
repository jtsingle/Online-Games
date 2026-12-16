export type Lights =
  | { phase: 'ready'; first: number }
  | { phase: 'wait' | 'go' }
  | { phase: 'photo'; early: boolean; first: number; time: number; tied: boolean }
  | { phase: 'between'; point: number; message: string }

export function tapLane(lights: Lights, player: number, time: number): Lights {
  switch (lights.phase) {
    case 'ready':
      if (!lights.first) return { phase: 'ready', first: player }
      return player !== lights.first ? { phase: 'wait' } : lights
    case 'go':
    case 'wait':
      return { phase: 'photo', early: lights.phase === 'wait', first: player, time, tied: false }
    case 'photo':
      // Fingers in the same touch frame can arrive as two ordered pointer events.
      if (player !== lights.first && Math.abs(time - lights.time) <= 50) return { ...lights, tied: true }
      return lights
    case 'between':
      return lights
  }
}

export function award(photo: Extract<Lights, { phase: 'photo' }>, cup: boolean) {
  if (photo.tied) return { point: 0, message: 'Side by side! Try again.' }
  if (!photo.early) return { point: photo.first, message: `Player ${photo.first} scores!` }
  if (!cup) return { point: 0, message: 'Too soon! Wait for green.' }
  const point = 3 - photo.first
  return { point, message: `Early start! Point to Player ${point}.` }
}
