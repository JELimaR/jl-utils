/**
 * Descriptive statistics over arrays of numbers.
 *
 * Empty input: every method except `sum` throws, instead of returning
 * `NaN`, `0` or `±Infinity`. The mean (or the maximum) of nothing is
 * undefined, and a silent placeholder tends to propagate unnoticed
 * through a simulation. `sum([])` is 0, as usual.
 *
 * None of the methods modify their input.
 */
export default class Statistics {

	private constructor() { /* static-only class */ }

	/** Sum of the values. `sum([]) === 0`. */
	static sum(values: ReadonlyArray<number>): number {
		let s = 0;
		for (const v of values) s += v;
		return s;
	}

	/**
	 * Arithmetic mean.
	 *
	 * @throws Error if `values` is empty.
	 */
	static mean(values: ReadonlyArray<number>): number {
		assertNotEmpty(values, 'mean');
		return Statistics.sum(values) / values.length;
	}

	/**
	 * Weighted mean: `sum(values[i] * weights[i]) / sum(weights)`.
	 *
	 * @throws Error if the arrays are empty or have different lengths, if a
	 *   weight is negative or not finite, or if all weights are 0.
	 */
	static weightedMean(values: ReadonlyArray<number>, weights: ReadonlyArray<number>): number {
		assertNotEmpty(values, 'weightedMean');
		if (values.length !== weights.length) {
			throw new Error(`weightedMean: values and weights must have the same length (${values.length} vs ${weights.length})`);
		}
		let num = 0;
		let den = 0;
		for (let i = 0; i < values.length; i++) {
			const w = weights[i];
			if (!Number.isFinite(w) || w < 0) {
				throw new Error(`weightedMean: weights must be finite and >= 0 (got ${w} at index ${i})`);
			}
			num += values[i] * w;
			den += w;
		}
		if (!(den > 0)) throw new Error('weightedMean: at least one weight must be > 0');
		return num / den;
	}

	/**
	 * Median. With an even number of values, the mean of the two central ones.
	 *
	 * @throws Error if `values` is empty.
	 */
	static median(values: ReadonlyArray<number>): number {
		assertNotEmpty(values, 'median');
		const sorted = [...values].sort((a, b) => a - b);
		const mid = Math.floor(sorted.length / 2);
		return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
	}

	/**
	 * Variance.
	 *
	 * @param sample false (default): population variance (divides by n).
	 *   true: sample variance (divides by n - 1).
	 * @throws Error if `values` is empty, or if `sample` is true and there is
	 *   only one value.
	 */
	static variance(values: ReadonlyArray<number>, sample = false): number {
		assertNotEmpty(values, 'variance');
		if (sample && values.length < 2) {
			throw new Error('variance: the sample variance needs at least 2 values');
		}
		const m = Statistics.mean(values);
		let ss = 0;
		for (const v of values) ss += (v - m) * (v - m);
		return ss / (sample ? values.length - 1 : values.length);
	}

	/**
	 * Standard deviation: square root of `variance(values, sample)`.
	 *
	 * @throws Error under the same conditions as `variance`.
	 */
	static standardDeviation(values: ReadonlyArray<number>, sample = false): number {
		return Math.sqrt(Statistics.variance(values, sample));
	}

	/**
	 * Smallest value. Does not use `Math.min(...values)`, so it works with
	 * arrays of any length.
	 *
	 * @throws Error if `values` is empty.
	 */
	static min(values: ReadonlyArray<number>): number {
		assertNotEmpty(values, 'min');
		let m = values[0];
		for (const v of values) if (v < m) m = v;
		return m;
	}

	/**
	 * Largest value. Does not use `Math.max(...values)`, so it works with
	 * arrays of any length.
	 *
	 * @throws Error if `values` is empty.
	 */
	static max(values: ReadonlyArray<number>): number {
		assertNotEmpty(values, 'max');
		let m = values[0];
		for (const v of values) if (v > m) m = v;
		return m;
	}
}

function assertNotEmpty(values: ReadonlyArray<number>, fn: string): void {
	if (values.length === 0) throw new Error(`${fn}: values must not be empty`);
}
