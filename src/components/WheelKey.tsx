import { sliceColors } from '../domain/draw'
import { shortAddress } from '../domain/format'
import type { Shop } from '../domain/types'

type Props = {
  shops: Shop[]
  /** Whether each shop has a numbered slice, or is just on the shortlist. */
  numbered: boolean
  winnerId?: string
}

const CHIP = { rust: 'bg-rust text-white', gold: 'bg-gold', sage: 'bg-sage', cream: 'bg-cream' }

export function WheelKey({ shops, numbered, winnerId }: Props) {
  const colors = sliceColors(shops.length)
  return (
    <ol className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      {shops.map((shop, i) => (
        <li
          key={shop.id}
          className={`flex items-center gap-3 rounded-md px-2 py-1.5 ${shop.id === winnerId ? 'bg-gold' : ''}`}
        >
          {numbered && (
            <span
              aria-hidden="true"
              className={`grid size-9 shrink-0 place-items-center rounded-full border-2 border-brown font-sign text-lg font-bold ring-2 ring-cream ring-inset ${CHIP[colors[i]]}`}
            >
              {i + 1}
            </span>
          )}
          <span className="min-w-0 leading-tight">
            <span className="block font-bold break-words">{shop.name}</span>
            <span className="block text-sm break-words">{shortAddress(shop.address)}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
