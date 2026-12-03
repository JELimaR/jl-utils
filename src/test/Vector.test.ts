import { describe, test, expect } from 'vitest'
import Vector from '../Utils/Vector'


describe('Vector', () => {

  test('creation and access', () => {
    const v = Vector.of(1, 2, 3)
    expect(v.dimension).toBe(3)
    expect(v.get(1)).toBe(2)
    expect(v.toArray()).toEqual([1, 2, 3])
    expect(Vector.zeros(2).toArray()).toEqual([0, 0])
    expect(() => v.get(3)).toThrow()
    expect(() => new Vector([])).toThrow()
    expect(() => Vector.of(1, NaN)).toThrow()
    expect(() => Vector.zeros(0)).toThrow()
  })

  test('is immutable', () => {
    const source = [1, 2]
    const v = new Vector(source)
    source[0] = 99
    v.toArray()[1] = 99
    v.add(Vector.of(1, 1))
    expect(v.toArray()).toEqual([1, 2])
  })

  test('add, sub, scale', () => {
    const a = Vector.of(1, 2)
    const b = Vector.of(3, 5)
    expect(a.add(b).toArray()).toEqual([4, 7])
    expect(b.sub(a).toArray()).toEqual([2, 3])
    expect(a.scale(2).toArray()).toEqual([2, 4])
  })

  test('dot, norm, normalize, distance', () => {
    expect(Vector.of(1, 2, 3).dot(Vector.of(4, 5, 6))).toBe(32)
    expect(Vector.of(3, 4).norm()).toBe(5)
    expect(Vector.of(3, 4).normalize().equals(Vector.of(0.6, 0.8), 1e-12)).toBe(true)
    expect(() => Vector.zeros(2).normalize()).toThrow()
    expect(Vector.of(1, 1).distance(Vector.of(4, 5))).toBe(5)
  })

  test('angle', () => {
    expect(Vector.of(1, 0).angle(Vector.of(0, 2))).toBeCloseTo(Math.PI / 2)
    expect(Vector.of(1, 1).angle(Vector.of(2, 2))).toBeCloseTo(0)
    expect(Vector.of(1, 0).angle(Vector.of(-1, 0))).toBeCloseTo(Math.PI)
    expect(() => Vector.of(1, 0).angle(Vector.zeros(2))).toThrow()
  })

  test('cross (3D only)', () => {
    expect(Vector.of(1, 0, 0).cross(Vector.of(0, 1, 0)).toArray()).toEqual([0, 0, 1])
    expect(() => Vector.of(1, 0).cross(Vector.of(0, 1))).toThrow()
  })

  test('lerp', () => {
    expect(Vector.of(0, 10).lerp(Vector.of(10, 20), 0.5).toArray()).toEqual([5, 15])
  })

  test('equals', () => {
    expect(Vector.of(1, 2).equals(Vector.of(1, 2))).toBe(true)
    expect(Vector.of(1, 2).equals(Vector.of(1, 2.001))).toBe(false)
    expect(Vector.of(1, 2).equals(Vector.of(1, 2.001), 0.01)).toBe(true)
    expect(Vector.of(1, 2).equals(Vector.of(1, 2, 0))).toBe(false)
  })

  test('operations between different dimensions throw', () => {
    expect(() => Vector.of(1, 2).add(Vector.of(1, 2, 3))).toThrow()
    expect(() => Vector.of(1, 2).dot(Vector.of(1))).toThrow()
  })

})
