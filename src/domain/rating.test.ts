import { isListed, isTopRated } from './rating'

test('only shops rated 4.0 and up are listed', () => {
  expect([null, 3.9, 4, 4.7].map((rating) => isListed({ rating }))).toEqual([false, false, true, true])
})

test('4.7 and up is top rated', () => {
  expect([null, 4.6, 4.7, 5].map((rating) => isTopRated({ rating }))).toEqual([false, false, true, true])
})
