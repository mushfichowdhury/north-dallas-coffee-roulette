import { memo } from 'react'
import { amenityName } from '../domain/amenities'
import { milesBetween } from '../domain/filters'
import { shortAddress } from '../domain/format'
import type { Amenity, Context, Shop } from '../domain/types'
import { OpenNow, Price, Score, TopRated, Unknown } from './Facts'

type Props = { shop: Shop; context: Context; wanted: Amenity[]; onRemove: (id: string) => void }

export const ShopRow = memo(function ShopRow({ shop, context, wanted, onRemove }: Props) {
  const address = shortAddress(shop.address)
  return (
    <li className="flex items-start gap-2 border-t-2 border-brown py-3">
      <div className="min-w-0 grow">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="min-w-0 text-[1.7rem] leading-none font-bold break-words">{shop.name}</h2>
          <p className="shrink-0 font-display text-[1.7rem] leading-none"><Score shop={shop} /></p>
        </div>
        <p className="mt-1 break-words">
          {address}
          {context.here && <span className="whitespace-nowrap">, {milesBetween(context.here, shop.location).toFixed(1)} miles</span>}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-bold">
          <TopRated shop={shop} />
          <span><Price price={shop.price} /></span>
          <span><OpenNow shop={shop} now={context.now} /></span>
          {wanted.map((a) => (
            <span key={a}>{shop.amenities[a] ? amenityName(a) : <Unknown what={amenityName(a)} />}</span>
          ))}
        </div>
      </div>
      <button type="button" data-remove className="-mt-2 -mr-3 grid size-11 shrink-0 place-items-center rounded-lg" aria-label={`Remove ${shop.name}, ${address}`} onClick={() => onRemove(shop.id)}>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 stroke-brown" strokeWidth="2.5" strokeLinecap="round"><path d="M2 2 14 14M14 2 2 14" /></svg>
      </button>
    </li>
  )
})
