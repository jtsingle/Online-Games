import { range } from '../grid'

const silhouettes: Record<string, string> = {
  p: 'M18 43 Q21 34 25 29 A10 10 0 1 1 39 29 Q43 34 46 43Z',
  r: 'M16 43 L20 35V24L13 19V8H21V14H28V8H36V14H43V8H51V19L44 24V35L48 43Z',
  n: 'M13 43 Q13 33 30 25L25 20L17 26Q13 27 9 21L22 11L21 4L31 9Q52 9 49 43Z',
  b: 'M15 43L23 36Q9 25 32 7Q55 25 41 36L49 43Z',
  q: 'M18 43L9 16L21 27L25 11L32 27L39 11L43 27L55 16L46 43Z',
  k: 'M18 43C21 34 7 31 11 22Q15 13 28 22L32 16L36 22Q49 13 53 22C57 31 43 34 46 43Z',
}

export function ChessPiece({ piece }: { piece: string }) {
  const kind = piece.toLowerCase()
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={piece === kind ? 'dark-man' : 'light-man'}
      stroke="var(--cp-piece-edge)" fill="var(--cp-piece)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      {kind === 'k' && <path d="M32 4V18M26 10H38" strokeWidth="5" />}
      <path d={silhouettes[kind]} />
      {kind === 'r' && <path d="M21 24H43M21 35H43" />}
      {kind === 'n' && <><circle cx="25" cy="15" r="2" /><path d="M36 14Q48 19 43 36" fill="none" /></>}
      {kind === 'b' && <><circle cx="32" cy="7" r="4" /><path d="M39 16L30 27M24 36H40" /></>}
      {kind === 'q' && [9, 25, 39, 55].map(x => <circle key={x} cx={x} cy={x === 9 || x === 55 ? 15 : 10} r="3" />)}
      {(kind === 'k' || kind === 'q') && <path d="M19 37Q32 33 45 37" fill="none" />}
      <path d="M16 43H48V48L53 53V57H11V53L16 48Z" />
      <path d="M16 48H48" />
    </svg>
  )
}

export function RiverBoard() {
  return (
    <svg viewBox="0 0 900 1000" className="grid-lines" aria-hidden>
      <g stroke="currentColor" fill="none" strokeWidth="3">
        <rect x="40" y="40" width="820" height="920" />
        {range(10).map(row => <path key={row} d={`M50 ${row * 100 + 50}h800`} />)}
        {range(9).map(col => <path key={col} d={`M${col * 100 + 50} 50${col === 0 || col === 8 ? 'v900' : 'v400m0 100v400'}`} />)}
        <path d="M350 50l200 200m0 -200l-200 200M350 750l200 200m0 -200l-200 200" />
        {[19, 25, 27, 29, 31, 33, 35, 54, 56, 58, 60, 62, 64, 70].map(i => (
          <g key={i} transform={`translate(${50 + i % 9 * 100} ${50 + Math.floor(i / 9) * 100})`}>
            {i % 9 !== 0 && <path d="M-24 -8h16v-16M-24 8h16v16" />}
            {i % 9 !== 8 && <path d="M24 -8H8v-16M24 8H8v16" />}
          </g>
        ))}
      </g>
      <g fill="currentColor" textAnchor="middle" fontSize="56" fontWeight="700" lang="zh">
        <text x="235" y="520">楚 河</text><text x="665" y="520">汉 界</text>
      </g>
    </svg>
  )
}

export function StoneBoard() {
  return (
    <svg viewBox="0 0 1500 1500" className="grid-lines" aria-hidden>
      {range(15).map(i => <path key={i} d={`M50 ${50 + 100 * i}h1400M${50 + 100 * i} 50v1400`} stroke="currentColor" strokeWidth="3" />)}
      {[48, 56, 112, 168, 176].map(i => <circle key={i} cx={50 + i % 15 * 100} cy={50 + Math.floor(i / 15) * 100} r="11" fill="currentColor" />)}
    </svg>
  )
}
