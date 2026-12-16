import { describe, expect, it } from 'vitest'
import { getAlgorithm } from '../src/core/catalog'
import { flowSpec, signedSpec } from '../src/core/directed'
import { indices, letter, type Point, type Graph } from '../src/core/model'
import { intersection } from '../src/core/geometry'
import { fragment, readSession } from '../src/core/session'

function solve(id: string, data?: string, start?: number, goal?: number) {
  const a = getAlgorithm(id)
  if (a.id !== id) throw Error('Missing lesson: ' + id)
  return a.run({ data: data ?? a.input.sample, start, goal })
}
function generator(seed: number) {
  return (max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 2 ** 32) * max)
  }
}
function network(seed: number, signed = false) {
  const pick = generator(seed * 1009),
    n = 3 + pick(5)
  const rows = [`A ${letter(n - 1)} ${pick(4)}`]
  for (let u = 0; u < n; u++)
    for (let v = 0; v < n; v++) {
      if (u === v || (u === 0 && v === n - 1) || pick(10) > 4 || rows.length === 16) continue
      rows.push(`${letter(u)} ${letter(v)} ${pick(13) - (signed ? 5 : 0)}`)
    }
  return { data: rows.join('\n'), start: seed % n, goal: (seed + 1) % n }
}

describe('SPFA', () => {
  it('allows a vertex to reenter the queue and recomputes its descendants', () => {
    const { answer, steps } = solve('spfa')
    expect(answer).toEqual({
      negativeCycle: false,
      dist: [0, -2, 2, 0, -2, 1],
      path: [0, 2, 1, 3, 4, 5],
    })
    expect(steps.filter((s) => s.title === 'B 出队')).toHaveLength(2)
    expect(steps[0].scene).toMatchObject({
      frontier: [0],
      distances: [0, Infinity, Infinity, Infinity, Infinity, Infinity],
    })
    for (const s of steps)
      if (s.scene.kind === 'graph') expect(new Set(s.scene.frontier).size).toBe(s.scene.frontier?.length)
  })
  it('detects reachable negative cycles and terminates even on negative self loops', () => {
    expect(solve('spfa', 'A A -1').answer).toEqual({ negativeCycle: true, cycle: [0, 0], weight: -1 })
    expect(solve('spfa', signedSpec.presets![0].data).answer).toEqual({
      negativeCycle: true,
      cycle: [1, 2, 1],
      weight: -3,
    })
    expect(solve('spfa', signedSpec.presets![1].data).answer).toMatchObject({
      negativeCycle: false,
      dist: [0, 2, Infinity, Infinity, 5],
    })
    expect(solve('spfa', 'A B -2\nB A 2\nC B 3').answer).toMatchObject({
      negativeCycle: false,
      path: [],
    })
  })
  it('agrees with Floyd–Warshall on 100 seeded directed graphs, with or without negative cycles', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const values = network(seed, true)
      const g = signedSpec.parse(values)
      const d = indices(g.n).map((i) => indices(g.n).map((j) => (i === j ? 0 : Infinity)))
      for (const [u, v, w] of g.edges) d[u][v] = w
      for (const k of indices(g.n))
        for (const i of indices(g.n))
          for (const j of indices(g.n)) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j])
      const negative = indices(g.n).some((i) => Number.isFinite(d[g.start][i]) && d[i][i] < 0)
      const result = getAlgorithm('spfa').run(values).answer as {
        negativeCycle: boolean
        weight?: number
        cycle?: number[]
        dist?: number[]
      }
      expect(result.negativeCycle).toBe(negative)
      if (negative) {
        expect(result.weight).toBeLessThan(0)
        expect(result.cycle?.at(-1)).toBe(result.cycle![0])
      } else expect(result.dist).toEqual(d[g.start])
    }
  })
})
function minimumCut(g: Graph) {
  let min = Infinity
  for (let mask = 0; mask < 1 << g.n; mask++) {
    const inside = (v: number) => !!(mask & (1 << v))
    if (!inside(g.start) || inside(g.goal)) continue
    const cap = g.edges.reduce((sum, [u, v, c]) => sum + (inside(u) && !inside(v) ? c : 0), 0)
    min = Math.min(min, cap)
  }
  return min
}
describe.each(['edmonds-karp', 'dinic'])('network flow %s', (id) => {
  it('reassigns flow through a reverse residual arc and certifies a min-cut', () => {
    const { steps, answer } = solve(id)
    expect(answer).toMatchObject({
      total: 4,
      capacity: 4,
      augmentations: 3,
      rounds: id === 'dinic' ? 3 : 4,
    })
    const reverse = steps.find(
      (s) => s.scene.kind === 'graph' && s.scene.flow?.path.some((a) => a.reverse),
    )
    expect(reverse?.note).toContain('D → B')
    expect(steps[0].scene).toMatchObject({ flow: { total: 0, values: [0, 0, 0, 0, 0, 0, 0] } })
    // Multiple minimum cuts exist. In the final residual graph E is unreachable
    // and the source side is A,B,C,D, so the crossing arcs are B→E and D→F.
    expect(steps.at(-1)!.scene).toMatchObject({ settled: [0, 1, 2, 3], flow: { total: 4, cut: [3, 5] } })
  })
  it('supports zero capacity, disconnected endpoints and opposite arcs', () => {
    expect(solve(id, 'A B 0\nB C 9').answer).toMatchObject({ total: 0, capacity: 0 })
    expect(solve(id, 'A B 1\nC D 8').answer).toMatchObject({ total: 0, capacity: 0 })
    expect(solve(id, 'A B 1\nB A 8\nB C 3', 1, 0).answer).toMatchObject({ total: 8, values: [0, 8, 0] })
    expect(() => solve(id, 'A B 3', 1, 1)).toThrow('必须不同')
    expect(() => solve(id, 'A B -1')).toThrow('容量')
    expect(() => solve(id, 'A B 1\nA B 2')).toThrow('重复')
  })
  it('matches an exhaustive cut oracle on 64 networks and conserves flow at every step', () => {
    for (let seed = 1; seed <= 64; seed++) {
      const spec = network(seed),
        g = flowSpec.parse(spec),
        { steps, answer } = getAlgorithm(id).run(spec)
      const min = minimumCut(g)
      expect(answer).toMatchObject({ total: min, capacity: min })
      const final = steps.at(-1)!.scene
      if (final.kind !== 'graph' || !final.flow) throw Error('missing cut')
      const sourceSide = new Set(final.settled)
      expect(sourceSide.has(g.start)).toBe(true)
      expect(sourceSide.has(g.goal)).toBe(false)
      let measured = 0
      g.edges.forEach(([u, v, c], i) => {
        const outgoing = sourceSide.has(u) && !sourceSide.has(v)
        expect(final.flow!.cut!.includes(i)).toBe(outgoing)
        if (outgoing) {
          measured += c
          expect(final.flow!.values[i]).toBe(c)
        }
        if (!sourceSide.has(u) && sourceSide.has(v)) expect(final.flow!.values[i]).toBe(0)
      })
      expect(measured).toBe(min)
      for (const { scene } of steps) {
        if (scene.kind !== 'graph' || !scene.flow) throw Error('missing flow snapshot')
        const { values, total, path } = scene.flow
        const net = indices(g.n).map(() => 0)
        g.edges.forEach(([u, v, c], i) => {
          if (values[i] < 0 || values[i] > c) throw Error('capacity bound violated')
          net[u] += values[i]
          net[v] -= values[i]
        })
        expect(net).toEqual(
          indices(g.n).map((i) => (i === g.start ? total : i === g.goal && total ? -total : 0)),
        )
        let u = g.start
        for (const arc of path) {
          const [a, b, c] = g.edges[arc.id]
          expect(arc.reverse ? b : a).toBe(u)
          expect(arc.reverse ? values[arc.id] : c - values[arc.id]).toBeGreaterThan(0)
          u = arc.reverse ? a : b
        }
        if (path.length) expect(u).toBe(g.goal)
      }
    }
  })
})
describe('geometric predicates', () => {
  it.each([
    ['0 0\n0 5\n0 7', true, false],
    ['0 0\n0 5\n0 5', true, true],
    ['-100 -100\n100 100\n99 98', false, false],
    ['2 2\n2 2\n1 1', true, false],
    ['2 2\n2 2\n2 2', true, true],
    ['-4 1\n4 1\n0 1', true, true],
  ] as const)('distinguishes collinearity from containment for %s', (data, aligned, inside) => {
    expect(solve('collinear', data).answer).toBe(aligned)
    expect(solve('point-on-segment', data).answer).toBe(inside)
  })
  it.each([
    ['0 0\n3 3\n0 3\n3 0', 'cross', [[1.5, 1.5]]],
    ['0 0\n2 0\n2 0\n3 1', 'touch', [[2, 0]]],
    ['0 0\n4 0\n2 0\n2 1', 'touch', [[2, 0]]],
    ['1 1\n1 1\n0 0\n2 2', 'touch', [[1, 1]]],
    ['1 1\n1 1\n1 1\n1 1', 'touch', [[1, 1]]],
    [
      '0 2\n0 -4\n0 5\n0 0',
      'overlap',
      [
        [0, 0],
        [0, 2],
      ],
    ],
    [
      '3 0\n0 0\n0 0\n3 0',
      'overlap',
      [
        [0, 0],
        [3, 0],
      ],
    ],
    ['0 0\n1 0\n2 0\n3 0', 'none', []],
    ['0 0\n0 0\n1 1\n1 1', 'none', []],
    ['0 0\n1 2\n1 0\n2 2', 'none', []],
  ] as const)('identifies %s as %s', (data, type, points) => {
    expect(solve('segment-intersection', data).answer).toEqual({ type, points })
  })
  it('explains overlapping vs disjoint segments even when all four orientations are zero', () => {
    const examples = getAlgorithm('segment-intersection').input.presets!
    for (const [name, expected] of [
      ['共线重叠', ['B', 'C']],
      ['共线分离', []],
      ['退化为点', ['C', 'D']],
    ] as const) {
      const { steps } = solve('segment-intersection', examples.find((e) => e.label === name)!.data)
      const [letters, ab, cd] = steps.at(-2)!.table
      expect(letters.filter((_, i) => ab[i] === '是' && cd[i] === '是')).toEqual(expected)
      expect(steps.at(-1)!.table[1]).toEqual([0, 0, 0, 0])
    }
  })
  it('is invariant to endpoint order and segment order on a 3 × 3 integer grid', () => {
    const P = indices(9).map((i): Point => [i % 3, Math.floor(i / 3)])
    for (const a of P)
      for (const b of P)
        for (const c of P)
          for (const d of P) {
            const type = intersection(a, b, c, d).type
            if (intersection(b, a, c, d).type !== type || intersection(c, d, a, b).type !== type)
              throw Error('asymmetry')
          }
  })
  it('rejects incomplete, oversized or malformed geometry', () => {
    for (const data of ['0 0\n1 2', '0 0\n1 1\n0 101', '0 0\n1 1\nhello world'])
      expect(() => solve('collinear', data)).toThrow()
  })
})
it('replays every new preset at the same final step with the same labels', () => {
  for (const id of [
    'spfa',
    'dinic',
    'edmonds-karp',
    'collinear',
    'point-on-segment',
    'segment-intersection',
  ]) {
    const a = getAlgorithm(id)
    for (const { data } of a.input.presets!) {
      const { steps } = a.run({ data })
      const reloaded = readSession(fragment(a, { data }, steps.length - 1))
      expect(reloaded.invalid).toBe(false)
      expect(reloaded.steps[reloaded.index]).toEqual(steps.at(-1))
    }
  }
})
