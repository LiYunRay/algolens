import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getAlgorithm } from '../src/core/catalog'
import { flowSpec } from '../src/core/directed'
import { indices, letter } from '../src/core/model'
import { flow, FlowPreview } from '../src/problems/bench/flow'

describe('flow distribution study', () => {
  it.each(flow.sizes)(
    'holds topology, terminal budgets and maximum flow fixed for %i stations',
    (size) => {
      const samples = new Set<string>()
      for (const seed of [...indices(12), 0xffffffff]) {
        const reference = flow.sample(size, 'matched', seed)
        samples.add(reference)
        const base = flowSpec.parse({ data: reference })
        const topology = base.edges.map(([u, v]) => [u, v])
        const budget = base.edges.reduce((sum, [u, , c]) => (u === 0 ? sum + c : sum), 0)
        const groupSamples = new Set<string>()
        for (const { id } of flow.groups) {
          const data = flow.sample(size, id, seed)
          groupSamples.add(data)
          expect(flow.sample(size, id, seed)).toBe(data)
          const { edges, goal, n } = flowSpec.parse({ data })
          expect(n).toBe(size + 2)
          expect(edges.map(([u, v]) => [u, v])).toEqual(topology)
          expect(edges.reduce((sum, [u, , c]) => (u === 0 ? sum + c : sum), 0)).toBe(budget)
          expect(edges.reduce((sum, [, v, c]) => (v === goal ? sum + c : sum), 0)).toBe(budget)
          const capacities = indices(1 << size).map((mask) => {
            const sourceSide = (v: number) => v === 0 || !!(mask & (1 << (v - 1)))
            return edges.reduce((sum, [u, v, c]) => (sourceSide(u) && !sourceSide(v) ? sum + c : sum), 0)
          })
          expect(Math.min(...capacities)).toBe(budget)
          const { result, costs } = flow.measure(data)
          expect(result).toBe('最大流 ' + budget + ' 吨/分')
          expect(costs).toEqual(
            flow.methods.map((method) => {
              const { steps } = getAlgorithm(method.id).run({ data })
              const final = steps.at(-1)!.scene
              if (final.kind !== 'graph' || !final.flow) throw Error('Expected flow replay')
              expect(final.flow.total).toBe(budget)
              return [
                final.flow.round,
                steps.filter(({ scene }) => scene.kind === 'graph' && scene.flow?.amount).length,
              ]
            }),
          )
        }
        expect(groupSamples.size).toBe(flow.groups.length)
      }
      expect(samples.size).toBeGreaterThan(1)
    },
  )
  it.each(flow.sizes)('shows how path lengths affect BFS rounds with %i stations', (size) => {
    const costs = (id: string) => flow.measure(flow.sample(size, id, 42)).costs
    expect(costs('matched')).toEqual([
      [size + 1, size],
      [2, size],
    ])
    expect(costs('central')).toEqual([
      [size + 1, size],
      [size + 1, size],
    ])
    expect(costs('single')).toEqual([
      [2, 1],
      [2, 1],
    ])
    const [ek, dinic] = costs('shifted')
    expect(ek[1]).toBeGreaterThan(size)
    expect(dinic[0]).toBeGreaterThan(2)
    expect(dinic[0]).toBeLessThan(ek[0])
  })
  it('renders all edge capacities including closed pipes in the accessible preview', () => {
    const data = flow.sample(4, 'central', 1)
    const preview = renderToStaticMarkup(createElement(FlowPreview, { data }))
    expect(preview).toContain('role="img"')
    expect(preview).toContain('从水源 A 到水厂 F')
    expect(preview).toContain('stroke-dasharray="4 4"')
    for (const [u, v, c] of flowSpec.parse({ data }).edges)
      expect(preview).toContain(letter(u) + ' 到 ' + letter(v) + ' ' + c)
  })
})
