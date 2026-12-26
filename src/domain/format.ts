/** "1 Elm St, Plano, TX 75023" becomes "1 Elm St, Plano": enough to tell branches apart. */
export const shortAddress = (address: string) => address.replace(/,\s*TX\b.*$/, '')
