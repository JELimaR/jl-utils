/**
 * Reproducible random sources that can be DERIVED BY KEY.
 *
 * Problem it solves: with a single global sequence, any new call to the
 * random generator (one more draw, one more match...) shifts everything that
 * comes after it, so the outcome depends on the ORDER in which things are
 * simulated. That makes it impossible to simulate lazily, or to simulate only
 * part of a world.
 *
 * Solution: every random process (season, tournament, stage, draw, match...)
 * gets its own source, derived from its parent's with a stable key:
 *
 *     const world = createRandomSource(1234);
 *     const season = world.fork('season-2026');
 *     const draw = season.fork('cup').fork('stage-1').fork('draw');
 *     const match = season.fork('league').fork('match-17');
 *
 * `fork(key)` depends ONLY on the parent's seed and on the key, never on how
 * many numbers the parent has already produced. Same seed + same keys ⇒ same
 * history, regardless of the order or how many times each part is observed.
 *
 * `next` follows the `Math.random()` contract (values in [0, 1)), so it can be
 * passed as `randFunction` to the rest of this library:
 *
 *     CollectionsUtilsFunctions.getInstance().shuffled({ array, randFunction: draw.next });
 *     WeightedRandom.choose(entries, match.next);
 *
 * Generator: mulberry32 (32 bits, fast, good enough for simulation).
 * NOT cryptographically secure.
 *
 * Stability: the sequences produced for a given seed and key path are part of
 * this module's contract. Changing the algorithm would change every stored
 * simulation, so it must only happen in a major version.
 */
export interface IRandomSource {
	/** Seed (unsigned 32-bit integer) of this source. */
	readonly seed: number;
	/**
	 * Next number in [0, 1). It is an already-bound function, so it can be
	 * passed around on its own (e.g. `shuffled({ randFunction: source.next })`).
	 */
	readonly next: () => number;
	/** Deterministic, independent child source identified by `key`. */
	fork(key: string | number): IRandomSource;
}

/** 32-bit hash of a string (FNV-1a + murmur3 final mix). */
export function hashSeed(value: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < value.length; i++) {
		h ^= value.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	h ^= h >>> 16;
	h = Math.imul(h, 0x85ebca6b);
	h ^= h >>> 13;
	h = Math.imul(h, 0xc2b2ae35);
	h ^= h >>> 16;
	return h >>> 0;
}

function mulberry32(seed: number): () => number {
	let a = seed | 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function sourceFromUint32(seed: number): IRandomSource {
	return {
		seed,
		next: mulberry32(seed),
		fork: (key: string | number) => sourceFromUint32(hashSeed(`${seed}/${key}`)),
	};
}

/**
 * Creates a source from a seed. Numbers and strings are normalized with a
 * hash, so any value (even `Date.now()` or an id) can be used as a seed.
 *
 * @throws Error if `seed` is a non-finite number (NaN, ±Infinity).
 */
export function createRandomSource(seed: number | string): IRandomSource {
	if (typeof seed === 'number' && !Number.isFinite(seed)) {
		throw new Error(`random seed must be finite (got ${seed})`);
	}
	return sourceFromUint32(hashSeed(String(seed)));
}

/**
 * Standard normal sample, N(0, 1), using the Box–Muller transform.
 *
 * Consumes exactly two values from `randFunction` (more only in the
 * practically impossible case that the first one is exactly 0).
 *
 * @param randFunction Function returning values in [0, 1). Defaults to Math.random.
 */
export function gaussian(randFunction: () => number = Math.random): number {
	let u = 0;
	while (u === 0) u = randFunction();
	const v = randFunction();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
