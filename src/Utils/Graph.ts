/**
 * Generic graph: nodes identified by `id` and weighted edges between them.
 *
 * Unlike `Tree`, a node can have any number of connections and cycles are
 * allowed. Useful for networks, relations, dependencies, routes...
 *
 *   const g = new Graph<{ id: string }>();          // undirected
 *   const deps = new Graph<{ id: string }>({ directed: true });
 *
 * - Undirected (default): `addEdge(a, b)` connects a ↔ b.
 * - Directed: `addEdge(a, b)` connects a → b only.
 *
 * Node ids are unique in the graph. There is at most one edge from one node
 * to another (adding it again updates its weight). Self-loops are allowed.
 *
 * Iteration order (nodes, neighbors, traversals) is insertion order, so every
 * result is deterministic.
 */

type I = number | string;

/**
 * Minimum interface required for graph nodes.
 */
interface INodeWithID {
	readonly id: I
}

/**
 * An edge as returned by `Graph.edges`.
 */
export interface IGraphEdge {
	from: I;
	to: I;
	weight: number;
}

/**
 * Result of `Graph.shortestPath`.
 */
export interface IGraphPath {
	/** Node ids from the start to the end node, both included. */
	path: I[];
	/** Sum of the weights of the edges along `path`. */
	distance: number;
}

export interface IGraphOptions {
	/** Whether edges have a direction. Default: false (undirected). */
	directed?: boolean;
}

export default class Graph<T extends INodeWithID> {

	/** Whether edges have a direction. */
	readonly directed: boolean;

	/** Nodes indexed by id. */
	private _nodes: Map<I, T> = new Map();

	/** Outgoing edges: from → (to → weight). */
	private _out: Map<I, Map<I, number>> = new Map();

	/**
	 * Incoming edges: to → (from → weight).
	 * In an undirected graph this is the same Map as `_out`.
	 */
	private _in: Map<I, Map<I, number>>;

	constructor(options: IGraphOptions = {}) {
		this.directed = options.directed ?? false;
		this._in = this.directed ? new Map() : this._out;
	}

	// ---------------------------------------------------------------------
	// Nodes
	// ---------------------------------------------------------------------

	/** Number of nodes. */
	get size(): number {
		return this._nodes.size;
	}

	/** All nodes, in insertion order. A new array is returned. */
	get nodes(): T[] {
		return Array.from(this._nodes.values());
	}

	/** All node ids, in insertion order. A new array is returned. */
	get nodeIds(): I[] {
		return Array.from(this._nodes.keys());
	}

	/**
	 * Adds a node.
	 *
	 * @throws Error if a node with the same id already exists.
	 */
	addNode(node: T): this {
		if (this._nodes.has(node.id)) {
			throw new Error(`A node with id ${node.id} already exists`);
		}
		this._nodes.set(node.id, node);
		this._out.set(node.id, new Map());
		if (this.directed) this._in.set(node.id, new Map());
		return this;
	}

	/**
	 * Removes a node and every edge that touches it.
	 *
	 * Returns the removed node, or undefined if it did not exist.
	 */
	removeNode(id: I): T | undefined {
		const node = this._nodes.get(id);
		if (node === undefined) return undefined;
		for (const to of this._out.get(id)!.keys()) this._in.get(to)!.delete(id);
		for (const from of this._in.get(id)!.keys()) this._out.get(from)!.delete(id);
		this._nodes.delete(id);
		this._out.delete(id);
		this._in.delete(id);
		return node;
	}

	hasNode(id: I): boolean {
		return this._nodes.has(id);
	}

	getNode(id: I): T | undefined {
		return this._nodes.get(id);
	}

	// ---------------------------------------------------------------------
	// Edges
	// ---------------------------------------------------------------------

	/**
	 * Adds an edge (or updates its weight if it already exists).
	 *
	 * @param weight Finite number. Default: 1.
	 * @throws Error if either node does not exist, or the weight is not finite.
	 */
	addEdge(from: I, to: I, weight = 1): this {
		this.assertNode(from);
		this.assertNode(to);
		if (!Number.isFinite(weight)) {
			throw new Error(`edge weight must be finite (got ${weight})`);
		}
		this._out.get(from)!.set(to, weight);
		this._in.get(to)!.set(from, weight);
		return this;
	}

