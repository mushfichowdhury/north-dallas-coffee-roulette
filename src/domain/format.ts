/** "1 Elm St, Plano, TX 75023" becomes "1 Elm St, Plano": enough to tell branches apart. */
export const shortAddress = (address: string) => address.replace(/,\s*TX\b.*$/, '')

const CLOCK = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' })

/** Every shop is near Dallas, so times are Dallas times wherever you are. */
export const clockTime = (at: Date) => CLOCK.format(at).replace(':00', '').replace(/\s/g, ' ')

export const shopCount = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'shop' : 'shops'}`

export const listOf = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/** Barlow Condensed's average letter width, with room to spare for wide letters. */
const EM_PER_LETTER = 0.54

/** A font size that keeps the longest word whole. Needs a parent with `@container`. */
export const fitWords = (text: string, size: string) => {
  const longest = Math.max(...text.split(/\s+/).map((word) => word.length))
  return `min(${size}, calc(100cqi / ${+(longest * EM_PER_LETTER).toFixed(2)}))`
}
