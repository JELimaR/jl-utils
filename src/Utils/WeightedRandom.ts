import { checkedRandom } from './checkedRandom';

/**
 * A value together with its (relative) weight.
 */
export interface IWeightedEntry<T> {
	value: T;
	/** Relative weight, finite and >= 0. Weights do not need to add up to 1. */
	weight: number;
}

/**
 * Parameters for the `{ items, weight }` form of `WeightedRandom.choose`.
 */
export interface IWeightedChooseEntry<T> {
	/** Items to choose from. */
	items: ReadonlyArray<T>;
	/** Weight of each item (finite and >= 0). */
	weight: (item: T, index: number) => number;
	/**
	 * Random function returning a value in [0, 1).
	 * Defaults to Math.random.
	 */
	randFunction?: () => number;
}

/**
 * Weighted random choices.
 *
 * The probability of picking an item is its weight divided by the total
 * weight. Items with weight 0 are never picked.
 *
 * Every choice consumes exactly ONE value from `randFunction`, so the
 * results are reproducible with a seeded source:
 *
 *   const random = createRandomSource(123);
 *
 *   WeightedRandom.choose([
 *     { value: 'A', weight: 10 },
 *     { value: 'B', weight: 30 },
 *     { value: 'C', weight: 60 },
 *   ], random.next);
 *
 *   WeightedRandom.choose({
 *     items,
 *     weight: (item) => item.probability,
 *     randFunction: random.next,
 *   });
 */
export default class WeightedRandom {

	private constructor() { /* static-only class */ }

	/**
	 * Index chosen with probability `weights[i] / sum(weights)`.
	 *
	 * @param randFunction Function returning values in [0, 1). Defaults to Math.random.
	 * @throws Error if `weights` is empty, if a weight is negative or not
	 *   finite, if all weights are 0, or if randFunction returns a value
	 *   outside [0, 1).
	 */
	static chooseIndex(weights: ReadonlyArray<number>, randFunction: () => number = Math.random): number {
		if (weights.length === 0) throw new Error('cannot choose from an empty collection');
		let total = 0;
		for (let i = 0; i < weights.length; i++) {
			const w = weights[i];
			if (!Number.isFinite(w) || w < 0) {
				throw new Error(`weights must be finite and >= 0 (got ${w} at index ${i})`);
			}
			total += w;
		}
		if (!(total > 0)) throw new Error('at least one weight must be > 0');

		let x = checkedRandom(randFunction) * total;
		let last = -1;
		for (let i = 0; i < weights.length; i++) {
			if (weights[i] === 0) continue;
			last = i;
			x -= weights[i];
			if (x < 0) return i;
		}
		// Only reachable through floating-point rounding (x ends at ~0):
		// the last item with a positive weight is the right answer.
		return last;
	}

	/**
	 * Chooses one value from `{ value, weight }` entries.
	 *
	 * @param randFunction Function returning values in [0, 1). Defaults to Math.random.
	 * @throws Error under the same conditions as `chooseIndex`.
	 */
	static choose<T>(entries: ReadonlyArray<IWeightedEntry<T>>, randFunction?: () => number): T;
	/**
	 * Chooses one item, with the weight given by `entry.weight(item, index)`.
	 *
	 * @throws Error under the same conditions as `chooseIndex`.
	 */
	static choose<T>(entry: IWeightedChooseEntry<T>): T;
	static choose<T>(
		arg: ReadonlyArray<IWeightedEntry<T>> | IWeightedChooseEntry<T>,
		randFunction?: () => number,
	): T {
		if (isEntryArray(arg)) {
			const i = WeightedRandom.chooseIndex(arg.map((e) => e.weight), randFunction);
			return arg[i].value;
		}
		const weights = arg.items.map((item, index) => arg.weight(item, index));
		return arg.items[WeightedRandom.chooseIndex(weights, arg.randFunction)];
	}
}

function isEntryArray<T>(
	arg: ReadonlyArray<IWeightedEntry<T>> | IWeightedChooseEntry<T>,
): arg is ReadonlyArray<IWeightedEntry<T>> {
	return Array.isArray(arg);
}