	/**
	 * Removes an edge. In an undirected graph, `removeEdge(a, b)` and
	 * `removeEdge(b, a)` are equivalent.
	 *
	 * Returns whether the edge existed.
	 */
	removeEdge(from: I, to: I): boolean {
		const out = this._out.get(from);
		if (out === undefined || !out.has(to)) return false;
		out.delete(to);
		this._in.get(to)!.delete(from);
		return true;
	}

	/** Whether there is an edge from `from` to `to` (in either direction if undirected). */
	hasEdge(from: I, to: I): boolean {
		return this._out.get(from)?.has(to) ?? false;
	}

	/** Weight of the edge from `from` to `to`, or undefined if there is none. */
	getEdgeWeight(from: I, to: I): number | undefined {
		return this._out.get(from)?.get(to);
	}

	/**
	 * All edges. In an undirected graph each edge appears once, with `from`
	 * being the node that was added to the graph first.
	 */
	get edges(): IGraphEdge[] {
		const result: IGraphEdge[] = [];
		const seen = new Set<I>();
		for (const [from, out] of this._out) {
			for (const [to, weight] of out) {
				if (!this.directed && seen.has(to)) continue;
				result.push({ from, to, weight });
			}
			seen.add(from);
		}
		return result;
	}

	/**
	 * Ids of the nodes reachable through one edge from `id`
	 * (outgoing neighbors in a directed graph).
	 *
	 * @throws Error if the node does not exist.
	 */
	neighbors(id: I): I[] {
		this.assertNode(id);
		return Array.from(this._out.get(id)!.keys());
	}

	/**
	 * Ids of the nodes with an edge towards `id`. In an undirected graph
	 * this is the same as `neighbors(id)`.
	 *
	 * @throws Error if the node does not exist.
	 */
	inNeighbors(id: I): I[] {
		this.assertNode(id);
		return Array.from(this._in.get(id)!.keys());
	}

	/**
	 * Number of edges touching the node (outgoing ones in a directed graph).
	 * A self-loop counts once.
	 *
	 * @throws Error if the node does not exist.
	 */
	degree(id: I): number {
		this.assertNode(id);
		return this._out.get(id)!.size;
	}

	// ---------------------------------------------------------------------
	// Algorithms
	// ---------------------------------------------------------------------

	/**
	 * Breadth-first traversal from `start`. Returns the ids reached, in the
	 * order they were visited (`start` first).
	 *
	 * @throws Error if the node does not exist.
	 */
	bfs(start: I): I[] {
		this.assertNode(start);
		const visited = new Set<I>([start]);
		const order: I[] = [];
		const queue: I[] = [start];
		for (let head = 0; head < queue.length; head++) {
			const id = queue[head];
			order.push(id);
			for (const next of this._out.get(id)!.keys()) {
				if (!visited.has(next)) {
					visited.add(next);
					queue.push(next);
				}
			}
		}
		return order;
	}

	/**
	 * Depth-first (pre-order) traversal from `start`. Returns the ids reached,
	 * in the order they were visited (`start` first). Iterative: works with
	 * graphs of any depth.
	 *
	 * @throws Error if the node does not exist.
	 */
	dfs(start: I): I[] {
		this.assertNode(start);
		const visited = new Set<I>();
		const order: I[] = [];
		const stack: I[] = [start];
		while (stack.length > 0) {
			const id = stack.pop()!;
			if (visited.has(id)) continue;
			visited.add(id);
			order.push(id);
			// Push in reverse so neighbors are visited in insertion order.
			const next = Array.from(this._out.get(id)!.keys());
			for (let i = next.length - 1; i >= 0; i--) {
				if (!visited.has(next[i])) stack.push(next[i]);
			}
		}
		return order;
	}

	/**
	 * Shortest path from `from` to `to` (Dijkstra), using edge weights as
	 * distances.
	 *
	 * Returns undefined if `to` is not reachable from `from`.
	 *
	 * @throws Error if either node does not exist, or if the graph has an
	 *   edge with a negative weight.
	 */
	shortestPath(from: I, to: I): IGraphPath | undefined {
		this.assertNode(from);
		this.assertNode(to);
		for (const out of this._out.values()) {
			for (const w of out.values()) {
				if (w < 0) throw new Error('shortestPath requires non-negative edge weights');
			}
		}

		const dist = new Map<I, number>([[from, 0]]);
		const prev = new Map<I, I>();
		const done = new Set<I>();
		const heap = new MinHeap<I>();
		heap.push(0, from);

		while (heap.size > 0) {
			const { key: d, value: id } = heap.pop()!;
			if (done.has(id)) continue;
			done.add(id);
			if (id === to) break;
			for (const [next, w] of this._out.get(id)!) {
				const nd = d + w;
				if (!done.has(next) && nd < (dist.get(next) ?? Infinity)) {
					dist.set(next, nd);
					prev.set(next, id);
					heap.push(nd, next);
				}
			}
		}

		if (!done.has(to)) return undefined;
		const path: I[] = [to];
		while (path[0] !== from) path.unshift(prev.get(path[0])!);
		return { path, distance: dist.get(to)! };
	}

