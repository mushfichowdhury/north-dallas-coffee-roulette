import { makeShop } from '../test/makeShop'
import { wheelLabels } from './labels'

const shop = (id: string, name: string, city: 'plano' | 'allen', address = '1 Elm St, Plano, TX') => makeShop({ id, name, city, address })

test('each slice shows the shop and its city', () => {
  expect(wheelLabels([shop('a', 'Blue Cup', 'plano'), shop('b', 'Blue Cup', 'allen')]))
    .toEqual([{ name: 'Blue Cup', place: 'Plano' }, { name: 'Blue Cup', place: 'Allen' }])
})

test('two branches in one city show their streets instead', () => {
  expect(wheelLabels([shop('a', 'Chain', 'plano', '1 Elm St, Plano, TX'), shop('b', 'Chain', 'plano', '2 Oak St, Plano, TX')]))
    .toEqual([{ name: 'Chain', place: '1 Elm St' }, { name: 'Chain', place: '2 Oak St' }])
})

test('names and streets longer than 25 characters are shortened', () => {
  const [label] = wheelLabels([shop('a', 'The Very Long Named Coffee Roasting Company', 'plano')])
  expect(label.name).toBe('The Very Long Named Coff…')
  expect(label.name).toHaveLength(25)
})
