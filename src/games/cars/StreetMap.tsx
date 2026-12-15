import type { ReactNode } from 'react'
import { range } from '../grid'
import { center } from './streets'

const exits = ['50 0', '100 50', '50 100', '0 50']

function piece(ports: number) {
  const ends = exits.filter((_, i) => ports & (1 << i))
  if (ends.length === 2) return `M${ends[0]} Q50 50 ${ends[1]}`
  return ends.map(end => `M50 50L${end}`).join(' ')
}

const paths = range(16).map(piece)

export function StreetMap({ size, tiles, children }: { size: number; tiles: number[]; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${size * 100} ${size * 100}`} aria-hidden>
      {tiles.map((ports, i) => (
        <g key={i} transform={`translate(${center(i, size)})`}>
          <rect x="-48" y="-48" width="96" height="96" rx="12" fill="var(--cp-field)" />
          {ports ? (
            <g transform="translate(-50 -50)" fill="none" strokeLinejoin="round">
              <path d={paths[ports]} stroke="var(--cp-paper)" strokeWidth="58" />
              <path d={paths[ports]} stroke="var(--cp-road)" strokeWidth="48" />
              <path d={paths[ports]} stroke="var(--cp-paper)" strokeWidth="3" strokeDasharray="9 8" />
            </g>
          ) : i % 3 === 1 ? (
            <g>
              <ellipse rx="37" ry="29" fill="var(--cp-glass)" />
              <path d="M-22 1H-6 M6 10H21 M-3 -10H11" stroke="var(--cp-paper)" strokeWidth="4" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <ellipse cy="14" rx="31" ry="20" fill="var(--cp-tree)" opacity=".25" />
              <circle cy="1" r="28" fill="var(--cp-tree)" />
              <circle cx="-4" cy="-7" r="24" fill="var(--cp-success)" />
              <circle cx="-12" cy="-14" r="6" fill="var(--cp-paper)" opacity=".45" />
              <circle cx="29" cy="28" r="7" fill="var(--cp-warning)" />
              <circle cx="34" cy="13" r="5" fill="var(--cp-paper)" />
            </g>
          )}
        </g>
      ))}
      {children}
    </svg>
  )
}
