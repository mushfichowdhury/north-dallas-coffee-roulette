import type { Shop } from './types.js'

/** Google doesn't mark chains, so this list does. Add names in lower case, without punctuation or accents. */
const KNOWN_CHAINS = [
  // Coffee
  '7 brew', 'aroma joes', 'bad ass coffee', 'biggby', 'black rifle coffee', 'black rock coffee', 'blue bottle coffee',
  'caribou coffee', 'coffee bean tea leaf', 'dunkin', 'dutch bros', 'gloria jeans', 'haraz coffee', 'human bean',
  'just love coffee', 'mcdonalds', 'nespresso', 'peets coffee', 'pjs coffee', 'qahwah house', 'qamaria', 'scooters coffee',
  'starbucks', 'summer moon', 'sweetwaters coffee', 'tim hortons', 'ziggis coffee',
  // Bakeries, bagels and donuts
  '85c', 'auntie annes', 'bruegger', 'brueggers', 'cinnabon', 'corner bakery', 'crumbl', 'duck donuts', 'einstein bros',
  'insomnia cookies', 'krispy kreme', 'la madeleine', 'manhattan bagel', 'nothing bundt cakes', 'panera', 'paris baguette',
  'shipley do nuts', 'shipley donuts', 'tous les jours', 'voodoo doughnut',
  // Tea, ice cream and smoothies
  'baskin robbins', 'dairy queen', 'ding tea', 'gong cha', 'jamba', 'kung fu tea', 'sharetea', 'smoothie king',
  'tiger sugar', 'tropical smoothie',
  // Restaurants and stores that serve coffee
  '7 eleven', 'another broken egg', 'barnes noble', 'buc ees', 'chick fil a', 'dennys', 'first watch', 'ihop',
  'quiktrip', 'racetrac', 'waffle house', 'whataburger',
]

const MIN_BRANCHES = 4

const plain = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** "Bean Barn - Frisco", "Bean Barn (Legacy West)" and "Bean Barn #4" are all Bean Barn. */
const brand = (name: string) => plain(name.split(/\s[-–—|@]\s|\s*[(#]/)[0])

const isKnown = (name: string) => KNOWN_CHAINS.some((chain) => ` ${plain(name)} `.includes(` ${chain} `))

/** IDs of shops that belong to a known chain, or share a name with at least three others. */
export function findChains(shops: Shop[]): Set<string> {
  const branches = new Map<string, number>()
  for (const { name } of shops) branches.set(brand(name), (branches.get(brand(name)) ?? 0) + 1)
  return new Set(
    shops.filter((s) => isKnown(s.name) || (brand(s.name) && branches.get(brand(s.name))! >= MIN_BRANCHES)).map((s) => s.id))
}
