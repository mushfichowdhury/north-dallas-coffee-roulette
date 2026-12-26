// Usage: npm run check-cities -- plano frisco     (or "all": up to 75 Google requests)
import { checkCity } from '../server/cityCheck.js'
import { CITIES } from '../src/domain/cities.js'

const ids = process.argv.slice(2)
const key = process.env.GOOGLE_PLACES_KEY
const chosen = ids.includes('all') ? CITIES : CITIES.filter((c) => ids.includes(c.id))
const unknown = ids.filter((id) => id !== 'all' && !CITIES.some((c) => c.id === id))

if (!key || chosen.length === 0 || unknown.length > 0) {
  if (!key) console.error('Set GOOGLE_PLACES_KEY in .env.local first.')
  if (unknown.length > 0) console.error(`Unknown: ${unknown.join(', ')}`)
  console.error(`Name one or more cities, or "all": ${CITIES.map((c) => c.id).join(' ')}`)
  process.exit(1)
}

const results = []
for (const city of chosen) {
  try {
    results.push(await checkCity(city, key))
  } catch (e) {
    console.error(`${city.id}: ${e instanceof Error ? e.message : 'failed'}`)
    process.exitCode = 1
  }
}
console.table(results)
console.log(`Requests used: ${results.reduce((sum, r) => sum + r.requests, 0)}`)
