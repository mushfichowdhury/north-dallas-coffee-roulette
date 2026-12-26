import { makeShop } from '../test/makeShop'
import { wheelLabels } from './labels'

const label = (...names: string[]) => wheelLabels(names.map((name, i) => makeShop({ id: String(i), name })))

test('short names stay on one line', () => {
  expect(label('Blue Cup')).toEqual([['Blue Cup']])
  expect(label('Sample Night Owl')).toEqual([['Sample Night Owl']])
})

test('longer names wrap between words, then shorten', () => {
  expect(label('Sample Porch Coffee')).toEqual([['Sample Porch', 'Coffee']])
  expect(label('The Very Long Named Coffee Roasting Company')).toEqual([['The Very Long', 'Named Coffee Ro…']])
  expect(label('Supercalifragilistic Cafe')).toEqual([['Supercalifragil…', 'Cafe']])
})

test('no line is ever longer than sixteen characters', () => {
  for (const line of label('Abcdefghijklmnopqrstuvwxyz Abcdefghijklmnopqrstuvwxyz', 'A B C D E F G H I J K L M N O P Q R S').flat())
    expect(line.length).toBeLessThanOrEqual(16)
})

test('branches with one name show their city, or their street when the city matches too', () => {
  const chain = (id: string, city: 'plano' | 'allen', address: string) => makeShop({ id, name: 'Chain Coffee', city, address })
  expect(wheelLabels([chain('a', 'plano', '1 Elm St, Plano, TX'), chain('b', 'allen', '2 Oak St, Allen, TX')]))
    .toEqual([['Chain Coffee', 'Plano'], ['Chain Coffee', 'Allen']])
  expect(wheelLabels([chain('a', 'plano', '1 Elm St, Plano, TX'), chain('b', 'plano', '2 Oak St, Plano, TX')]))
    .toEqual([['Chain Coffee', '1 Elm St'], ['Chain Coffee', '2 Oak St']])
})
