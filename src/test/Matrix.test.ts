import { describe, test, expect } from 'vitest'
import Matrix from '../Utils/Matrix'
import Vector from '../Utils/Vector'


describe('Matrix', () => {

  const m = new Matrix([
    [1, 2],
    [3, 4],
  ])

  test('creation and access', () => {
    expect(m.rows).toBe(2)
    expect(m.cols).toBe(2)
    expect(m.isSquare).toBe(true)
    expect(m.get(1, 0)).toBe(3)
    expect(m.row(0).toArray()).toEqual([1, 2])
    expect(m.column(1).toArray()).toEqual([2, 4])
    expect(Matrix.identity(2).toArray()).toEqual([[1, 0], [0, 1]])
    expect(Matrix.zeros(1, 3).toArray()).toEqual([[0, 0, 0]])
    expect(Matrix.fromRowVectors([Vector.of(1, 2), Vector.of(3, 4)]).equals(m)).toBe(true)
  })

  test('rejects invalid input', () => {
    expect(() => new Matrix([])).toThrow()
    expect(() => new Matrix([[]])).toThrow()
    expect(() => new Matrix([[1, 2], [3]])).toThrow()
    expect(() => new Matrix([[1, Infinity]])).toThrow()
    expect(() => m.get(2, 0)).toThrow()
    expect(() => Matrix.identity(0)).toThrow()
  })

  test('is immutable', () => {
    const rows = [[1, 2], [3, 4]]
    const a = new Matrix(rows)
    rows[0][0] = 99
    a.toArray()[0][1] = 99
    expect(a.toArray()).toEqual([[1, 2], [3, 4]])
  })

  test('add, sub, scale, transpose', () => {
    expect(m.add(m).toArray()).toEqual([[2, 4], [6, 8]])
    expect(m.sub(m).toArray()).toEqual([[0, 0], [0, 0]])
    expect(m.scale(10).toArray()).toEqual([[10, 20], [30, 40]])
    expect(new Matrix([[1, 2, 3]]).transpose().toArray()).toEqual([[1], [2], [3]])
    expect(() => m.add(Matrix.zeros(2, 3))).toThrow()
  })

  test('multiply and multiplyVector', () => {
    expect(m.multiply(m).toArray()).toEqual([[7, 10], [15, 22]])
    expect(m.multiply(Matrix.identity(2)).equals(m)).toBe(true)
    const a = new Matrix([[1, 2, 3]])        // 1×3
    const b = new Matrix([[1], [2], [3]])    // 3×1
    expect(a.multiply(b).toArray()).toEqual([[14]])
    expect(b.multiply(a).rows).toBe(3)
    expect(() => a.multiply(a)).toThrow()
    expect(m.multiplyVector(Vector.of(1, 1)).toArray()).toEqual([3, 7])
    expect(() => m.multiplyVector(Vector.of(1, 1, 1))).toThrow()
  })

  test('determinant', () => {
    expect(m.determinant()).toBeCloseTo(-2)
    expect(Matrix.identity(4).determinant()).toBe(1)
    expect(new Matrix([[2, 0, 1], [1, 3, 2], [1, 1, 2]]).determinant()).toBeCloseTo(6)
    expect(new Matrix([[1, 2], [2, 4]]).determinant()).toBeCloseTo(0)
    expect(new Matrix([[0, 1], [1, 0]]).determinant()).toBeCloseTo(-1)
    expect(() => Matrix.zeros(2, 3).determinant()).toThrow()
  })

  test('inverse', () => {
    const inv = m.inverse()
    expect(inv.equals(new Matrix([[-2, 1], [1.5, -0.5]]), 1e-12)).toBe(true)
    expect(m.multiply(inv).equals(Matrix.identity(2), 1e-12)).toBe(true)
    const p = new Matrix([[0, 1, 2], [1, 0, 3], [4, -3, 8]])  // needs pivoting
    expect(p.multiply(p.inverse()).equals(Matrix.identity(3), 1e-12)).toBe(true)
    expect(() => new Matrix([[1, 2], [2, 4]]).inverse()).toThrow()
    expect(() => Matrix.zeros(2, 3).inverse()).toThrow()
  })

})
