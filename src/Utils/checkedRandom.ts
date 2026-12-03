/**
 * Internal helper (not exported from the package).
 *
 * Calls `randFunction` once and checks the `Math.random()` contract that every
 * random-dependent function of this library relies on: a finite value in [0, 1).
 *
 * @throws Error if the value is outside [0, 1) or not finite.
 */
export function checkedRandom(randFunction: () => number): number {
	const r = randFunction();
	if (!Number.isFinite(r) || r < 0 || r >= 1) {
		throw new Error(`randFunction must return a number in [0, 1) (got ${r})`);
	}
	return r;
}
