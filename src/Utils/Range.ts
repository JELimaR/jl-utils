import { checkedRandom } from './checkedRandom';

/**
 * Small numeric helpers for working with ranges and normalized values.
 *
 * Every method is a pure static function. Bounds are validated: passing
 * `min > max` (or a degenerate range where a division by its width would be
 * needed) throws instead of silently returning a meaningless value.
 *
 * Example:
 *
 *   Range.clamp(1.3, 0, 1);            // 1
 *   Range.lerp(0, 100, 0.35);          // 35
 *   Range.normalize(35, 0, 100);       // 0.35
 *   Range.map(0.5, 0, 1, 20, 80);      // 50
 *   Range.randomInt(1, 6, source.next) // 1..6, both inclusive
 */
export default class Range {

	private constructor() { /* static-only class */ }

	/**
	 * Restricts `value` to [min, max].
	 *
	 * @throws Error if min > max or any argument is NaN.
	 */
	static clamp(value: number, min: number, max: number): number {
		assertNumber(value, 'value');
		assertBounds(min, max);
		return Math.min(max, Math.max(min, value));
	}

	/**
	 * Linear interpolation between `a` and `b`.
	 *
	 *   t = 0 → a
	 *   t = 1 → b
	 *
	 * `t` is NOT clamped: values outside [0, 1] extrapolate.
	 */
	static lerp(a: number, b: number, t: number): number {
		return a + (b - a) * t;
	}

	/**
	 * Inverse of `denormalize`: position of `value` inside [min, max], as a
	 * proportion. 0 at `min`, 1 at `max`. Not clamped.
	 *
	 * @throws Error if min >= max.
	 */
	static normalize(value: number, min: number, max: number): number {
		assertNumber(value, 'value');
		assertBounds(min, max, true);
		return (value - min) / (max - min);
	}

	/**
	 * Inverse of `normalize`: the value at proportion `t` of [min, max].
	 * Not clamped.
	 *
	 * @throws Error if min > max.
	 */
	static denormalize(t: number, min: number, max: number): number {
		assertNumber(t, 't');
		assertBounds(min, max);
		return Range.lerp(min, max, t);
	}

	/**
	 * Maps `value` from [inMin, inMax] to [outMin, outMax], linearly.
	 * Not clamped. The output range may be reversed (outMin > outMax).
	 *
	 * @throws Error if inMin >= inMax.
	 */
	static map(value: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
		return Range.lerp(outMin, outMax, Range.normalize(value, inMin, inMax));
	}

	/**
	 * Random integer in [min, max], BOTH ends inclusive (like a die: 1..6).
	 * Consumes exactly one value from `randFunction`.
	 *
	 * @param randFunction Function returning values in [0, 1). Defaults to Math.random.
	 * @throws Error if min or max are not integers, if min > max, or if
	 *   randFunction returns a value outside [0, 1).
	 */
	static randomInt(min: number, max: number, randFunction: () => number = Math.random): number {
		if (!Number.isInteger(min) || !Number.isInteger(max)) {
			throw new Error(`randomInt bounds must be integers (got ${min}, ${max})`);
		}
		assertBounds(min, max);
		return min + Math.floor(checkedRandom(randFunction) * (max - min + 1));
	}

	/**
	 * Random number in [min, max). Consumes exactly one value from `randFunction`.
	 *
	 * @param randFunction Function returning values in [0, 1). Defaults to Math.random.
	 * @throws Error if min > max, or if randFunction returns a value outside [0, 1).
	 */
	static randomFloat(min: number, max: number, randFunction: () => number = Math.random): number {
		assertBounds(min, max);
		return Range.lerp(min, max, checkedRandom(randFunction));
	}
}

function assertNumber(x: number, name: string): void {
	if (Number.isNaN(x)) throw new Error(`${name} must be a number (got NaN)`);
}

function assertBounds(min: number, max: number, strict = false): void {
	if (Number.isNaN(min) || Number.isNaN(max)) {
		throw new Error(`range bounds must be numbers (got ${min}, ${max})`);
	}
	if (strict ? !(min < max) : !(min <= max)) {
		throw new Error(`invalid range: min (${min}) must be ${strict ? '<' : '<='} max (${max})`);
	}
}

