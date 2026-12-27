import { makeShop } from '../test/makeShop'
import { findChains } from './chains'

const chains = (...names: string[]) => {
  const shops = names.map((name, i) => makeShop({ id: String(i), name }))
  const found = findChains(shops)
  return shops.filter((s) => found.has(s.id)).map((s) => s.name)
}

test.each(["Dunkin'", 'Dunkin’ Donuts', 'DUNKIN', 'Sweetwaters Coffee & Tea Allen', 'Starbucks Coffee Company', 'La Madeleine', 'Tous Les Jours Bakery', 'Target Starbucks', "Peet's Coffee"])(
  '%s is a known chain', (name) => expect(chains(name)).toEqual([name]))

test.each(['Blue Cup', 'Starbuckle Coffee', 'Sweetwater Creek Cafe', 'Peet Street Coffee'])(
  '%s is not', (name) => expect(chains(name)).toEqual([]))

test('a name at four or more places is a chain, even with the branch in the name', () => {
  const branches = ['Bean Barn', 'Bean Barn - Frisco', 'Bean Barn (Legacy West)', 'Bean Barn #4']
  expect(chains(...branches, 'Blue Cup')).toEqual(branches)
  expect(chains(...branches.slice(1))).toEqual([])
})
