import { sliceColors } from '../domain/draw'
import { shortAddress } from '../domain/format'
import type { Shop } from '../domain/types'

type Props = { shops: Shop[]; winnerId?: string }

const DOT = { rust: 'bg-rust', gold: 'bg-gold', sage: 'bg-sage', brown: 'bg-brown' }

/** The full names and addresses behind the shortened names on the wheel. */
export function WheelKey({ shops, winnerId }: Props) {
  const colors = sliceColors(shops.length)
  return (
    <ol className="grid gap-x-6 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
      {shops.map((shop, i) => (
        <li key={shop.id} className={`-mx-3 flex gap-3 rounded-lg px-3 py-1.5 ${shop.id === winnerId ? 'bg-gold' : ''}`}>
          <span aria-hidden="true" className={`mt-1 size-3.5 shrink-0 rounded-full ring-2 ring-cream ${DOT[colors[i]]}`} />
          <span className="min-w-0 leading-snug">
            <span className="block font-bold break-words">{shop.name}</span>
            <span className="block text-sm break-words">{shortAddress(shop.address)}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
