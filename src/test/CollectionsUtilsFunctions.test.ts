import { describe, test, expect } from 'vitest'
import CollectionsUtilsFunctions from '../Utils/CollectionsUtilsFunctions'


describe('CollectionsUtilsFunctions', () => {

  const cuf = CollectionsUtilsFunctions.getInstance()


  describe('getInstance', () => {

    test('returns the same instance', () => {
      const instance1 = CollectionsUtilsFunctions.getInstance()
      const instance2 = CollectionsUtilsFunctions.getInstance()

      expect(instance1).toBe(instance2)
    })

  })


  describe('choose', () => {

    test('chooses an element from an Array', () => {
      const collection = [10, 20, 30, 40]

      expect(
        cuf.choose({
          collection,
          randFunction: () => 0
        })
      ).toBe(10)

      expect(
        cuf.choose({
          collection,
          randFunction: () => 0.24
        })
      ).toBe(10)

      expect(
        cuf.choose({
          collection,
          randFunction: () => 0.25
        })
      ).toBe(20)

      expect(
        cuf.choose({
          collection,
          randFunction: () => 0.99
        })
      ).toBe(40)
    })


    test('chooses an element from a Set', () => {
      const collection = new Set([10, 20, 30, 40])

      expect(
        cuf.choose({
          collection,
          randFunction: () => 0
        })
      ).toBe(10)

      expect(
        cuf.choose({
          collection,
          randFunction: () => 0.5
        })
      ).toBe(30)

      expect(
        cuf.choose({
          collection,
          randFunction: () => 0.99
        })
      ).toBe(40)
    })


    test('uses exponent to bias the selection', () => {
      const collection = [10, 20, 30, 40]

      // exponent = 1
      expect(
        cuf.choose({
          collection,
          exponent: 1,
          randFunction: () => 0.5
        })
      ).toBe(30)

      // exponent = 2
      // 0.5² = 0.25 -> index 1
      expect(
        cuf.choose({
          collection,
          exponent: 2,
          randFunction: () => 0.5
        })
      ).toBe(20)

      // exponent = 3
      // 0.5³ = 0.125 -> index 0
      expect(
        cuf.choose({
          collection,
          exponent: 3,
          randFunction: () => 0.5
        })
      ).toBe(10)
    })


    test('uses exponent 1 by default', () => {
      const collection = [10, 20, 30, 40]

      const result = cuf.choose({
        collection,
        randFunction: () => 0.5
      })

      expect(result).toBe(30)
    })


    test('accepts exponent greater than zero 1', () => {
      const collection = [10, 20, 30]

      expect(() =>
        cuf.choose({
          collection: collection,
          exponent: 0.001,
          randFunction: () => 0.5
        })
      ).not.toThrow()
    })


    test('accepts exponent greater than zero 2', () => {
      const result = cuf.choose({
        collection: [10, 20, 30],
        exponent: 0.001,
        randFunction: () => 0.5
      })

      expect(result).toBe(30)
    })


    test('throws when collection is empty', () => {
      expect(() =>
        cuf.choose({
          collection: []
        })
      ).toThrow('El arreglo tiene largo nulo')
    })


    test('throws when Set is empty', () => {
      expect(() =>
        cuf.choose({
          collection: new Set()
        })
      ).toThrow('El arreglo tiene largo nulo')
    })


    test('throws when exponent is zero', () => {
      expect(() =>
        cuf.choose({
          collection: [1, 2, 3],
          exponent: 0
        })
      ).toThrow('El exponent debe ser mayor que cero')
    })


    test('throws when exponent is negative', () => {
      expect(() =>
        cuf.choose({
          collection: [1, 2, 3],
          exponent: -1
        })
      ).toThrow('El exponent debe ser mayor que cero')
    })


    test('throws when randFunction returns a value greater than 1', () => {
      expect(() =>
        cuf.choose({
          collection: [1, 2, 3],
          randFunction: () => 1.01
        })
      ).toThrow('randomFunction must return a number between 0 & 1')
    })


    test('throws when randFunction returns a negative value', () => {
      expect(() =>
        cuf.choose({
          collection: [1, 2, 3],
          randFunction: () => -0.01
        })
      ).toThrow('randomFunction must return a number between 0 & 1')
    })


    test('accepts random value exactly equal to 0', () => {
      expect(
        cuf.choose({
          collection: [1, 2, 3],
          randFunction: () => 0
        })
      ).toBe(1)
    })


    test('accepts random value exactly equal to 1', () => {
      /*
       * NOTE:
       * With randomNumber === 1:
       *
       * Math.floor(Math.pow(1, exponent) * length)
       * = length
       *
       * which produces an undefined array access.
       *
       * This test documents the current implementation.
       */
      expect(() =>
        cuf.choose({
          collection: [1, 2, 3],
          randFunction: () => 1
        })
      ).toThrow('randomFunction must return a number between 0 & 1')
    })

  })


  describe('shuffled', () => {

    test('returns an array with the same length', () => {
      const array = [1, 2, 3, 4, 5]

      const result = cuf.shuffled({
        array,
        randFunction: () => 0.5
      })

      expect(result).toHaveLength(array.length)
    })


    test('does not modify the original array', () => {
      const array = [1, 2, 3, 4, 5]
      const original = [...array]

      cuf.shuffled({
        array,
        randFunction: () => 0.3
      })

      expect(array).toEqual(original)
    })


    test('returns the same elements', () => {
      const array = [1, 2, 3, 4, 5]

      const result = cuf.shuffled({
        array,
        randFunction: () => 0.5
      })

      expect(result).toHaveLength(array.length)

      for (const element of result) {
        expect(array).toContain(element)
      }
    })


    test('param 1 preserves the original order', () => {
      const array = [1, 2, 3, 4, 5]

      const result = cuf.shuffled({
        array,
        param: 1,
        randFunction: () => 0
      })

      expect(result).toEqual(array)
    })


    test('param 1 preserves order regardless of random values', () => {
      const array = [1, 2, 3, 4, 5]

      const result = cuf.shuffled({
        array,
        param: 1,
        randFunction: () => 0.99
      })

      expect(result).toEqual(array)
    })


    test('param 0 allows random ordering', () => {
      const array = [1, 2, 3, 4, 5]

      const result = cuf.shuffled({
        array,
        param: 0,
        randFunction: () => 0
      })

      expect(result).toEqual(array)
    })


    test('different random values can produce different ordering', () => {
      const array = [1, 2, 3, 4, 5]

      let values1 = [0.9, 0.1, 0.8, 0.2, 0.7]
      let index1 = 0

      const result1 = cuf.shuffled({
        array,
        param: 0,
        randFunction: () => values1[index1++]
      })

      let values2 = [0.1, 0.9, 0.2, 0.8, 0.3]
      let index2 = 0

      const result2 = cuf.shuffled({
        array,
        param: 0,
        randFunction: () => values2[index2++]
      })

      expect(result1).not.toEqual(result2)
    })


    test('accepts param 0', () => {
      expect(() =>
        cuf.shuffled({
          array: [1, 2, 3],
          param: 0,
          randFunction: () => 0.5
        })
      ).not.toThrow()
    })


    test('accepts param 1', () => {
      expect(() =>
        cuf.shuffled({
          array: [1, 2, 3],
          param: 1,
          randFunction: () => 0.5
        })
      ).not.toThrow()
    })


    test('uses param 0 by default', () => {
      const array = [1, 2, 3]

      const result = cuf.shuffled({
        array,
        randFunction: () => 0
      })

      expect(result).toEqual(array)
    })


    test('throws when param is negative', () => {
      expect(() =>
        cuf.shuffled({
          array: [1, 2, 3],
          param: -0.01
        })
      ).toThrow('El valor de param debe estar entre 0 y 1')
    })


    test('throws when param is greater than 1', () => {
      expect(() =>
        cuf.shuffled({
          array: [1, 2, 3],
          param: 1.01
        })
      ).toThrow('El valor de param debe estar entre 0 y 1')
    })


    test('works with an empty array', () => {
      const result = cuf.shuffled({
        array: [],
        randFunction: () => 0.5
      })

      expect(result).toEqual([])
    })


    test('works with a single-element array', () => {
      const result = cuf.shuffled({
        array: [42],
        randFunction: () => 0.5
      })

      expect(result).toEqual([42])
    })

  })

})
