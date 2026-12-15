import { Bolt, Heart, Leaf, Star } from 'lucide-react'
import { range } from '../grid'

export function Emblem({ shape, x, y, size = 24 }: { shape: number; x: number; y: number; size?: number }) {
  const Symbol = [Star, Heart, Leaf, Bolt][shape % 4]
  return <Symbol x={x - size / 2} y={y - size / 2} width={size} height={size} color="var(--cp-ink)" fill="var(--cp-paper)" strokeWidth={1.4} />
}

export function Wheel({ x, y, radius, turn = 0 }: { x: number; y: number; radius: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${radius / 32})`}>
      <circle r="30" stroke="var(--cp-ink)" strokeWidth="6" strokeDasharray="6 2" fill="var(--cp-ink)" />
      <circle r="22" fill="var(--cp-border-strong)" />
      <circle r="17" stroke="var(--cp-paper)" strokeWidth="3" fill="var(--cp-ink)" />
      {range(5).map(i => <rect key={i} x="-3" y="-17" width="6" height="16" rx="3" fill="var(--cp-paper)" transform={`rotate(${i * 72})`} />)}
      <circle r="7" fill="var(--cp-warning)" stroke="var(--cp-ink)" strokeWidth="2" />
    </g>
  )
}

export function TopCar({ paint, shape = 0 }: { paint: string; shape?: number }) {
  return (
    <g>
      <rect x="-23" y="-28" width="48" height="66" rx="14" fill="var(--cp-ink)" opacity=".27" />
      <rect x="-25" y="-22" width="50" height="13" rx="4" fill="var(--cp-ink)" />
      <rect x="-25" y="12" width="50" height="13" rx="4" fill="var(--cp-ink)" />
      <rect x="-21" y="-34" width="42" height="68" rx="13" fill={paint} stroke="var(--cp-ink)" strokeWidth="1.8" />
      <path d="M-17 -17 Q0 -25 17 -17 L13 -4 H-13Z M-13 13 H13 L16 21 Q0 26 -16 21Z" fill="var(--cp-ink)" />
      <path d="M-14 -16 Q-8 -19 1 -18 L-5 -10 H-13 Z" fill="var(--cp-glass)" />
      <path d="M-15 -26 L-10 -28 M15 -26 L10 -28 M-13 28 H-7 M13 28 H7" stroke="var(--cp-paper)" strokeWidth="4" strokeLinecap="round" />
      <path d="M-18 -9 V13 M18 -9 V13" stroke="var(--cp-paper)" strokeWidth="2" opacity=".42" />
      <Emblem shape={shape} x={0} y={4} size={16} />
    </g>
  )
}

export function SideCar({ paint, shape, parts = [0, 1, 2, 3], monster = false, turn = 0, wagon = false }: {
  paint: string; shape: number; parts?: number[]; monster?: boolean; turn?: number; wagon?: boolean
}) {
  const glass = wagon ? 'M76 124L82 94Q84 86 96 86H194Q224 87 241 124Z'
    : 'M100 124Q118 85 157 85H184Q214 86 239 124Z'
  return (
    <g strokeLinejoin="round">
      <path d={wagon ? 'M42 144L55 92Q60 67 91 67H202Q239 68 265 126Z' : 'M61 149Q88 68 157 68H186Q231 68 271 141Z'}
        fill={paint} stroke="var(--cp-ink)" strokeWidth="4" />
      <path d={glass} fill={parts.includes(2) ? 'var(--cp-glass)' : 'var(--cp-paper)'} stroke="var(--cp-ink)" strokeWidth="4"
        strokeDasharray={parts.includes(2) ? undefined : '6 5'} />
      {parts.includes(2) && <>
        <path d="M162 86V125" stroke={paint} strokeWidth="8" />
        <path d="M146 91L125 118 M204 99L192 117" stroke="var(--cp-paper)" strokeWidth="7" opacity=".68" />
      </>}
      <path d="M44 130 Q52 124 72 124H253 Q319 129 324 166 L326 183Q327 200 300 201H53Q28 201 31 175L32 148Q32 136 44 130Z"
        fill={paint} stroke="var(--cp-ink)" strokeWidth="4" />
      <path d="M41 181H317V190H41Z" fill="var(--cp-ink)" opacity=".23" />
      <path d="M54 136H223" stroke="var(--cp-paper)" strokeWidth="6" strokeLinecap="round" opacity=".58" />
      <path d="M137 148H153" stroke="var(--cp-ink)" strokeWidth="5" strokeLinecap="round" />
      <rect x="26" y="148" width="20" height="21" rx="6" fill="var(--cp-danger)" stroke="var(--cp-ink)" strokeWidth="3" />
      <circle cx="301" cy="157" r="13" fill={parts.includes(3) ? 'var(--cp-warning)' : 'var(--cp-paper)'}
        stroke="var(--cp-ink)" strokeWidth="3" strokeDasharray={parts.includes(3) ? undefined : '5 4'} />
      {parts.includes(3) && <circle cx="297" cy="153" r="5" fill="var(--cp-paper)" />}
      <rect x="299" y="180" width="34" height="13" rx="6" fill="var(--cp-border-strong)" stroke="var(--cp-ink)" strokeWidth="3" />
      <Emblem x={182} y={161} shape={shape} size={34} />
      {monster && <path d="M86 189H263L178 220Z" fill="var(--cp-ink)" />}
      {[92, 256].map((x, i) => parts.includes(i) ? (
        <Wheel key={x} x={x} y={monster ? 211 : 199} radius={monster ? 55 : 36} turn={turn} />
      ) : <circle key={x} cx={x} cy="199" r="35" fill="var(--cp-paper)" stroke="var(--cp-ink)" strokeWidth="4" strokeDasharray="8 5" />)}
    </g>
  )
}
