import { describe, expect, it } from 'vitest'
import { all, catalog, categories, getAlgorithm, sourceUrl } from '../src/core/catalog'
import { fragment, readSession } from '../src/core/session'
import { indices, type Point } from '../src/core/model'
import { transform } from '../src/algorithms/fourier'

function run(id: string, data?: string, start?: number, goal?: number) {
  const a = getAlgorithm(id)
  expect(a.id).toBe(id)
  return a.run({ data: data ?? a.input.sample, start, goal })
}

describe('catalog contract', () => {
  it('keeps category defaults discoverable and identifiers unique', () => {
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length)
    for (const c of categories) expect(catalog(c.id).some((a) => a.id === c.first)).toBe(true)
  })
  it.each(all)('$id has replayable snapshots, working examples and a quiz', (a) => {
    expect(a.id).toMatch(/^[a-z0-9-]+$/)
    expect(sourceUrl(a)).toContain('/src/algorithms/' + a.category + '/')
    expect(a.quiz.choices[a.quiz.correct]).toBeTruthy()
    for (const data of [a.input.sample, a.input.random()]) {
      const result = a.run({ data })
      expect(result.steps.length).toBeGreaterThan(1)
      expect(a.run({ data })).toEqual(result)
      const code = a.code.split('\n')
      for (const s of result.steps) {
        expect(code[s.line - 1]?.trim()).toBeTruthy()
        expect(s.note).not.toMatch(/undefined|NaN/)
        expect(s.table.length).toBeGreaterThan(0)
      }
    }
  })
})

describe('comparison sorts', () => {
  it.each(catalog('sort'))('$title handles duplicates, signed values, extremes and order', (a) => {
    const samples = [
      [1, 1, 1],
      [-99, 0, 99],
      [5, 4, 3, 2, 1],
      indices(16).map((i) => ((i * 37) % 11) - 5),
    ]
    for (const nums of samples) {
      const { steps, answer } = a.run({ data: nums.join(',') })
      expect(answer).toEqual([...nums].sort((a, b) => a - b))
      const first = steps[0].scene
      if (first.kind !== 'bars') throw Error('expected bars')
      expect(first.values).toEqual(nums)
      expect(steps.at(-1)!.scene).toMatchObject({ values: answer })
    }
  })
})
describe('dynamic programming', () => {
  it('computes a strictly increasing subsequence that need not end at n', () => {
    expect(run('lis', '1 2 2 3 -1').answer).toBe(3)
    expect(run('lis', '3 3 3').answer).toBe(1)
  })
  it('supports Chinese and disjoint strings in LCS', () => {
    expect(run('lcs').answer).toBe(4)
    expect(run('lcs', '算法可视化\n算法动画').answer).toBe(2)
    expect(run('lcs', 'ABC\nxyz').answer).toBe(0)
  })
  it('takes each item at most once, including excess capacity', () => {
    expect(run('knapsack', '6\n2 3').answer).toBe(3)
    expect(run('knapsack', '1\n2 5').answer).toBe(0)
    expect(run('knapsack').answer).toBe(12)
  })
})
describe('graph algorithms', () => {
  it('settles shortest paths and keeps earlier snapshots unchanged', () => {
    const { answer, steps } = run('dijkstra')
    expect(answer).toEqual({ dist: [0, 2, 3, 5, 6, 7, 9], path: [0, 1, 2, 3, 4, 5, 6] })
    expect(steps[0].scene).toMatchObject({
      settled: [],
      distances: [0, Infinity, Infinity, Infinity, Infinity, Infinity, Infinity],
    })
  })
  it('handles unreachable goals, a zero edge and identical endpoints', () => {
    expect(run('dijkstra', 'A B 0\nC D 1').answer).toEqual({
      dist: [0, 0, Infinity, Infinity],
      path: [],
    })
    expect(run('dijkstra', 'A B 0\nB C 1', 2, 2).answer).toEqual({ dist: [1, 1, 0], path: [2] })
    expect(run('kruskal', 'A B 0\nC D 1').answer).toBe(1)
  })
  it('BFS and DFS differ on a branch, neither repeats a vertex on cycles', () => {
    const data = 'A B\nA C\nB D\nD E\nE B\nF G'
    expect(run('bfs', data).answer).toEqual([0, 1, 2, 3, 4])
    expect(run('dfs', data).answer).toEqual([0, 1, 3, 4, 2])
  })
  it('Kruskal picks the cheapest acyclic connections', () => {
    expect(run('kruskal').answer).toBe(9)
    expect(run('kruskal', 'A B 8\nB C 3\nA C 1').answer).toBe(4)
  })
  it('Dijkstra agrees with an independent Floyd–Warshall reference for every starting point', () => {
    const edges = ['A B 4', 'B C 2', 'C D 0', 'A C 7', 'B D 8', 'D E 3', 'E F 1', 'E G 9', 'F H 2']
    const d = indices(8).map((i) => indices(8).map((j) => (i === j ? 0 : Infinity)))
    for (const edge of edges) {
      const [a, b, w] = edge.split(' '),
        u = a.charCodeAt(0) - 65,
        v = b.charCodeAt(0) - 65
      d[u][v] = d[v][u] = Number(w)
    }
    for (const k of indices(8))
      for (const i of indices(8))
        for (const j of indices(8)) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j])
    d.forEach((dist, start) =>
      expect(run('dijkstra', edges.join('\n'), start).answer).toMatchObject({ dist }),
    )
  })
})

