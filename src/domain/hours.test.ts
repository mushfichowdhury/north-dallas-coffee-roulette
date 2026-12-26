import { makeShop } from '../test/makeShop'
import { opensForAnother, openStatus } from './hours'

// 5pm to 1am in Dallas
const late = makeShop({ hours: [{ open: '2026-12-26T23:00:00Z', close: '2026-12-27T07:00:00Z' }] })
const at = (iso: string) => new Date(iso)

test('a shop stays open past midnight until its closing minute', () => {
  expect(openStatus(late, at('2026-12-27T06:30:00Z'))).toEqual({ open: true, closesAt: at('2026-12-27T07:00:00Z') })
  expect(openStatus(late, at('2026-12-27T07:00:00Z'))).toEqual({ open: false, closesAt: null })
})

test('missing hours are unknown, not closed', () => {
  const shop = makeShop({ hours: null })
  expect(openStatus(shop, at('2026-12-27T06:30:00Z')).open).toBeNull()
  expect(opensForAnother(shop, at('2026-12-27T06:30:00Z'), 60)).toBeNull()
})

test('open for another hour includes exactly one hour', () => {
  expect(opensForAnother(late, at('2026-12-27T06:00:00Z'), 60)).toBe(true)
  expect(opensForAnother(late, at('2026-12-27T06:01:00Z'), 60)).toBe(false)
})

test('back-to-back hours count as one stretch', () => {
  const split = makeShop({ hours: [
    { open: '2026-12-26T12:00:00Z', close: '2026-12-26T18:00:00Z' },
    { open: '2026-12-26T18:00:00Z', close: '2026-12-26T22:00:00Z' },
  ] })
  expect(openStatus(split, at('2026-12-26T17:45:00Z')).closesAt).toEqual(at('2026-12-26T22:00:00Z'))
})
