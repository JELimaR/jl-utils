import { describe, test, expect } from 'vitest'
import Graph from '../Utils/Graph'

type N = { id: string }
const n = (id: string): N => ({ id })

function undirected(ids: string[], edges: [string, string, number?][]): Graph<N> {
  const g = new Graph<N>()
  ids.forEach((id) => g.addNode(n(id)))
  edges.forEach(([a, b, w]) => g.addEdge(a, b, w))
  return g
}

function directed(ids: string[], edges: [string, string, number?][]): Graph<N> {
  const g = new Graph<N>({ directed: true })
  ids.forEach((id) => g.addNode(n(id)))
  edges.forEach(([a, b, w]) => g.addEdge(a, b, w))
  return g
}


describe('Graph', () => {

  describe('nodes', () => {

    test('add, get, has, size and insertion order', () => {
      const g = new Graph<N>()
      g.addNode(n('b')).addNode(n('a'))
      expect(g.size).toBe(2)
      expect(g.nodeIds).toEqual(['b', 'a'])
      expect(g.getNode('a')).toEqual({ id: 'a' })
      expect(g.hasNode('c')).toBe(false)
    })

    test('rejects duplicated ids', () => {
      const g = new Graph<N>().addNode(n('a'))
      expect(() => g.addNode(n('a'))).toThrow()
    })

    test('removeNode also removes its edges (both directions)', () => {
      const g = directed(['a', 'b', 'c'], [['a', 'b'], ['b', 'c'], ['c', 'a']])
      expect(g.removeNode('b')).toEqual({ id: 'b' })
      expect(g.hasNode('b')).toBe(false)
      expect(g.neighbors('a')).toEqual([])
      expect(g.inNeighbors('c')).toEqual([])
      expect(g.edges).toEqual([{ from: 'c', to: 'a', weight: 1 }])
      expect(g.removeNode('b')).toBeUndefined()
    })

  })


  describe('edges', () => {

    test('undirected edges go both ways', () => {
      const g = undirected(['a', 'b'], [['a', 'b', 3]])
      expect(g.hasEdge('a', 'b')).toBe(true)
      expect(g.hasEdge('b', 'a')).toBe(true)
      expect(g.getEdgeWeight('b', 'a')).toBe(3)
      expect(g.edges).toEqual([{ from: 'a', to: 'b', weight: 3 }])
      expect(g.removeEdge('b', 'a')).toBe(true)
      expect(g.hasEdge('a', 'b')).toBe(false)
    })

    test('directed edges go one way', () => {
      const g = directed(['a', 'b'], [['a', 'b']])
      expect(g.hasEdge('a', 'b')).toBe(true)
      expect(g.hasEdge('b', 'a')).toBe(false)
      expect(g.neighbors('b')).toEqual([])
      expect(g.inNeighbors('b')).toEqual(['a'])
      expect(g.removeEdge('b', 'a')).toBe(false)
    })

    test('adding an edge again updates its weight', () => {
      const g = undirected(['a', 'b'], [['a', 'b', 1], ['b', 'a', 5]])
      expect(g.edges).toEqual([{ from: 'a', to: 'b', weight: 5 }])
    })

    test('self-loops are allowed and listed once', () => {
      const g = undirected(['a'], [['a', 'a']])
      expect(g.edges).toEqual([{ from: 'a', to: 'a', weight: 1 }])
      expect(g.degree('a')).toBe(1)
      expect(g.removeNode('a')).toEqual({ id: 'a' })
    })

    test('validates nodes and weights', () => {
      const g = undirected(['a'], [])
      expect(() => g.addEdge('a', 'x')).toThrow()
      expect(() => g.addEdge('a', 'a', NaN)).toThrow()
      expect(() => g.neighbors('x')).toThrow()
    })

    test('numeric ids', () => {
      const g = new Graph<{ id: number }>()
      g.addNode({ id: 1 }).addNode({ id: 2 }).addEdge(1, 2)
      expect(g.neighbors(1)).toEqual([2])
    })

  })


  describe('traversals', () => {

    //   a ─ b ─ d
    //   │
    //   c ─ e        f (isolated)
    const g = undirected(['a', 'b', 'c', 'd', 'e', 'f'], [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'e']])

    test('bfs visits by levels, in insertion order', () => {
      expect(g.bfs('a')).toEqual(['a', 'b', 'c', 'd', 'e'])
    })

    test('dfs goes deep first, in insertion order', () => {
      expect(g.dfs('a')).toEqual(['a', 'b', 'd', 'c', 'e'])
    })

    test('dfs works on very deep graphs', () => {
      const ids = Array.from({ length: 50000 }, (_, i) => `n${i}`)
      const chain = undirected(ids, ids.slice(1).map((id, i) => [ids[i], id] as [string, string]))
      expect(chain.dfs('n0').length).toBe(50000)
    })

    test('connectedComponents', () => {
      expect(g.connectedComponents()).toEqual([['a', 'b', 'c', 'd', 'e'], ['f']])
      const d = directed(['a', 'b', 'c'], [['b', 'a']])
      expect(d.connectedComponents()).toEqual([['a', 'b'], ['c']])
    })

  })


  describe('shortestPath', () => {

    test('finds the path with the smallest total weight', () => {
      //  a ─1─ b ─1─ d
      //  └────4──────┘
      const g = undirected(['a', 'b', 'd'], [['a', 'b', 1], ['b', 'd', 1], ['a', 'd', 4]])
      expect(g.shortestPath('a', 'd')).toEqual({ path: ['a', 'b', 'd'], distance: 2 })
      expect(g.shortestPath('a', 'a')).toEqual({ path: ['a'], distance: 0 })
    })

    test('respects direction and reports unreachable nodes', () => {
      const g = directed(['a', 'b', 'c'], [['a', 'b'], ['b', 'c']])
      expect(g.shortestPath('a', 'c')).toEqual({ path: ['a', 'b', 'c'], distance: 2 })
      expect(g.shortestPath('c', 'a')).toBeUndefined()
    })

    test('works on a grid', () => {
      const size = 30
      const id = (x: number, y: number) => `${x},${y}`
      const g = new Graph<N>()
      for (let x = 0; x < size; x++) for (let y = 0; y < size; y++) g.addNode(n(id(x, y)))
      for (let x = 0; x < size; x++) for (let y = 0; y < size; y++) {
        if (x + 1 < size) g.addEdge(id(x, y), id(x + 1, y))
        if (y + 1 < size) g.addEdge(id(x, y), id(x, y + 1))
      }
      const r = g.shortestPath(id(0, 0), id(size - 1, size - 1))!
      expect(r.distance).toBe(2 * (size - 1))
      expect(r.path.length).toBe(2 * (size - 1) + 1)
    })

    test('rejects negative weights', () => {
      const g = directed(['a', 'b'], [['a', 'b', -1]])
      expect(() => g.shortestPath('a', 'b')).toThrow()
    })

  })


  describe('topologicalSort and hasCycle', () => {

    test('orders a DAG, keeping insertion order among free nodes', () => {
      const g = directed(['app', 'core', 'utils', 'calendar'], [
        ['utils', 'core'], ['calendar', 'core'], ['core', 'app'],
      ])
      expect(g.topologicalSort()).toEqual(['utils', 'calendar', 'core', 'app'])
      expect(g.hasCycle()).toBe(false)
    })

    test('detects cycles in directed graphs', () => {
      const g = directed(['a', 'b', 'c'], [['a', 'b'], ['b', 'c'], ['c', 'a']])
      expect(() => g.topologicalSort()).toThrow()
      expect(g.hasCycle()).toBe(true)
    })

    test('topologicalSort requires a directed graph', () => {
      expect(() => undirected(['a'], []).topologicalSort()).toThrow()
    })

    test('detects cycles in undirected graphs', () => {
      expect(undirected(['a', 'b', 'c'], [['a', 'b'], ['b', 'c']]).hasCycle()).toBe(false)
      expect(undirected(['a', 'b', 'c'], [['a', 'b'], ['b', 'c'], ['c', 'a']]).hasCycle()).toBe(true)
      expect(undirected(['a'], [['a', 'a']]).hasCycle()).toBe(true)
      expect(undirected(['a', 'b', 'c', 'd'], [['a', 'b'], ['c', 'd']]).hasCycle()).toBe(false)
    })

  })

})
