import { describe, test, expect } from 'vitest'
import { createRandomSource, gaussian, hashSeed } from '../Utils/RandomSource'
import CollectionsUtilsFunctions from '../Utils/CollectionsUtilsFunctions'


function take(next: () => number, n: number): number[] {
  return Array.from({ length: n }, () => next())
}


describe('createRandomSource', () => {

  test('same seed ⇒ same sequence; different seed ⇒ different sequence', () => {
    expect(take(createRandomSource(42).next, 20)).toEqual(take(createRandomSource(42).next, 20))
    expect(take(createRandomSource(42).next, 20)).not.toEqual(take(createRandomSource(43).next, 20))
  })

  test('accepts strings and non-integer numbers as seeds', () => {
    expect(take(createRandomSource('world').next, 5)).toEqual(take(createRandomSource('world').next, 5))
    expect(take(createRandomSource(3.25).next, 5)).toEqual(take(createRandomSource(3.25).next, 5))
    expect(createRandomSource(3.25).seed).not.toBe(createRandomSource(3).seed)
  })

  test('produces values in [0, 1) with a reasonable mean', () => {
    const values = take(createRandomSource(7).next, 10000)
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true)
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    expect(mean).toBeGreaterThan(0.48)
    expect(mean).toBeLessThan(0.52)
  })

  test('next is bound (can be passed on its own)', () => {
    const { next } = createRandomSource(1)
    expect(() => next()).not.toThrow()
  })

  test('works as randFunction for CollectionsUtilsFunctions', () => {
    const cuf = CollectionsUtilsFunctions.getInstance()
    const array = [1, 2, 3, 4, 5, 6, 7, 8]
    const a = cuf.shuffled({ array, randFunction: createRandomSource(5).next })
    const b = cuf.shuffled({ array, randFunction: createRandomSource(5).next })
    expect(a).toEqual(b)
  })

  test('rejects non-finite seeds', () => {
    expect(() => createRandomSource(NaN)).toThrow()
    expect(() => createRandomSource(Infinity)).toThrow()
  })

  /*
   * Stored simulations depend on these exact values. If this test fails,
   * the generator changed and every seed now produces a different history:
   * that is a breaking change (major version).
   */
  test('reference values (stability contract)', () => {
    const r = createRandomSource(42)
    expect(r.seed).toBe(686566589)
    expect(take(r.next, 3)).toEqual([0.1135629778727889, 0.1923972088843584, 0.5514567221980542])
    const child = createRandomSource(42).fork('season-2026').fork('match-17')
    expect(child.seed).toBe(1874461575)
    expect(take(child.next, 2)).toEqual([0.7326665087603033, 0.5775034558027983])
  })

})


describe('fork', () => {

  test('is deterministic by key', () => {
    const a = createRandomSource(1).fork('tournament').fork('draw')
    const b = createRandomSource(1).fork('tournament').fork('draw')
    expect(take(a.next, 10)).toEqual(take(b.next, 10))
  })

  test('does not depend on how much the parent has consumed', () => {
    const fresh = createRandomSource(1)
    const used = createRandomSource(1)
    take(used.next, 1000)
    expect(take(fresh.fork('x').next, 10)).toEqual(take(used.fork('x').next, 10))
  })

  test('does not depend on the order in which children are derived', () => {
    const r1 = createRandomSource(9)
    const a1 = take(r1.fork('a').next, 5)
    const b1 = take(r1.fork('b').next, 5)
    const r2 = createRandomSource(9)
    const b2 = take(r2.fork('b').next, 5)
    const a2 = take(r2.fork('a').next, 5)
    expect(a1).toEqual(a2)
    expect(b1).toEqual(b2)
  })

  test('different keys give different sequences, also different from the parent', () => {
    const r = createRandomSource(3)
    const a = take(r.fork('a').next, 10)
    const b = take(r.fork('b').next, 10)
    expect(a).not.toEqual(b)
    expect(a).not.toEqual(take(createRandomSource(3).next, 10))
  })

  test('numeric keys are equivalent to their string form', () => {
    const r = createRandomSource(3)
    expect(r.fork(1).seed).toBe(r.fork('1').seed)
  })

})


describe('hashSeed', () => {

  test('returns stable unsigned 32-bit integers', () => {
    const h = hashSeed('abc')
    expect(h).toBe(482950588)
    expect(Number.isInteger(h)).toBe(true)
    expect(h).toBeGreaterThanOrEqual(0)
    expect(h).toBeLessThan(2 ** 32)
  })

})


describe('gaussian', () => {

  test('is reproducible with a seeded source and consumes two values', () => {
    const a = createRandomSource(10)
    const b = createRandomSource(10)
    expect(gaussian(a.next)).toBe(gaussian(b.next))
    // both consumed exactly 2 values
    expect(a.next()).toBe(b.next())
    const c = createRandomSource(10)
    take(c.next, 2)
    expect(createRandomSource(10).next()).not.toBe(c.next())
  })

  test('has mean ≈ 0 and standard deviation ≈ 1', () => {
    const r = createRandomSource(11)
    const xs = Array.from({ length: 20000 }, () => gaussian(r.next))
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length
    const sd = Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length)
    expect(Math.abs(mean)).toBeLessThan(0.03)
    expect(Math.abs(sd - 1)).toBeLessThan(0.03)
  })

  test('skips u = 0 (log(0) would be -Infinity)', () => {
    const values = [0, 0.5, 0.25]
    let i = 0
    const x = gaussian(() => values[i++])
    expect(Number.isFinite(x)).toBe(true)
    expect(i).toBe(3)
  })

})
