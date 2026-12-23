import { describe, expect, it } from 'vitest'
import closest from '../src/algorithms/divide/closest'
import type { ClosestScene } from '../src/core/closest'
import { indices, type Point } from '../src/core/model'

function run(data: string) {
  const { steps, answer } = closest.run({ data })
  const scenes = steps.map((s) => s.scene as ClosestScene)
  return {
    steps,
    scenes,
    result: answer as { pair: [number, number]; squared: number; distance: number; comparisons: number },
  }
}
const encode = (pts: Point[]) => pts.map((p) => p.join(' ')).join('\n')
function brute(pts: Point[]) {
  let best = Infinity
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      best = Math.min(best, (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2)
  return best
}
describe('closest pair', () => {
  it('reconstructs the cross-strip optimum and stores independent snapshots', () => {
    const { steps, scenes, result } = run(closest.input.sample)
    expect(result).toMatchObject({ pair: [3, 4], squared: 5, distance: Math.sqrt(5) })
    expect(scenes[0].best).toBeUndefined()
    expect(scenes[0].comparisons).toBe(0)
    expect(scenes.at(-1)!.best).toEqual({ ids: [3, 4], squared: 5 })
    expect(scenes.filter((s) => s.probe)).toHaveLength(result.comparisons)
    expect(result.comparisons).toBeLessThan(28)
    const idx = scenes.findIndex((s) => s.probe?.squared === 5)
    expect(idx).toBeGreaterThan(0)
    expect(scenes[idx].band?.ids).toEqual([5, 3, 4, 6])
    expect(scenes[idx].best?.squared).toBe(25)
    expect(scenes[idx + 1].best?.squared).toBe(5)
    expect(steps[idx].line).toBe(15)
    expect(scenes.some((s) => s.pruned)).toBe(true)
    for (const s of scenes) {
      if (!s.pruned) continue
      const [u, v] = s.pruned
      expect((s.points[v][1] - s.points[u][1]) ** 2).toBeGreaterThanOrEqual(s.best!.squared)
    }
  })
  it('checks ties, coincident points, empty strips, bounded extremes and two-point input', () => {
    for (const { data } of closest.input.presets!) {
      const { result, scenes } = run(data)
      expect(result.squared).toBe(brute(scenes[0].points))
      expect(result.pair[0]).not.toBe(result.pair[1])
    }
    expect(run('-100 -100\n100 100').result.squared).toBe(80000)
    expect(run('1 2\n1 2').result.squared).toBe(0)
    expect(run(Array(14).fill('0 0').join('\n')).result.squared).toBe(0)
  })
  it('agrees with exhaustive pair search on 300 seeded inputs, including x ties at the partition', () => {
    let seed = 218
    const draw = (n: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return Math.floor(n * (seed / 2 ** 32))
    }
    for (let t = 0; t < 300; t++) {
      const pts = indices(2 + draw(13)).map(
        () => [t % 5 === 0 ? 1 : draw(21) - 10, draw(21) - 10] as Point,
      )
      const { result, scenes } = run(encode(pts))
      expect(result.squared).toBe(brute(pts))
      expect(brute(result.pair.map((i) => pts[i]))).toBe(result.squared)
      for (const { band, probe, mid, lo, hi, order, best } of scenes) {
        if (!band || !probe || mid === undefined || !best) continue
        const [u, v] = probe.ids.map((i) => order.indexOf(i)).sort((a, b) => a - b)
        if (!(lo <= u && u < mid && mid <= v && v < hi)) throw Error('invalid cross-strip pairing')
        const [a, b] = probe.ids.map((i) => band.ids.indexOf(i))
        if (a < 0 || a >= b || b > a + 7) throw Error('invalid y-neighbor scan')
      }
    }
  })
  it('rejects malformed or oversized input instead of silently dropping points', () => {
    for (const data of [
      '0 0',
      '0 1\n1 2 3',
      '1 0\n2.5 1',
      '0 1\n101 2',
      Array(15).fill('0 0').join('\n'),
    ])
      expect(() => run(data)).toThrow()
  })
})
