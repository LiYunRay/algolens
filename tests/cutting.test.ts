import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CuttingView } from '../src/ui/CuttingView'
import cutting from '../src/algorithms/dp/cutting'
import { indices } from '../src/core/model'
import { fragment, readSession } from '../src/core/session'

const [rod, chain] = cutting

function allCuts(prices: number[]) {
  let optimum = 0
  const n = prices.length
  for (let mask = 0; mask < 2 ** (n - 1); mask++) {
    let sum = 0,
      start = 0
    for (let i = 1; i <= n; i++) {
      if (i === n || mask & (1 << (i - 1))) {
        sum += prices[i - start - 1]
        start = i
      }
    }
    optimum = Math.max(optimum, sum)
  }
  return optimum
}

// Enumerate every binary tree by merging adjacent factors, starting with
// the actual matrix dimensions. No interval recurrence or memoization.
type Result = { order: string; rows: number; cols: number; cost: number }
function allProducts(items: Result[]): Result[] {
  if (items.length === 1) return items
  return items.slice(0, -1).flatMap((a, i) => {
    const b = items[i + 1],
      m = {
        rows: a.rows,
        cols: b.cols,
        cost: a.cost + b.cost + a.rows * a.cols * b.cols,
        order: '(' + a.order + '×' + b.order + ')',
      }
    return allProducts([...items.slice(0, i), m, ...items.slice(i + 2)])
  })
}

describe('rod cutting', () => {
  it('obtains the classic optimum and restores the selected pieces', () => {
    const { answer, steps } = rod.run({ data: rod.input.sample })
    expect(answer).toEqual({ revenue: 22, pieces: [2, 6] })
    expect(steps[0].scene).toMatchObject({ best: [0, ...Array(8).fill(null)], pieces: [] })
    expect(steps.at(-1)!.scene).toMatchObject({ best: [0, 1, 5, 8, 10, 13, 17, 18, 22], pieces: [2, 6] })
    expect(steps.filter((s) => s.scene.kind === 'rod' && s.scene.stage === 'compare')).toHaveLength(36)
    expect(steps.at(-3)!.scene).toMatchObject({ pieces: [2] })
    const scene = steps.at(-3)!.scene
    if (scene.kind !== 'rod') throw Error('rod expected')
    const html = renderToStaticMarkup(createElement(CuttingView, { scene }))
    expect(html).toContain('剩余长度 6')
    expect(html).toContain('cut-cell rest')
  })
  it('does not assume that selling the highest price per unit is optimal', () => {
    expect(rod.run({ data: '1 5 8 9' }).answer).toEqual({ revenue: 10, pieces: [2, 2] })
    expect(rod.run({ data: '1 5 8 11' }).answer).toEqual({ revenue: 11, pieces: [4] })
    expect(rod.run({ data: '0 0 0' }).answer).toEqual({ revenue: 0, pieces: [1, 1, 1] })
    expect(rod.run({ data: '0' }).answer).toEqual({ revenue: 0, pieces: [1] })
  })
  it('agrees with all possible cuts and the recovered pieces add up exactly', () => {
    for (let seed = 0; seed < 80; seed++) {
      const n = 1 + (seed % 10),
        prices = indices(n).map((i) => ((seed + 3) * (i + 7) * 19 + 5 * i * i) % 100)
      const { answer } = rod.run({ data: prices.join(' ') })
      const { revenue, pieces } = answer as { revenue: number; pieces: number[] }
      expect(revenue).toBe(allCuts(prices))
      expect(pieces.reduce((a, b) => a + b, 0)).toBe(n)
      expect(pieces.reduce((a, b) => a + prices[b - 1], 0)).toBe(revenue)
    }
  })
})

describe('matrix chain', () => {
  it('achieves 15125 and reconstructs the minimum-cost expression', () => {
    const { answer, steps } = chain.run({ data: chain.input.sample })
    expect(answer).toEqual({ cost: 15125, order: '((A1×(A2×A3))×((A4×A5)×A6))' })
    const first = steps[0].scene
    if (first.kind !== 'matrix') throw Error('matrix expected')
    expect(first.costs[1][1]).toBe(0)
    expect(first.costs[1][6]).toBeNull()
    expect(steps.filter((s) => s.scene.kind === 'matrix' && s.scene.stage === 'compare')).toHaveLength(
      35,
    )
    const trace = steps.map((s) => s.scene).filter((s) => s.kind === 'matrix' && s.stage === 'trace')
    expect(trace).toHaveLength(5)
    expect(trace[0]).toMatchObject({ order: 'A1×(A2×A3)×A4×A5×A6' })
    expect(trace.at(-1)).toMatchObject({ i: 1, j: 6, k: 3 })
    const result = steps.at(-1)!.scene
    if (result.kind !== 'matrix') throw Error('matrix expected')
    const html = renderToStaticMarkup(createElement(CuttingView, { scene: result }))
    expect(html).toContain('15125')
    expect(html).toContain('((A1×(A2×A3))×((A4×A5)×A6))')
  })
  it('supports a single matrix, either association, and deterministic ties', () => {
    expect(chain.run({ data: '10 5' }).answer).toEqual({ cost: 0, order: 'A1' })
    expect(chain.run({ data: '10 30 5 40' }).answer).toEqual({ cost: 3500, order: '((A1×A2)×A3)' })
    expect(chain.run({ data: '40 5 30 10' }).answer).toEqual({ cost: 3500, order: '(A1×(A2×A3))' })
    expect(chain.run({ data: '50 50 50 50' }).answer).toEqual({ cost: 250000, order: '(A1×(A2×A3))' })
  })
  it('matches exhaustive adjacent merges on 48 chains', () => {
    for (let seed = 0; seed < 48; seed++) {
      const n = 1 + (seed % 6)
      const p = indices(n + 1).map((i) => 1 + (((seed + 1) * (i + 6) * 7 + 11 * i * i) % 50))
      const all = allProducts(
        indices(n).map((i) => ({ rows: p[i], cols: p[i + 1], cost: 0, order: 'A' + (i + 1) })),
      )
      const optimum = Math.min(...all.map((t) => t.cost))
      const { cost, order } = chain.run({ data: p.join(' ') }).answer as { cost: number; order: string }
      expect(cost).toBe(optimum)
      expect(all.some((a) => a.cost === cost && a.order === order)).toBe(true)
    }
  })
})

it('validates both input formats and recovers each preset at its final step', () => {
  for (const data of ['', '1 -1', '100', '4.5', '1 2 3 4 5 6 7 8 9 10 11'])
    expect(() => rod.run({ data })).toThrow()
  for (const data of ['1', '3 0', '2 -1 5', '4 51', '2 x', '1 2 3 4 5 6 7 8'])
    expect(() => chain.run({ data })).toThrow()
  for (const a of cutting)
    for (const { data } of a.input.presets!) {
      const { steps } = a.run({ data }),
        end = steps.length - 1
      const actual = readSession(fragment(a, { data }, end))
      expect(actual.invalid).toBe(false)
      expect(actual.steps[actual.index]).toEqual(steps[end])
      for (const s of steps) expect(a.code.split('\n')[s.line - 1]?.trim()).toBeTruthy()
    }
})
