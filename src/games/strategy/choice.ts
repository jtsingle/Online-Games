export type Candidate<T> = { move: T; score: number }

// Vary the plan, not the rules. Only sample moves close to the best score,
// with the strongest move more likely than the last one in the shortlist.
export function chooseClose<T>(choices: Candidate<T>[], margin: number, limit: number, random: () => number) {
  if (!choices.length) throw new Error('No playable candidate')
  choices.sort((a, b) => b.score - a.score)
  const minimum = choices[0].score - margin
  const near = choices.slice(0, limit).filter(choice => choice.score >= minimum)
  return near[Math.floor(random() ** 1.6 * near.length)].move
}
