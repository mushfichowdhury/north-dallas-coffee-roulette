const ART = [
  '...s...s....',
  '..s...s.....',
  '...s...s....',
  '............',
  '.nnnnnnnn...',
  '.ncccccccnn.',
  '.nwwwwwwwn.n',
  '.nwwwwwwwn.n',
  '.nwwwwwwwnn.',
  '.nwwwwwwn...',
  '..nnnnnn....',
  'yyyyyyyyyy..',
]
const FILL: Record<string, string> = { s: 'fill-mint', n: 'fill-pink', c: 'fill-night', w: 'fill-white', y: 'fill-gold' }

/** A coffee cup drawn from the grid above, one square per letter. */
export function Cup({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className={className} aria-hidden="true">
      {ART.flatMap((row, y) => [...row].map((letter, x) =>
        letter === '.' ? null : <rect key={`${x},${y}`} x={x} y={y} width="1" height="1" className={`${FILL[letter]} ${letter === 's' ? 'steam' : ''}`} />))}
    </svg>
  )
}
