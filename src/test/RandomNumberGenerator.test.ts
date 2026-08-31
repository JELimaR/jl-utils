import { describe, test, expect } from 'vitest'
import RandomNumberGenerator from '../Utils/RandomNumberGenerator'


describe('RandomNumberGenerator', () => {

	describe('makeRandomInt', () => {

		test('returns deterministic values for the same seed', () => {
			const rng1 = RandomNumberGenerator.makeRandomInt(12345)
			const rng2 = RandomNumberGenerator.makeRandomInt(12345)

			const values1 = [
				rng1(1000),
				rng1(1000),
				rng1(1000),
				rng1(1000),
				rng1(1000)
			]

			const values2 = [
				rng2(1000),
				rng2(1000),
				rng2(1000),
				rng2(1000),
				rng2(1000)
			]

			expect(values1).toEqual(values2)
		})


		test('produces a sequence rather than the same value repeatedly', () => {
			const rng = RandomNumberGenerator.makeRandomInt(12345)

			const values = [
				rng(1000),
				rng(1000),
				rng(1000),
				rng(1000),
				rng(1000)
			]

			expect(new Set(values).size).toBeGreaterThan(1)
		})


		test('returns values between 0 and N - 1', () => {
			const rng = RandomNumberGenerator.makeRandomInt(12345)
			const N = 100

			for (let i = 0; i < 1000; i++) {
				const value = rng(N)

				expect(value).toBeGreaterThanOrEqual(0)
				expect(value).toBeLessThan(N)
			}
		})


		test('works with N = 1', () => {
			const rng = RandomNumberGenerator.makeRandomInt(12345)

			for (let i = 0; i < 100; i++) {
				expect(rng(1)).toBe(0)
			}
		})


		test('different seeds produce different sequences', () => {
			const rng1 = RandomNumberGenerator.makeRandomInt(12345)
			const rng2 = RandomNumberGenerator.makeRandomInt(54321)

			const values1 = [
				rng1(1000),
				rng1(1000),
				rng1(1000),
				rng1(1000),
				rng1(1000)
			]

			const values2 = [
				rng2(1000),
				rng2(1000),
				rng2(1000),
				rng2(1000),
				rng2(1000)
			]

			expect(values1).not.toEqual(values2)
		})


		test('changing N changes the output range', () => {
			const rng = RandomNumberGenerator.makeRandomInt(12345)

			for (let i = 0; i < 1000; i++) {
				const value = rng(10)

				expect(value).toBeGreaterThanOrEqual(0)
				expect(value).toBeLessThan(10)
			}
		})

	})


	describe('makeRandomFloat', () => {

		test('returns deterministic values for the same seed', () => {
			const rng1 = RandomNumberGenerator.makeRandomFloat(12345)
			const rng2 = RandomNumberGenerator.makeRandomFloat(12345)

			const values1 = [
				rng1(),
				rng1(),
				rng1(),
				rng1(),
				rng1()
			]

			const values2 = [
				rng2(),
				rng2(),
				rng2(),
				rng2(),
				rng2()
			]

			expect(values1).toEqual(values2)
		})


		test('returns values between 0 and 1', () => {
			const rng = RandomNumberGenerator.makeRandomFloat(12345)

			for (let i = 0; i < 1000; i++) {
				const value = rng()

				expect(value).toBeGreaterThanOrEqual(0)
				expect(value).toBeLessThan(1)
			}
		})


		test('produces different values over multiple calls', () => {
			const rng = RandomNumberGenerator.makeRandomFloat(12345)

			const values = [
				rng(),
				rng(),
				rng(),
				rng(),
				rng()
			]

			expect(new Set(values).size).toBeGreaterThan(1)
		})


		test('different seeds produce different sequences', () => {
			const rng1 = RandomNumberGenerator.makeRandomFloat(12345)
			const rng2 = RandomNumberGenerator.makeRandomFloat(54321)

			const values1 = [
				rng1(),
				rng1(),
				rng1(),
				rng1(),
				rng1()
			]

			const values2 = [
				rng2(),
				rng2(),
				rng2(),
				rng2(),
				rng2()
			]

			expect(values1).not.toEqual(values2)
		})

	})


	describe('setSeeder', () => {

		test('sets the seed generator deterministically', () => {
			RandomNumberGenerator.setSeeder(12345)

			const seed1 = RandomNumberGenerator.nextSeed()
			const seed2 = RandomNumberGenerator.nextSeed()

			RandomNumberGenerator.setSeeder(12345)

			const seed3 = RandomNumberGenerator.nextSeed()
			const seed4 = RandomNumberGenerator.nextSeed()

			expect(seed3).toBe(seed1)
			expect(seed4).toBe(seed2)
		})


		test('successive seed calls produce a sequence', () => {
			RandomNumberGenerator.setSeeder(12345)

			const seeds = [
				RandomNumberGenerator.nextSeed(),
				RandomNumberGenerator.nextSeed(),
				RandomNumberGenerator.nextSeed(),
				RandomNumberGenerator.nextSeed(),
				RandomNumberGenerator.nextSeed()
			]

			expect(new Set(seeds).size).toBeGreaterThan(1)
		})


		test('different seeder values produce different sequences', () => {
			RandomNumberGenerator.setSeeder(12345)

			const seeds1 = [
				RandomNumberGenerator.nextSeed(),
				RandomNumberGenerator.nextSeed(),
				RandomNumberGenerator.nextSeed()
			]

			RandomNumberGenerator.setSeeder(54321)

			const seeds2 = [
				RandomNumberGenerator.nextSeed(),
				RandomNumberGenerator.nextSeed(),
				RandomNumberGenerator.nextSeed()
			]

			expect(seeds1).not.toEqual(seeds2)
		})

	})


	describe('seed', () => {

		test('returns a number', () => {
			RandomNumberGenerator.setSeeder(12345)

			expect(typeof RandomNumberGenerator.nextSeed()).toBe('number')
		})


		test('returns a non-negative integer', () => {
			RandomNumberGenerator.setSeeder(12345)

			const seed = RandomNumberGenerator.nextSeed();

			expect(Number.isInteger(seed)).toBe(true)
			expect(seed).toBeGreaterThanOrEqual(0)
		})

	})

})