	/**
	 * Groups of connected nodes. In a directed graph, edge direction is
	 * ignored (weakly connected components).
	 *
	 * Components and the ids inside each one follow insertion order.
	 */
	connectedComponents(): I[][] {
		const visited = new Set<I>();
		const components: I[][] = [];
		for (const start of this._nodes.keys()) {
			if (visited.has(start)) continue;
			const component: I[] = [];
			const queue: I[] = [start];
			visited.add(start);
			for (let head = 0; head < queue.length; head++) {
				const id = queue[head];
				component.push(id);
				const adjacent = this.directed
					? [...this._out.get(id)!.keys(), ...this._in.get(id)!.keys()]
					: this._out.get(id)!.keys();
				for (const next of adjacent) {
					if (!visited.has(next)) {
						visited.add(next);
						queue.push(next);
					}
				}
			}
			components.push(component);
		}
		return components;
	}

	/**
	 * Topological order of a directed acyclic graph: every node comes before
	 * the nodes its edges point to (e.g. a dependency before what depends on
	 * it, if edges go dependency → dependent). Among nodes that are free at
	 * the same time, insertion order is kept (Kahn's algorithm).
	 *
	 * @throws Error if the graph is undirected or has a cycle.
	 */
	topologicalSort(): I[] {
		if (!this.directed) throw new Error('topologicalSort requires a directed graph');
		const pending = new Map<I, number>();
		for (const [id, incoming] of this._in) pending.set(id, incoming.size);
		const ready: I[] = [];
		for (const [id, n] of pending) if (n === 0) ready.push(id);
		const order: I[] = [];
		for (let head = 0; head < ready.length; head++) {
			const id = ready[head];
			order.push(id);
			for (const next of this._out.get(id)!.keys()) {
				const n = pending.get(next)! - 1;
				pending.set(next, n);
				if (n === 0) ready.push(next);
			}
		}
		if (order.length !== this._nodes.size) throw new Error('the graph has a cycle');
		return order;
	}

	/**
	 * Whether the graph has a cycle. In an undirected graph, a single edge
	 * a – b is not a cycle, but a self-loop is.
	 */
	hasCycle(): boolean {
		if (this.directed) {
			try {
				this.topologicalSort();
				return false;
			} catch {
				return true;
			}
		}
		// Undirected: a forest has exactly (nodes - components) edges.
		let edgeCount = 0;
		for (const [id, out] of this._out) {
			if (out.has(id)) return true;
			edgeCount += out.size;
		}
		return edgeCount / 2 > this._nodes.size - this.connectedComponents().length;
	}

	private assertNode(id: I): void {
		if (!this._nodes.has(id)) throw new Error(`node ${id} does not exist`);
	}
}

/** Minimal binary min-heap used by shortestPath. */
class MinHeap<V> {
	private _items: { key: number, value: V }[] = [];

	get size(): number {
		return this._items.length;
	}

	push(key: number, value: V): void {
		const items = this._items;
		items.push({ key, value });
		let i = items.length - 1;
		while (i > 0) {
			const parent = (i - 1) >> 1;
			if (items[parent].key <= items[i].key) break;
			[items[parent], items[i]] = [items[i], items[parent]];
			i = parent;
		}
	}

	pop(): { key: number, value: V } | undefined {
		const items = this._items;
		if (items.length === 0) return undefined;
		const top = items[0];
		const last = items.pop()!;
		if (items.length > 0) {
			items[0] = last;
			let i = 0;
			for (;;) {
				const l = 2 * i + 1;
				const r = l + 1;
				let min = i;
				if (l < items.length && items[l].key < items[min].key) min = l;
				if (r < items.length && items[r].key < items[min].key) min = r;
				if (min === i) break;
				[items[min], items[i]] = [items[i], items[min]];
				i = min;
			}
		}
		return top;
	}
}
