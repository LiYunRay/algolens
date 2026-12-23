import { describe, expect, it } from 'vitest'
import lessons from '../src/algorithms/divide/order'
import { indices } from '../src/core/model'

const [inversions, selection] = lessons
function allSequences() {
  const domain = [-1, 0, 1],
    result: number[][] = []
  for (let n = 1; n <= 5; n++)
    for (let code = 0; code < 3 ** n; code++) {
      result.push(indices(n).map((i) => domain[Math.floor(code / 3 ** i) % 3]))
    }
  result.push(
    indices(12).map((i) => 99 - 18 * i),
    indices(12).map(() => -99),
  )
  return result
}
function oracle(a: number[]) {
  const pairs: string[] = []
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) pairs.push(i + ',' + j)
  return pairs.sort()
}
describe('merge counting', () => {
  it('counts each crossed pair precisely once and keeps equal elements in input order', () => {
    for (const values of allSequences()) {
      const { answer, steps } = inversions.run({ data: values.join(' ') })
      const pairs = oracle(values)
      expect(answer).toBe(pairs.length)
      const seen: string[] = []
      for (const { scene } of steps) {
        if (scene.kind !== 'inversions') throw new Error('Unexpected scene')
        for (const id of scene.crossed) seen.push(id + ',' + scene.picked)
        if (scene.count !== seen.length) throw new Error('Incorrect running total')
      }
      expect(seen.sort()).toEqual(pairs)
      const sorted = indices(values.length).sort((i, j) => values[i] - values[j] || i - j)
      expect(steps.at(-1)?.scene).toMatchObject({ source: indices(values.length), target: sorted })
    }
  })
  it('retains an unmerged source snapshot and batches four inversions in the sample', () => {
    const { answer, steps } = inversions.run({ data: inversions.input.sample })
    expect(answer).toBe(14)
    expect(steps[0].scene).toMatchObject({ count: 0, source: indices(8), target: indices(8) })
    const key = steps.find((s) => s.scene.kind === 'inversions' && s.scene.crossed.length === 4)
    expect(key?.scene).toMatchObject({ picked: 4, crossed: [1, 3, 0, 2] })
    expect(inversions.run({ data: '2 3 8 6 1' }).answer).toBe(5)
  })
  it('guards size and integer bounds', () => {
    for (const data of ['', '2 4.5', '100', '-100', Array(13).fill(2).join(' ')]) {
      expect(() => inversions.run({ data })).toThrow()
    }
  })
})
describe('three-way selection', () => {
  it('matches sorting at every rank even when several ranks share one value', () => {
    for (const values of allSequences()) {
      const sorted = [...values].sort((a, b) => a - b)
      for (const [i, x] of sorted.entries()) {
        const { answer } = selection.run({ data: i + 1 + '\n' + values.join(' ') })
        expect(answer).toBe(x)
      }
    }
  })
  it('excludes exactly the skipped ranks and shows a stable partition on each decision', () => {
    const { answer, steps } = selection.run({ data: selection.input.sample })
    expect(answer).toBe(5)
    const ranks: number[] = []
    const kept: number[] = []
    for (const { scene: s } of steps) {
      if (s.kind !== 'selection') throw new Error('Unexpected scene')
      const p = s.values[s.pivot]
      if (s.keep === undefined) continue
      expect(s.groups).toEqual([
        s.active.filter((id) => s.values[id] < p),
        s.active.filter((id) => s.values[id] === p),
        s.active.filter((id) => s.values[id] > p),
      ])
      ranks.push(s.rank)
      kept.push(s.keep)
    }
    expect(ranks).toEqual([6, 2, 2])
    expect(kept).toEqual([2, 0, 1])
    expect(steps[0].scene).toMatchObject({ groups: [[], [], []] })
    expect(selection.run({ data: '4\n0 0 0 0' }).steps.at(-1)?.scene).toMatchObject({
      round: 1,
      keep: 1,
    })
  })
  it('rejects invalid or missing ranks and invalid sequences', () => {
    for (const data of [
      '0\n4',
      '3\n1 2',
      '1.5\n1 2',
      '1',
      '1\n1 2\n3',
      '1\n-100',
      '1\n' + Array(13).fill(2).join(' '),
    ]) {
      expect(() => selection.run({ data })).toThrow()
    }
  })
})
