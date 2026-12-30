import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import closest from '../src/algorithms/divide/closest'
import { indices, show } from '../src/core/model'
import { points, PointsPreview } from '../src/problems/bench/points'

describe('station spacing study', () => {
  it('reproduces inputs and agrees with the replay and an exhaustive search on every layout', () => {
    for (const size of points.sizes) {
      for (const { id } of points.groups) {
        const samples = new Set<string>()
        for (const seed of [...indices(8), 0xffffffff]) {
          const data = points.sample(size, id, seed)
          expect(points.sample(size, id, seed)).toBe(data)
          samples.add(data)
          expect(new Set(data.split('\n')).size).toBe(size)
          const { steps } = closest.run({ data })
          const probes = steps.filter(({ scene }) => scene.kind === 'closest' && scene.probe).length
          const scene = steps[0].scene
          if (scene.kind !== 'closest') throw Error('Expected point scene')
          const distances = scene.points.flatMap(([a, b], i) =>
            scene.points.slice(i + 1).map(([x, y]) => Math.hypot(a - x, b - y)),
          )
          const trial = points.measure(data)
          expect(trial.costs).toEqual([[(size * (size - 1)) / 2], [probes]])
          expect(trial.result).toContain(show(Math.min(...distances)))
        }
        expect(samples.size).toBeGreaterThan(1)
      }
    }
  })

  it('shows precisely the different candidate counts for separated, collinear and interleaved sites', () => {
    for (const size of points.sizes) {
      for (const [id, count] of [
        ['clusters', 0],
        ['street', 2],
        ['columns', size],
      ] as const) {
        const data = points.sample(size, id, 42)
        const svg = renderToStaticMarkup(createElement(PointsPreview, { data }))
        expect(svg).toContain(`最外层候选带内有 ${count} 个站点`)
        expect(svg).not.toMatch(/NaN|Infinity/)
        const { steps } = closest.run({ data })
        const crosses = steps.filter(
          ({ scene }) => scene.kind === 'closest' && scene.depth === 0 && scene.probe,
        )
        expect(crosses).toHaveLength(Math.max(0, count - 1))
      }
    }
  })

  it('counts every pair for enumeration even if a coincident pair has been found', () => {
    expect(points.measure('0 0\n0 0\n99 100\n99 -100')).toEqual({
      result: '最短距离 0',
      costs: [[6], [2]],
    })
  })
})
