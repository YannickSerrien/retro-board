import { describe, expect, test } from 'vitest'
import { noArrivals, trackArrivals } from './arrivedCards.ts'

describe('tracking arrived cards', () => {
  test('the cards of the first snapshot have not arrived', () => {
    const state = trackArrivals(noArrivals, 100, ['a', 'b'])

    expect([...state.arrivedIds]).toEqual([])
  })

  test('a card that an event adds has arrived', () => {
    const first = trackArrivals(noArrivals, 100, ['a'])
    const state = trackArrivals(first, 100, ['a', 'b'])

    expect([...state.arrivedIds]).toEqual(['b'])
  })

  test('a card stays arrived while later events add more cards', () => {
    const first = trackArrivals(noArrivals, 100, ['a'])
    const second = trackArrivals(first, 100, ['a', 'b'])
    const state = trackArrivals(second, 100, ['a', 'b', 'c'])

    expect([...state.arrivedIds]).toEqual(['b', 'c'])
  })

  test('the cards of a reconnect snapshot have not arrived', () => {
    const first = trackArrivals(noArrivals, 100, ['a'])
    const afterEvent = trackArrivals(first, 100, ['a', 'b'])
    const state = trackArrivals(afterEvent, 200, ['a', 'b', 'c'])

    expect([...state.arrivedIds]).toEqual([])
  })

  test('an unchanged list returns the same state', () => {
    const first = trackArrivals(noArrivals, 100, ['a'])

    expect(trackArrivals(first, 100, ['a'])).toBe(first)
  })

  test('a deleted card does not count as arrived', () => {
    const first = trackArrivals(noArrivals, 100, ['a', 'b'])

    expect(trackArrivals(first, 100, ['b'])).toBe(first)
  })
})
