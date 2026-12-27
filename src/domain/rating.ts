import type { Shop } from './types.js'

export const MIN_RATING = 4
export const TOP_RATING = 4.7 as const

type Rated = Pick<Shop, 'rating'>

/** Shops below this, or with no rating, are left out everywhere. */
export const isListed = ({ rating }: Rated) => rating !== null && rating >= MIN_RATING
export const isTopRated = ({ rating }: Rated) => rating !== null && rating >= TOP_RATING
