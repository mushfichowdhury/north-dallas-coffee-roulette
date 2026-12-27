import { CITIES } from '../src/domain/cities'
import { checkCity } from './cityCheck'

const place = (id: string, city: string, rating = 4.5) => ({
  id, rating, displayName: { text: `Secret ${id}` }, types: ['coffee_shop'], location: { latitude: 33, longitude: -96.8 },
  addressComponents: [{ longText: city, types: ['locality'] }],
})
const addison = CITIES.find((c) => c.id === 'addison')!

test('counts requests and the shops kept, without any Google content', async () => {
  const replies = [{ places: [place('a', 'Addison'), place('b', 'Dallas'), place('low', 'Addison', 3.9)], nextPageToken: 'more' }, { places: [place('c', 'Addison', 4.8)] }]
  const result = await checkCity(addison, 'key', async () => Response.json(replies.shift()))
  expect(result).toEqual({ city: 'addison', listed: 2, topRated: 1, withoutChains: 2, requests: 2, rectangles: 1, hitLimit: false })
})

test('flags a search that reached the 60-shop limit', async () => {
  let n = 0
  const full = async () => Response.json({ places: Array.from({ length: 20 }, () => place(`s${n++}`, 'Addison')), nextPageToken: 'more' })
  expect(await checkCity(addison, 'key', full)).toMatchObject({ listed: 60, requests: 3, hitLimit: true })
})
