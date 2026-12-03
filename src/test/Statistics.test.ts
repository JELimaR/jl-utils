import { describe, test, expect } from 'vitest'
import Statistics from '../Utils/Statistics'


describe('Statistics', () => {

  const xs = [2, 4, 4, 4, 5, 5, 7, 9]

  test('sum', () => {
    expect(Statistics.sum(xs)).toBe(40)
    expect(Statistics.sum([])).toBe(0)
  })

  test('mean', () => {
    expect(Statistics.mean(xs)).toBe(5)
    expect(Statistics.mean([3])).toBe(3)
  })

  test('weightedMean', () => {
    expect(Statistics.weightedMean([1, 2, 3], [1, 1, 1])).toBe(2)
    expect(Statistics.weightedMean([10, 20], [3, 1])).toBe(12.5)
    expect(Statistics.weightedMean([10, 20], [0, 1])).toBe(20)
  })

  test('weightedMean rejects invalid weights', () => {
    expect(() => Statistics.weightedMean([1, 2], [1])).toThrow()
    expect(() => Statistics.weightedMean([1, 2], [0, 0])).toThrow()
    expect(() => Statistics.weightedMean([1, 2], [1, -1])).toThrow()
    expect(() => Statistics.weightedMean([], [])).toThrow()
  })

  test('median (odd and even length), without modifying the input', () => {
    const input = [5, 1, 3]
    expect(Statistics.median(input)).toBe(3)
    expect(input).toEqual([5, 1, 3])
    expect(Statistics.median([4, 1, 3, 2])).toBe(2.5)
    expect(Statistics.median([10, 2, 1])).toBe(2) // numeric order, not lexicographic
  })

  test('variance and standardDeviation (population and sample)', () => {
    expect(Statistics.variance(xs)).toBe(4)
    expect(Statistics.standardDeviation(xs)).toBe(2)
    expect(Statistics.variance(xs, true)).toBeCloseTo(32 / 7)
    expect(Statistics.standardDeviation(xs, true)).toBeCloseTo(Math.sqrt(32 / 7))
    expect(Statistics.variance([7])).toBe(0)
    expect(() => Statistics.variance([7], true)).toThrow()
  })

  test('min and max, also with very large arrays', () => {
    expect(Statistics.min(xs)).toBe(2)
    expect(Statistics.max(xs)).toBe(9)
    const big = Array.from({ length: 300000 }, (_, i) => i)
    expect(Statistics.min(big)).toBe(0)
    expect(Statistics.max(big)).toBe(299999)
  })

  test('every method except sum throws on empty input', () => {
    expect(() => Statistics.mean([])).toThrow()
    expect(() => Statistics.median([])).toThrow()
    expect(() => Statistics.variance([])).toThrow()
    expect(() => Statistics.standardDeviation([])).toThrow()
    expect(() => Statistics.min([])).toThrow()
    expect(() => Statistics.max([])).toThrow()
  })

})
