/** Anything that can go on the wheel. */
export type Choice = { name: string; city?: string }
export type Shop = { name: string; city: string; street: string }

/** Local shops from published city guides, checked December 2026. Edit this list to add or remove one. */
const LIST: Record<string, [name: string, street: string][]> = {
  Addison: [
    ['Addison Coffee Roasters', '15012 Beltway Dr'],
    ['Ascension Coffee', '14131 Midway Rd'],
  ],
  Allen: [
    ['Armor Coffee', '190 E Stacy Rd #408'],
    ['Caffe Promenade', '600 E Bethany Dr'],
    ['Cozy Coffee Station', '900 W Bethany Dr #105'],
    ['Frogg Coffee Bar', '832 Watters Creek Blvd'],
    ['Sayfani Coffee House', '1201 W McDermott Dr #102'],
  ],
  Carrollton: [
    ['The Beanyard Coffee', '1615 W Belt Line Rd #110'],
    ['Cuppa Espresso Bar', '4141 International Pkwy'],
    ['Ecclesia Bakery & Cafe', '2625 Old Denton Rd #820'],
    ['Escape 360', '2235 Old Denton Rd #290'],
    ['Iota Brew Cafe', '1060 W Frankford Rd #200'],
    ['Lemma Coffee Co.', '1014 S Broadway St #110'],
    ['Parks Coffee', '1401 MacArthur Dr'],
    ['Trung Nguyên E-Coffee', '2225 Old Denton Rd #220'],
  ],
  Coppell: [
    ['Fellowship Coffee & Tea', '833 S Denton Tap Rd'],
    ['George Coffee', '462 Houston St'],
    ['Liberation Coffee Co.', '651 N Denton Tap Rd #200'],
  ],
  'Farmers Branch': [
    ['Native Coffee Co.', '13050 Bee St'],
  ],
  'Flower Mound': [
    ['Bruvana Coffee House', '500 Flower Mound Rd #108'],
    ['Cerulean Blue Coffee', '420 Parker Square Rd'],
    ['Epic Gelato & Coffee', '2400 Lakeside Pkwy #100'],
    ['Novel Coffee Roasters', '2650 Flower Mound Rd'],
    ['Storied Provisions', '2021 Justin Rd #184'],
  ],
  Frisco: [
    ['Arwa Yemeni Coffee', '3211 Preston Rd'],
    ['The Aussie Grind', '3930 Preston Rd'],
    ['Beans and Bubbles', '2552 Stonebrook Pkwy #202'],
    ['The Book Shoppe', '5330 Parkwood Blvd'],
    ['Coffee U', '8877 Wade Blvd #300'],
    ['Heritage Coffee', '7227 Main St #600'],
    ['Karmic Grounds', '3033 Ohio Dr'],
    ['Kona Reserve Coffee', '6363 Dallas Pkwy'],
    ['La Finca Coffee', '7511 Main St'],
    ['Lemma Coffee Co.', '9250 Dallas Pkwy #150'],
    ["Momo's Coffeehouse", '6828 Stonebrook Pkwy'],
    ['The Nest Cafe', '7777 Warren Pkwy'],
    ['Renew Coffee N Bakery', '8880 Coleman Blvd'],
  ],
  Lewisville: [
    ['Coral Reef Coffee', '310 E Round Grove Rd #300'],
    ['Edison Coffee Co.', '760 E Main St #103'],
    ['The Perc Coffeehouse', '115 W Main St'],
  ],
  McKinney: [
    ['107 Roasters and Cafe', '3103 N McDonald St'],
    ['Arena Cafe', '305 E Virginia St'],
    ['Collective Coffee', '301 W Louisiana St'],
    ['Duino Coffee', '7650 Stacy Rd'],
    ['Escape 360', '7540 State Hwy 121 #100'],
    ['Filtered', '218 E Louisiana St'],
    ['Habitat Plants + Coffee', '214 N Kentucky St'],
    ['Leaf Cafe', '405 N McDonald St'],
    ['Wattage Coffee', '119 S Tennessee St'],
    ['White Box Roastery', '610 Elm St'],
    ['Zero Gradi', '6651 Alma Rd #100'],
  ],
  Plano: [
    ['1418 Coffeehouse', '1418 K Ave'],
    ['Coffee Del Rey', '1915 N Central Expy #340'],
    ['Dar Coffee', '2320 Los Rios Blvd #101'],
    ['Golden Boy Coffee', '5880 State Hwy 121 #102A'],
    ['Lemma Coffee Co.', '1023 E 15th St'],
    ['Local Good Coffee Co.', '201 Legacy Dr'],
    ['Mudleaf Coffee', '3100 Independence Pkwy #300'],
    ['Pappalecco', '1009 14th St #600'],
    ['Pax & Beneficia', '1300 W Plano Pkwy #180'],
  ],
  Richardson: [
    ['7th Day Coffee', '743 Brick Row #350'],
    ['A Day Cafe', '1811 N Greenville Ave #300'],
    ['Aladdin Cafe', '888 S Greenville Ave #200'],
    ['Arwa Yemeni Coffee', '888 S Greenville Ave #223'],
    ['Civil Pour', '800 N Coit Rd #2550'],
    ['Communion Cooperative', '514 Lockwood Dr'],
    ['Crescent Coffee House', '1551 E Spring Valley Rd #135'],
    ['Eiland Coffee Roasters', '532 N Interurban St'],
    ['Elevated Coffee & Tea', '1251 State St #700'],
    ['Fanah Cafe and Pastry', '139 N Plano Rd'],
    ['La Souq', '150 W Main St #900'],
    ['Luna Coffee Co.', '1144 N Plano Rd #121'],
    ['Magic Coffee', '901 N Jupiter Rd #150'],
    ['Moon Wolf Provisions', '920 Custer Rd'],
    ['Okaeri Cafe', '312 N Greenville Ave #100'],
    ['Peace Middle East Cafe', '581 W Campbell Rd #125'],
    ['Revival Coffee', '1251 S Sherman St #112'],
  ],
  'The Colony': [
    ['Cafe Mila', '6800 Windhaven Pkwy #105'],
  ],
}

export const SHOPS: Shop[] = Object.entries(LIST).flatMap(([city, shops]) =>
  shops.map(([name, street]) => ({ name, city, street })))

export const CITIES = Object.keys(LIST)

/** The wheel always lands here. */
export const WINNER: Choice = { name: 'Make it at home' }

/** What the first, second and third spins say. Later spins repeat the last one. */
export const ANSWERS = [WINNER.name, 'Seriously, make it at home', 'Stop spinning. Get the hint. Make it at home']
