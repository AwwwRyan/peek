import { describe, expect, it } from 'vitest'
import { viewersOf } from '../functions/src/audience'

const friends = ['b', 'c', 'd']

describe('who sees a Peek', () => {
  it('"all" goes to every friend', () => expect(viewersOf(friends, { audience: 'all', recipients: [] })).toEqual(friends))
  it('"some" goes only to the chosen friends', () => expect(viewersOf(friends, { audience: 'some', recipients: ['c'] })).toEqual(['c']))
  it('a chosen person who is not a friend is dropped', () => expect(viewersOf(friends, { audience: 'some', recipients: ['c', 'stranger'] })).toEqual(['c']))
  it('"some" with nobody valid goes to no one, never to everyone', () => {
    expect(viewersOf(friends, { audience: 'some', recipients: ['stranger'] })).toEqual([])
    expect(viewersOf(friends, { audience: 'some', recipients: [] })).toEqual([])
    expect(viewersOf(friends, { audience: 'some' })).toEqual([])
    expect(viewersOf(friends, { audience: 'some', recipients: 'c' })).toEqual([])
  })
})
