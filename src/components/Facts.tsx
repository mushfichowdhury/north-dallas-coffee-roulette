import { clockTime } from '../domain/format'
import { openStatus } from '../domain/hours'
import type { Shop } from '../domain/types'

export function Unknown({ what }: { what: string }) {
  return <>{what} <span aria-hidden="true">?</span><span className="sr-only">unknown</span></>
}

export function Price({ price }: { price: Shop['price'] }) {
  if (price === null) return <Unknown what="Price" />
  return <><span aria-hidden="true">{'$'.repeat(price)}</span><span className="sr-only">Price {price} of 4</span></>
}

export function OpenNow({ shop, now }: { shop: Shop; now: Date }) {
  const { open, closesAt } = openStatus(shop, now)
  if (open === null) return <Unknown what="Hours" />
  if (!open || !closesAt) return <>Closed now</>
  // Google sends about a week of hours, so a shop that never closes looks open for days.
  const allDay = closesAt.getTime() - now.getTime() > 24 * 3_600_000
  return <span className="rounded bg-sage px-1.5 py-0.5">{allDay ? 'Open 24 hours' : `Open until ${clockTime(closesAt)}`}</span>
}

export function Score({ shop }: { shop: Shop }) {
  if (shop.rating === null) return <Unknown what="Rating" />
  return (
    <>
      <span className="sr-only">Rated </span><strong>{shop.rating.toFixed(1)}</strong>
      {shop.reviewCount !== null && (
        <span className="font-sans text-base font-medium"> ({shop.reviewCount.toLocaleString('en-US')}<span className="sr-only"> reviews</span>)</span>
      )}
    </>
  )
}
