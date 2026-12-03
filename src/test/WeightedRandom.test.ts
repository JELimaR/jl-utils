import { describe, test, expect } from 'vitest'
import WeightedRandom from '../Utils/WeightedRandom'
import { createRandomSource } from '../Utils/RandomSource'


describe('WeightedRandom', () => {

  describe('chooseIndex', () => {

    test('maps the random value onto cumulative weights', () => {
      const weights = [10, 30, 60]
      expect(WeightedRandom.chooseIndex(weights, () => 0)).toBe(0)
      expect(WeightedRandom.chooseIndex(weights, () => 0.099)).toBe(0)
      expect(WeightedRandom.chooseIndex(weights, () => 0.1)).toBe(1)
      expect(WeightedRandom.chooseIndex(weights, () => 0.399)).toBe(1)
      expect(WeightedRandom.chooseIndex(weights, () => 0.4)).toBe(2)
      expect(WeightedRandom.chooseIndex(weights, () => 0.9999999)).toBe(2)
    })

    test('never picks an item with weight 0', () => {
      expect(WeightedRandom.chooseIndex([0, 1, 0], () => 0)).toBe(1)
      expect(WeightedRandom.chooseIndex([0, 1, 0], () => 0.9999999)).toBe(1)
      expect(WeightedRandom.chooseIndex([1, 0], () => 0.9999999)).toBe(0)
    })

    test('frequencies follow the weights', () => {
      const r = createRandomSource(4)
      const counts = [0, 0, 0]
      const n = 30000
      for (let i = 0; i < n; i++) counts[WeightedRandom.chooseIndex([10, 30, 60], r.next)]++
      expect(counts[0] / n).toBeCloseTo(0.1, 1)
      expect(counts[1] / n).toBeCloseTo(0.3, 1)
      expect(counts[2] / n).toBeCloseTo(0.6, 1)
    })

    test('consumes exactly one random value per choice', () => {
      let calls = 0
      WeightedRandom.chooseIndex([1, 2, 3], () => { calls++; return 0.5 })
      expect(calls).toBe(1)
    })

    test('rejects invalid input', () => {
      expect(() => WeightedRandom.chooseIndex([])).toThrow()
      expect(() => WeightedRandom.chooseIndex([0, 0])).toThrow()
      expect(() => WeightedRandom.chooseIndex([1, -1])).toThrow()
      expect(() => WeightedRandom.chooseIndex([1, NaN])).toThrow()
      expect(() => WeightedRandom.chooseIndex([1, Infinity])).toThrow()
      expect(() => WeightedRandom.chooseIndex([1, 2], () => 1)).toThrow()
    })

  })


  describe('choose', () => {

    test('with { value, weight } entries', () => {
      const entries = [
        { value: 'A', weight: 10 },
        { value: 'B', weight: 30 },
        { value: 'C', weight: 60 },
      ]
      expect(WeightedRandom.choose(entries, () => 0.05)).toBe('A')
      expect(WeightedRandom.choose(entries, () => 0.2)).toBe('B')
      expect(WeightedRandom.choose(entries, () => 0.7)).toBe('C')
    })

    test('with { items, weight } and a weight function', () => {
      const items = [
        { name: 'x', probability: 0.2 },
        { name: 'y', probability: 0.8 },
      ]
      const pick = (r: number) => WeightedRandom.choose({
        items,
        weight: (item) => item.probability,
        randFunction: () => r,
      })
      expect(pick(0.1).name).toBe('x')
      expect(pick(0.5).name).toBe('y')
    })

    test('the weight function receives the index', () => {
      const items = ['a', 'b', 'c']
      expect(WeightedRandom.choose({ items, weight: (_, i) => (i === 2 ? 1 : 0) })).toBe('c')
    })

    test('is reproducible with a seeded source', () => {
      const entries = [{ value: 1, weight: 1 }, { value: 2, weight: 2 }, { value: 3, weight: 3 }]
      const a = createRandomSource(8)
      const b = createRandomSource(8)
      expect(Array.from({ length: 20 }, () => WeightedRandom.choose(entries, a.next)))
        .toEqual(Array.from({ length: 20 }, () => WeightedRandom.choose(entries, b.next)))
    })

    test('rejects empty input', () => {
      expect(() => WeightedRandom.choose([])).toThrow()
      expect(() => WeightedRandom.choose({ items: [], weight: () => 1 })).toThrow()
    })

  })

})
