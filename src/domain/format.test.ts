import { clockTime, fitWords, listOf, shopCount } from './format'

test('times are shown in Dallas time', () => {
  expect(clockTime(new Date('2026-12-26T23:00:00Z'))).toBe('5 PM')
  expect(clockTime(new Date('2026-07-01T23:30:00Z'))).toBe('6:30 PM')
})

test('counts and lists read naturally', () => {
  expect([shopCount(1), shopCount(23), shopCount(1200)]).toEqual(['1 shop', '23 shops', '1,200 shops'])
  expect([listOf(['Plano']), listOf(['Plano', 'Allen']), listOf(['Plano', 'Allen', 'Frisco'])])
    .toEqual(['Plano', 'Plano and Allen', 'Plano, Allen and Frisco'])
})

test('large names shrink so their longest word fits on one line', () => {
  expect(fitWords('Blue Cup', '8rem')).toBe('min(8rem, calc(100cqi / 2.16))')
  expect(fitWords('Neighborhood Coffee', '8rem')).toBe('min(8rem, calc(100cqi / 6.48))')
})
