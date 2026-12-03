/**
 * Immutable n-dimensional vector of numbers.
 *
 * Every operation returns a new Vector; the original is never modified.
 *
 *   const a = Vector.of(1, 2, 3);
 *   const b = new Vector([4, 5, 6]);
 *   a.add(b).scale(0.5).norm();
 *
 * Operations between two vectors require the same dimension and throw
 * otherwise.
 */
export default class Vector {

	private readonly _c: number[];

	/**
	 * @param components Components of the vector. The array is copied.
	 * @throws Error if it is empty or contains a non-finite number.
	 */
	constructor(components: ReadonlyArray<number>) {
		if (components.length === 0) throw new Error('a vector needs at least one component');
		for (const x of components) {
			if (!Number.isFinite(x)) throw new Error(`vector components must be finite (got ${x})`);
		}
		this._c = [...components];
	}

	/** Vector from its components: `Vector.of(1, 2, 3)`. */
	static of(...components: number[]): Vector {
		return new Vector(components);
	}

	/** Vector of `dimension` zeros. */
	static zeros(dimension: number): Vector {
		if (!Number.isInteger(dimension) || dimension < 1) {
			throw new Error(`dimension must be a positive integer (got ${dimension})`);
		}
		return new Vector(new Array(dimension).fill(0));
	}

	/** Number of components. */
	get dimension(): number {
		return this._c.length;
	}

	/**
	 * Component `i` (0-based).
	 *
	 * @throws Error if `i` is out of range.
	 */
	get(i: number): number {
		if (!Number.isInteger(i) || i < 0 || i >= this._c.length) {
			throw new Error(`index ${i} out of range for dimension ${this._c.length}`);
		}
		return this._c[i];
	}

	/** Copy of the components. */
	toArray(): number[] {
		return [...this._c];
	}

	add(other: Vector): Vector {
		this.assertSameDimension(other);
		return new Vector(this._c.map((x, i) => x + other._c[i]));
	}

	sub(other: Vector): Vector {
		this.assertSameDimension(other);
		return new Vector(this._c.map((x, i) => x - other._c[i]));
	}

	scale(k: number): Vector {
		return new Vector(this._c.map((x) => x * k));
	}

	/** Dot product. */
	dot(other: Vector): number {
		this.assertSameDimension(other);
		let s = 0;
		for (let i = 0; i < this._c.length; i++) s += this._c[i] * other._c[i];
		return s;
	}

	/** Euclidean length. */
	norm(): number {
		return Math.sqrt(this.dot(this));
	}

	/**
	 * Vector with the same direction and length 1.
	 *
	 * @throws Error for the zero vector.
	 */
	normalize(): Vector {
		const n = this.norm();
		if (n === 0) throw new Error('cannot normalize the zero vector');
		return this.scale(1 / n);
	}

	/** Euclidean distance to another vector. */
	distance(other: Vector): number {
		return this.sub(other).norm();
	}

	/**
	 * Angle to another vector, in radians, in [0, π].
	 *
	 * @throws Error if either vector is the zero vector.
	 */
	angle(other: Vector): number {
		const d = this.norm() * other.norm();
		if (d === 0) throw new Error('the angle with the zero vector is undefined');
		// Clamp: rounding can push the cosine slightly outside [-1, 1].
		return Math.acos(Math.max(-1, Math.min(1, this.dot(other) / d)));
	}

	/**
	 * Cross product. Only defined for 3-dimensional vectors.
	 *
	 * @throws Error if either vector is not 3-dimensional.
	 */
	cross(other: Vector): Vector {
		if (this.dimension !== 3 || other.dimension !== 3) {
			throw new Error('cross product is only defined for 3-dimensional vectors');
		}
		const [a1, a2, a3] = this._c;
		const [b1, b2, b3] = other._c;
		return new Vector([a2 * b3 - a3 * b2, a3 * b1 - a1 * b3, a1 * b2 - a2 * b1]);
	}

	/**
	 * Linear interpolation: `t = 0` gives this vector, `t = 1` gives `other`.
	 */
	lerp(other: Vector, t: number): Vector {
		this.assertSameDimension(other);
		return new Vector(this._c.map((x, i) => x + (other._c[i] - x) * t));
	}

	/**
	 * Whether both vectors have the same dimension and every pair of
	 * components differs by at most `epsilon`.
	 */
	equals(other: Vector, epsilon = 0): boolean {
		if (this.dimension !== other.dimension) return false;
		return this._c.every((x, i) => Math.abs(x - other._c[i]) <= epsilon);
	}

	toString(): string {
		return `Vector(${this._c.join(', ')})`;
	}

	private assertSameDimension(other: Vector): void {
		if (this.dimension !== other.dimension) {
			throw new Error(`dimension mismatch: ${this.dimension} vs ${other.dimension}`);
		}
	}
}
