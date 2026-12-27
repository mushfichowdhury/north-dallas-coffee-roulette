import { isChain } from './chains'

test.each(["Dunkin'", 'Dunkin’ Donuts', 'DUNKIN', 'Sweetwaters Coffee & Tea Allen', 'Starbucks Coffee Company', 'La Madeleine', 'Tous Les Jours Bakery', 'Target Starbucks', "Peet's Coffee"])(
  '%s is a known chain', (name) => expect(isChain(name)).toBe(true))

test.each(['Blue Cup', 'Starbuckle Coffee', 'Sweetwater Creek Cafe', 'Peet Street Coffee'])(
  '%s is not', (name) => expect(isChain(name)).toBe(false))

test.each(['Lemma Coffee', 'Pax & Beneficia', 'Pax & Beneficia Coffee'])(
  '%s is local, however many locations it has', (name) => expect(isChain(name)).toBe(false))