describe('Fourier transforms', () => {
  it.each(['0 0', '1 1 1 1', '0 1 2 -1 3 0 4 2', '3 -6 9 0'])(
    'FFT agrees with direct DFT and round trips %s',
    (data) => {
      const result = run('fft', data).answer as Point[],
        direct = run('dft', data).answer as Point[]
      const inv = transform(result, true)
      result.forEach(([re, im], i) => {
        expect(re).toBeCloseTo(direct[i][0], 9)
        expect(im).toBeCloseTo(direct[i][1], 9)
        expect(inv[i][0]).toBeCloseTo(Number(data.split(' ')[i]), 9)
        expect(inv[i][1]).toBeCloseTo(0, 9)
      })
    },
  )
  it('computes linear convolution without wraparound', () => {
    expect(run('convolution', '1 1\n1 1').answer).toEqual([1, 2, 1])
    expect(run('convolution', '1 0 0 1\n1 0 0 -1').answer).toEqual([1, 0, 0, 0, 0, 0, -1])
  })
})

describe('convex hull', () => {
  it.each(['andrew', 'jarvis'].map(getAlgorithm))('$id removes collinear and interior points', (a) => {
    expect(a.run({ data: '0 0\n1 0\n2 0\n1 1\n2 2\n0 2' }).answer).toEqual([0, 2, 4, 5])
    expect(a.run({ data: '0 5\n0 1\n0 9' }).answer).toEqual([1, 2])
  })
  it('Andrew and Jarvis agree on seeded point clouds', () => {
    for (let n = 0; n < 25; n++) {
      const data = indices(10)
        .map((i) => [i, (i * i * 5 + 31 * i * n + 5) % 23].join(' '))
        .join('\n')
      expect(run('andrew', data).answer).toEqual(run('jarvis', data).answer)
    }
  })
})
describe('input validation and links', () => {
  it.each([
    ['dijkstra', 'A B -1'],
    ['dijkstra', 'A B 3\nB A 4'],
    ['andrew', '1 2\n1 2\n2 3'],
    ['fft', '1 2 3'],
    ['lcs', ' only '],
    ['knapsack', '20\n2 2'],
    ['bubble-sort', '1 NaN 2'],
  ])('rejects invalid %s data', (id, data) => {
    expect(() => getAlgorithm(id).run({ data })).toThrow()
  })
  it('restores graph, endpoints and step and bounds the position', () => {
    const v = { data: 'A B 0\nB C 9', start: 2, goal: 0 }
    const state = readSession(fragment(getAlgorithm('dijkstra'), v, 3))
    expect(state.values).toEqual(v)
    expect(state.index).toBe(3)
    expect(state.steps[3].scene).toMatchObject({ start: 2, goal: 0 })
    expect(readSession('#/fft?step=9999').index).toBe(run('fft').steps.length - 1)
    expect(readSession('#/fft?data=bad').invalid).toBe(true)
    expect(readSession('#/wrong-algorithm').invalid).toBe(true)
  })
})
