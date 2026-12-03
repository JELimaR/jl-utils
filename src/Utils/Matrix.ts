import Vector from './Vector';

/**
 * Immutable matrix of numbers (rows × columns).
 *
 * Every operation returns a new Matrix; the original is never modified.
 *
 *   const m = new Matrix([
 *     [1, 2],
 *     [3, 4],
 *   ]);
 *   m.multiply(Matrix.identity(2)).transpose().determinant();
 *   m.multiplyVector(Vector.of(1, 1));   // Vector(3, 7)
 *
 * Operations require compatible dimensions and throw otherwise.
 */
export default class Matrix {

	private readonly _m: number[][];

	/**
	 * @param rows Rows of the matrix. The arrays are copied.
	 * @throws Error if there are no rows or columns, if the rows have
	 *   different lengths, or if a value is not finite.
	 */
	constructor(rows: ReadonlyArray<ReadonlyArray<number>>) {
		if (rows.length === 0 || rows[0].length === 0) {
			throw new Error('a matrix needs at least one row and one column');
		}
		const cols = rows[0].length;
		for (const row of rows) {
			if (row.length !== cols) throw new Error('all rows must have the same length');
			for (const x of row) {
				if (!Number.isFinite(x)) throw new Error(`matrix values must be finite (got ${x})`);
			}
		}
		this._m = rows.map((row) => [...row]);
	}

