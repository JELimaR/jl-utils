/**
 * Generic tree structure.
 *
 * Each node must have a unique `id` within its siblings.
 *
 * A Tree object represents one node and its complete subtree.
 *
 * The tree preserves insertion order when iterating over children.
 */

type I = number | string;


/**
 * Minimum interface required for tree nodes.
 *
 * `id` is used to identify the node and its position among siblings.
 */
interface INodeWithID {
	readonly id: I
}

/**
 * Recursive representation of a tree containing the original nodes.
 */
export interface ITreeRoots<T> {
	root: T,
	children: ITreeRoots<T>[];
}

/**
 * Recursive representation of a tree containing only node IDs.
 */
export interface ITreeIds {
	root: I,
	children: ITreeIds[];
}

export default class Tree<T extends INodeWithID> {

	/**
	 * Node represented by this Tree object.
	 */
	private _root: T;

	/**
	 * Parent tree.
	 *
	 * The root node has no parent.
	 */
	private _father: Tree<T> | undefined = undefined;

	/**
	 * Child trees indexed by node ID.
	 *
	 * Map guarantees that a node ID can occur only once among
	 * the direct children of a node.
	 */
	private _children: Map<I, Tree<T>> = new Map<I, Tree<T>>();

	/**
	 * Creates a tree containing the given node as its root.
	 */
	constructor(t: T) {
		this._root = t;
	}

	/**
	 * Sets the parent of this tree.
	 *
	 * Private because parent relationships are managed internally
	 * by addChild().
	 */
	private setFather(father?: Tree<T>): void {
		this._father = father;
	}

	/**
	 * Returns the node represented by this tree.
	 */
	get root(): T {
		return this._root;
	}

	/**
	 * Returns the direct child nodes.
	 *
	 * A new array is returned, so modifying the result does not
	 * modify the tree structure.
	 */
	get children(): T[] {
		return Array.from(this._children.values())
			.map(tree => tree.root);
	}

	/**
	 * Returns the direct child trees.
	 *
	 * Each returned Tree contains the corresponding child and
	 * its complete subtree.
	 */
	get childrenTrees(): Tree<T>[] {
		return Array.from(this._children.values());
	}

	/**
	 * Returns the parent Tree.
	 *
	 * Returns undefined for the root of the complete tree.
	 */
	get fatherTree(): Tree<T> | undefined {
		return this._father;
	}

	/**
	 * Returns the parent node.
	 *
	 * Returns undefined for the root of the complete tree.
	 */
	get father(): T | undefined {
		return this._father?.root;
	}

	/**
	 * Returns all ancestors of this node.
	 *
	 * The result starts with the root ancestor and ends with
	 * the immediate parent.
	 *
	 * Example:
	 *
	 *   root → A → B → C
	 *
	 *   C.ancestors = [root, A, B]
	 */
	get ancestors(): T[] {
		if (this._father === undefined) {
			return [];
		}

		return [
			...this._father.ancestors,
			this._father.root
		];
	}

	/**
	 * Returns the nodes that share the same parent as this node.
	 *
	 * The current node is excluded from the result.
	 *
	 * Returns an empty array for the root node.
	 */
	get brothers(): T[] {
		if (this._father === undefined) {
			return [];
		}

		return this._father.children
			.filter(node => node.id !== this._root.id);
	}

	/**
	 * Returns a recursive representation containing only node IDs.
	 *
	 * The returned object is a snapshot of the current tree state.
	 */
	getTreeIds(): ITreeIds {
		return {
			root: this._root.id,
			children: this.childrenTrees.map(
				tree => tree.getTreeIds()
			)
		};
	}

	/**
	 * Returns a recursive representation containing the original nodes.
	 *
	 * The returned structure is a snapshot of the current tree structure.
	 * The node objects themselves are not cloned.
	 */
	getTreeRoots(): ITreeRoots<T> {
		return {
			root: this._root,
			children: this.childrenTrees.map(
				tree => tree.getTreeRoots()
			)
		};
	}

	/**
	 * Adds a new direct child to this node.
	 *
	 * The child becomes associated with this Tree as its parent.
	 *
	 * Node IDs must be unique among direct children.
	 *
	 * @throws Error if the node attempts to become its own child.
	 * @throws Error if another direct child already has the same ID.
	 */
	addChild(n: T): Tree<T> {

		if (n.id === this._root.id) {
			throw new Error(
				`Node cannot be its own child: ${n.id}`
			);
		}

		if (this._children.has(n.id)) {
			throw new Error(
				`A child with id ${n.id} already exists`
			);
		}

		const tree = new Tree<T>(n);

		tree.setFather(this);
		this._children.set(n.id, tree);

		return tree;
	}

	/**
	 * Removes a direct child by ID.
	 *
	 * Returns the removed node, or undefined if no child with
	 * that ID exists.
	 *
	 * Removing a child removes its complete subtree from this tree.
	 * The removed Tree itself is no longer reachable from its parent.
	 */
	removeChild(id: I): T | undefined {

		const tree = this._children.get(id);

		if (tree === undefined) {
			return undefined;
		}

		this._children.delete(id);

		return tree.root;
	}

	/**
	 * Searches recursively for a subtree whose root has the given ID.
	 *
	 * The search includes the current node.
	 *
	 * Returns undefined when no matching node exists in this subtree.
	 */
	getSubTreeById(id: I): Tree<T> | undefined {

		if (this._root.id === id) {
			return this;
		}

		for (const child of this._children.values()) {

			const tree = child.getSubTreeById(id);

			if (tree !== undefined) {
				return tree;
			}
		}

		return undefined;
	}

	/**
	 * Searches recursively for a node by ID.
	 *
	 * This is equivalent to getSubTreeById(id)?.root.
	 */
	getRootById(id: I): T | undefined {
		return this.getSubTreeById(id)?.root;
	}

	/**
	 * Traverses this tree recursively in depth-first, pre-order.
	 *
	 * The callback receives:
	 *
	 *   t    → current node
	 *   i    → current node ID
	 *   tree → Tree object representing the current subtree
	 *
	 * Example:
	 *
	 *   root
	 *   ├── A
	 *   │   └── C
	 *   └── B
	 *
	 * Traversal order:
	 *
	 *   root → A → C → B
	 */
	forEach(
		callback: (t: T, i: I, tree: Tree<T>) => void
	): void {

		callback(
			this._root,
			this._root.id,
			this
		);

		for (const child of this._children.values()) {
			child.forEach(callback);
		}
	}
}