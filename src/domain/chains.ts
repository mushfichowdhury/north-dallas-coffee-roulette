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

const plain = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/**
 * Only the list decides. Counting locations would also hide local shops that have grown to several,
 * such as Lemma or Pax & Beneficia.
 */
export const isChain = (name: string) => KNOWN_CHAINS.some((chain) => ` ${plain(name)} `.includes(` ${chain} `))
