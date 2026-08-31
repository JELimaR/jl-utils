/**
 * Deterministic pseudo-random number generator.
 *
 * This is NOT a cryptographically secure random number generator.
 * It is intended for simulations, procedural generation, reproducible
 * experiments and other situations where deterministic randomness is useful.
 *
 * The same seed always produces the same sequence.
 *
 * Example:
 *
 *   const random = RandomNumberGenerator.makeRandomInt(123);
 *
 *   random(10); // deterministic
 *   random(10); // deterministic
 *   random(10); // deterministic
 *
 * Creating another generator with seed 123 produces exactly the same
 * sequence.
 */
export default class RandomNumberGenerator {

  /**
   * Creates a deterministic integer random-number generator.
   *
   * Each call advances the generator's internal sequence.
   *
   * The returned value is always in the range:
   *
   *   0 <= value < N
   *
   * @param seed Initial seed.
   * @param N Must be a positive integer.
   */
  static makeRandomInt(seed: number): (N: number) => number {
    // The counter belongs to this particular generator.
    // Therefore two generators created with the same seed evolve
    // independently while producing the same sequence.
    let i = 0;
    return (N: number): number => {
      // N defines the size of the output range.
      // A value of zero or a negative value would make the modulo
      // operation invalid for our intended API.
      if (!Number.isInteger(N) || N <= 0) {
        throw new Error('N must be a positive integer');
      }
      i++;
      /*
       * hashInt() produces a deterministic unsigned 32-bit integer.
       *
       * Adding i means that consecutive calls use different inputs:
       *
       *   seed + 1
       *   seed + 2
       *   seed + 3
       *   ...
       *
       * The modulo operation maps the result into [0, N).
       */
      return hashInt(seed + i) % N;
    };
  }


  /**
   * Creates a deterministic floating-point random-number generator.
   *
   * The returned values are in the range:
   *
   *   0 <= value < 1
   *
   * The sequence is completely determined by the seed.
   *
   * This is useful when an API expects the same kind of values normally
   * produced by Math.random(), but reproducibility is required.
   */
  static makeRandomFloat(seed: number): () => number {
    /*
     * Reuse the integer generator instead of maintaining a second
     * pseudo-random algorithm.
     *
     * divisor is a power of two so that the generated value has a
     * fixed, deterministic resolution.
     */
    const randInt = RandomNumberGenerator.makeRandomInt(seed);
    const divisor = 0x10000000;

    return (): number => {
      return randInt(divisor) / divisor;
    };
  }

  /*
   * Internal generator used to create new seeds.
   *
   * It is initialized once when the class is loaded.
   *
   * It is deliberately not exposed directly. Consumers should use
   * nextSeed() instead.
   */
  private static _seeder = RandomNumberGenerator.makeRandomInt(Number.MAX_SAFE_INTEGER);

  /**
   * Reinitializes the internal seed generator.
   *
   * Calling setSeeder() with the same seed produces the same sequence
   * of values from nextSeed().
   */
  static setSeeder(seed: number): void {
    this._seeder = this.makeRandomInt(seed);
  }

  /**
   * Returns the next deterministic seed from the internal seed generator.
   *
   * Every call advances the internal sequence.
   *
   * Calling:
   *
   *   setSeeder(123);
   *
   * and then repeatedly calling nextSeed() will always produce the same
   * sequence of seeds.
   */
  static nextSeed(): number {
    return this._seeder(Number.MAX_SAFE_INTEGER);
  }
}

/**
 * Hashes a number into an unsigned 32-bit integer.
 *
 * This is the mixing function used by RandomNumberGenerator.
 *
 * It is intentionally deterministic and has no external state:
 * the same input always produces the same output.
 *
 * The bitwise operations in JavaScript operate on signed 32-bit integers.
 * The final `>>> 0` converts the result to an unsigned 32-bit integer,
 * giving a value in the range:
 *
 *   0 <= result <= 4,294,967,295
 *
 * This function is NOT intended for cryptographic purposes.
 */
function hashInt(x: number): number {
  // Convert the input to a signed 32-bit integer.
  x |= 0;

  // Bit-mixing operations.
  //
  // The sequence of shifts, XORs and subtractions spreads the influence
  // of the input bits across the resulting 32-bit value.

  x -= x << 6;
  x ^= x >>> 17;

  x -= x << 9;
  x ^= x << 4;

  x -= x << 3;
  x ^= x << 10;

  x ^= x >>> 15;

  // Convert the signed 32-bit result to an unsigned 32-bit integer.
  return x >>> 0;
}