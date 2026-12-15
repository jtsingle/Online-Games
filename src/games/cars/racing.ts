import { range } from '../grid.ts'

export function circuit(level: number, sprint: boolean) {
  const laps = 1 + Math.floor((level - 1) / 4)
  const gates = range(laps).flatMap(lap => [.22, .5, .78].map(offset => lap + offset))
  const speed = 1 / (9 - level * .22)
  return { laps, gates, speed, sprint, rivalSpeed: speed * (sprint ? 1.1 + .012 * level : 1.04) }
}

export const startingLine = { car: 0, rival: 0, boosts: 0, gate: 0, turbo: 0 }
type Race = typeof startingLine
type Circuit = ReturnType<typeof circuit>

export function canBoost(track: Circuit, race: Race) {
  const gate = track.gates[race.gate]
  if (gate === undefined) return false
  const gap = gate - race.car
  return gap <= .07 && gap >= -.055
}

export function boost(track: Circuit, race: Race): Race {
  if (!canBoost(track, race)) return race
  return { ...race, boosts: race.boosts + 1, gate: race.gate + 1, turbo: .82 }
}

export function raceStep(track: Circuit, race: Race, dt: number): Race {
  const gate = track.gates[race.gate]
  const speed = track.speed * (race.turbo > 0 ? 2.12 : 1)
  const limit = track.sprint || gate === undefined ? track.laps : gate
  // Both cars stop together in Rookie, including on a slow frame at a gate.
  const seconds = Math.min(dt, (limit - race.car) / speed, (track.laps - race.rival) / track.rivalSpeed)
  const car = Math.min(limit, race.car + seconds * speed)
  return {
    ...race, car, rival: Math.min(track.laps, race.rival + seconds * track.rivalSpeed),
    turbo: Math.max(0, race.turbo - seconds), gate: race.gate + Number(gate !== undefined && car > gate + .055),
  }
}