	/** Identity matrix of size n × n. */
	static identity(n: number): Matrix {
		assertSize(n, 'n');
		return new Matrix(Array.from({ length: n }, (_, i) =>
			Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
	}

	/** Matrix of zeros of size rows × cols. */
	static zeros(rows: number, cols: number): Matrix {
		assertSize(rows, 'rows');
		assertSize(cols, 'cols');
		return new Matrix(Array.from({ length: rows }, () => new Array(cols).fill(0)));
	}

	/** Matrix whose rows are the given vectors (all of the same dimension). */
	static fromRowVectors(rows: ReadonlyArray<Vector>): Matrix {
		return new Matrix(rows.map((v) => v.toArray()));
	}

	/** Number of rows. */
	get rows(): number {
		return this._m.length;
	}

	/** Number of columns. */
	get cols(): number {
		return this._m[0].length;
	}

	/** Whether rows === cols. */
	get isSquare(): boolean {
		return this.rows === this.cols;
	}

	/**
	 * Value at row `i`, column `j` (both 0-based).
	 *
	 * @throws Error if out of range.
	 */
	get(i: number, j: number): number {
		this.assertRow(i);
		this.assertCol(j);
		return this._m[i][j];
	}

	/** Row `i` as a Vector. */
	row(i: number): Vector {
		this.assertRow(i);
		return new Vector(this._m[i]);
	}

	/** Column `j` as a Vector. */
	column(j: number): Vector {
		this.assertCol(j);
		return new Vector(this._m.map((row) => row[j]));
	}

	/** Copy of the values, as an array of rows. */
	toArray(): number[][] {
		return this._m.map((row) => [...row]);
	}

	add(other: Matrix): Matrix {
		this.assertSameSize(other);
		return new Matrix(this._m.map((row, i) => row.map((x, j) => x + other._m[i][j])));
	}

	sub(other: Matrix): Matrix {
		this.assertSameSize(other);
		return new Matrix(this._m.map((row, i) => row.map((x, j) => x - other._m[i][j])));
	}

	scale(k: number): Matrix {
		return new Matrix(this._m.map((row) => row.map((x) => x * k)));
	}

	transpose(): Matrix {
		return new Matrix(Array.from({ length: this.cols }, (_, j) => this._m.map((row) => row[j])));
	}

	/**
	 * Matrix product `this × other`.
	 *
	 * @throws Error if this.cols !== other.rows.
	 */
	multiply(other: Matrix): Matrix {
		if (this.cols !== other.rows) {
			throw new Error(`cannot multiply ${this.rows}×${this.cols} by ${other.rows}×${other.cols}`);
		}
		const result = Array.from({ length: this.rows }, () => new Array(other.cols).fill(0));
		for (let i = 0; i < this.rows; i++) {
			for (let k = 0; k < this.cols; k++) {
				const a = this._m[i][k];
				if (a === 0) continue;
				for (let j = 0; j < other.cols; j++) result[i][j] += a * other._m[k][j];
			}
		}
		return new Matrix(result);
	}

	/**
	 * Product `this × v`, with `v` as a column vector.
	 *
	 * @throws Error if this.cols !== v.dimension.
	 */
	multiplyVector(v: Vector): Vector {
		if (this.cols !== v.dimension) {
			throw new Error(`cannot multiply ${this.rows}×${this.cols} by a vector of dimension ${v.dimension}`);
		}
		const c = v.toArray();
		return new Vector(this._m.map((row) => row.reduce((s, x, j) => s + x * c[j], 0)));
	}

	/**
	 * Determinant (Gaussian elimination with partial pivoting).
	 *
	 * @throws Error if the matrix is not square.
	 */
	determinant(): number {
		this.assertSquare('determinant');
		const n = this.rows;
		const a = this.toArray();
		let det = 1;
		for (let col = 0; col < n; col++) {
			const p = pivotRow(a, col, col);
			if (a[p][col] === 0) return 0;
			if (p !== col) {
				[a[p], a[col]] = [a[col], a[p]];
				det = -det;
			}
			det *= a[col][col];
			for (let r = col + 1; r < n; r++) {
				const f = a[r][col] / a[col][col];
				for (let c = col; c < n; c++) a[r][c] -= f * a[col][c];
			}
		}
		return det;
	}

	/**
	 * Inverse matrix (Gauss–Jordan with partial pivoting).
	 *
	 * @param epsilon Pivots with an absolute value <= epsilon are treated as
	 *   0. Default: 1e-12.
	 * @throws Error if the matrix is not square or is singular.
	 */
	inverse(epsilon = 1e-12): Matrix {
		this.assertSquare('inverse');
		const n = this.rows;
		const a = this.toArray();
		const inv = Matrix.identity(n).toArray();
		for (let col = 0; col < n; col++) {
			const p = pivotRow(a, col, col);
			if (Math.abs(a[p][col]) <= epsilon) throw new Error('the matrix is singular');
			[a[p], a[col]] = [a[col], a[p]];
			[inv[p], inv[col]] = [inv[col], inv[p]];
			const d = a[col][col];
			for (let c = 0; c < n; c++) {
				a[col][c] /= d;
				inv[col][c] /= d;
			}
			for (let r = 0; r < n; r++) {
				if (r === col) continue;
				const f = a[r][col];
				if (f === 0) continue;
				for (let c = 0; c < n; c++) {
					a[r][c] -= f * a[col][c];
					inv[r][c] -= f * inv[col][c];
				}
			}
		}
		return new Matrix(inv);
	}

	/**
	 * Whether both matrices have the same size and every pair of values
	 * differs by at most `epsilon`.
	 */
	equals(other: Matrix, epsilon = 0): boolean {
		if (this.rows !== other.rows || this.cols !== other.cols) return false;
		return this._m.every((row, i) => row.every((x, j) => Math.abs(x - other._m[i][j]) <= epsilon));
	}

	toString(): string {
		return `Matrix(${this._m.map((row) => `[${row.join(', ')}]`).join(', ')})`;
	}

	private assertRow(i: number): void {
		if (!Number.isInteger(i) || i < 0 || i >= this.rows) {
			throw new Error(`row ${i} out of range (rows: ${this.rows})`);
		}
	}

	private assertCol(j: number): void {
		if (!Number.isInteger(j) || j < 0 || j >= this.cols) {
			throw new Error(`column ${j} out of range (cols: ${this.cols})`);
		}
	}

	private assertSameSize(other: Matrix): void {
		if (this.rows !== other.rows || this.cols !== other.cols) {
			throw new Error(`size mismatch: ${this.rows}×${this.cols} vs ${other.rows}×${other.cols}`);
		}
	}

	private assertSquare(op: string): void {
		if (!this.isSquare) throw new Error(`${op} requires a square matrix (got ${this.rows}×${this.cols})`);
	}
}

function assertSize(n: number, name: string): void {
	if (!Number.isInteger(n) || n < 1) throw new Error(`${name} must be a positive integer (got ${n})`);
}

/** Row (from `start` down) with the largest absolute value in column `col`. */
function pivotRow(a: number[][], col: number, start: number): number {
	let best = start;
	for (let r = start + 1; r < a.length; r++) {
		if (Math.abs(a[r][col]) > Math.abs(a[best][col])) best = r;
	}
	return best;
}
