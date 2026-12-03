import { describe, test, expect } from 'vitest'
import Range from '../Utils/Range'
import { createRandomSource } from '../Utils/RandomSource'


describe('Range', () => {

  describe('clamp', () => {

    test('restricts to [min, max]', () => {
      expect(Range.clamp(1.3, 0, 1)).toBe(1)
      expect(Range.clamp(-0.2, 0, 1)).toBe(0)
      expect(Range.clamp(0.4, 0, 1)).toBe(0.4)
      expect(Range.clamp(5, 2, 2)).toBe(2)
    })

    test('rejects invalid ranges and NaN', () => {
      expect(() => Range.clamp(0, 1, 0)).toThrow()
      expect(() => Range.clamp(NaN, 0, 1)).toThrow()
      expect(() => Range.clamp(0, NaN, 1)).toThrow()
    })

  })


  describe('lerp / normalize / denormalize / map', () => {

    test('lerp interpolates and extrapolates', () => {
      expect(Range.lerp(0, 100, 0.35)).toBeCloseTo(35)
      expect(Range.lerp(10, 20, 0)).toBe(10)
      expect(Range.lerp(10, 20, 1)).toBe(20)
      expect(Range.lerp(10, 20, 1.5)).toBe(25)
    })

    test('normalize and denormalize are inverses', () => {
      expect(Range.normalize(35, 0, 100)).toBeCloseTo(0.35)
      expect(Range.denormalize(0.35, 0, 100)).toBeCloseTo(35)
      expect(Range.denormalize(Range.normalize(7, -3, 12), -3, 12)).toBeCloseTo(7)
    })

    test('normalize rejects a degenerate range', () => {
      expect(() => Range.normalize(1, 2, 2)).toThrow()
      expect(() => Range.normalize(1, 3, 2)).toThrow()
    })

    test('map converts between ranges (also reversed output)', () => {
      expect(Range.map(0.5, 0, 1, 20, 80)).toBeCloseTo(50)
      expect(Range.map(0, 0, 1, 20, 80)).toBe(20)
      expect(Range.map(0.25, 0, 1, 1, 0)).toBeCloseTo(0.75)
      expect(() => Range.map(0.5, 1, 1, 0, 10)).toThrow()
    })

  })


  describe('randomInt', () => {

    test('covers [min, max] with both ends inclusive', () => {
      const r = createRandomSource(1)
      const seen = new Set<number>()
      for (let i = 0; i < 2000; i++) {
        const v = Range.randomInt(1, 6, r.next)
        expect(Number.isInteger(v)).toBe(true)
        expect(v).toBeGreaterThanOrEqual(1)
        expect(v).toBeLessThanOrEqual(6)
        seen.add(v)
      }
      expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6])
    })

    test('uses the extremes of the random value correctly', () => {
      expect(Range.randomInt(1, 6, () => 0)).toBe(1)
      expect(Range.randomInt(1, 6, () => 0.999999)).toBe(6)
      expect(Range.randomInt(4, 4, () => 0.5)).toBe(4)
    })

    test('is reproducible with a seeded source', () => {
      const a = createRandomSource(2)
      const b = createRandomSource(2)
      expect(Array.from({ length: 10 }, () => Range.randomInt(0, 100, a.next)))
        .toEqual(Array.from({ length: 10 }, () => Range.randomInt(0, 100, b.next)))
    })

    test('rejects invalid arguments', () => {
      expect(() => Range.randomInt(1.5, 3)).toThrow()
      expect(() => Range.randomInt(5, 1)).toThrow()
      expect(() => Range.randomInt(1, 3, () => 1)).toThrow()
      expect(() => Range.randomInt(1, 3, () => -0.1)).toThrow()
    })

  })


  describe('randomFloat', () => {

    test('returns values in [min, max)', () => {
      const r = createRandomSource(3)
      for (let i = 0; i < 1000; i++) {
        const v = Range.randomFloat(-2, 5, r.next)
        expect(v).toBeGreaterThanOrEqual(-2)
        expect(v).toBeLessThan(5)
      }
      expect(Range.randomFloat(-2, 5, () => 0)).toBe(-2)
    })

    test('rejects invalid arguments', () => {
      expect(() => Range.randomFloat(5, 1)).toThrow()
      expect(() => Range.randomFloat(0, 1, () => NaN)).toThrow()
    })

  })

})
