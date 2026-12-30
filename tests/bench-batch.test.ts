import { describe, expect, it } from 'vitest'
import {
  benchLink,
  benchPath,
  count,
  estimate,
  maxBatch,
  readBench,
  runBatch,
  studies,
  summarize,
} from '../src/problems/bench'
import { sorting } from '../src/problems/bench/sorting'

const defaults = readBench(benchPath)
const batch = runBatch(sorting, 12, 1)
const [random, nearly, sorted, reversed] = batch.map((row) => summarize(row, 0))
const names = ({ leaders }: { leaders: number[] }) => leaders.map((i) => sorting.methods[i].name)

describe('paired samples and measurements', () => {
  it('pairs distributions by seed and starts a fresh sequence in the next batch', () => {
    const next = runBatch(sorting, 12, 2)
    sorting.groups.forEach(({ id }, g) => {
      expect(batch[g]).toHaveLength(count)
      expect(batch[g][0].data).toBe(sorting.sample(12, id, 1))
      expect(batch[g].at(-1)!.data).toBe(sorting.sample(12, id, count))
      expect(next[g][0].data).toBe(sorting.sample(12, id, count + 1))
    })
  })

  it('finds different winners by distribution and metric, including counterexamples', () => {
    expect([random, nearly, sorted, reversed].map(names)).toEqual([
      ['归并排序'],
      ['插入排序'],
      ['冒泡排序', '插入排序'],
      ['归并排序'],
    ])
    expect(names(summarize(batch[3], 1))).toEqual(['选择排序', '快速排序'])
    expect(random.stats[4]).toEqual({ min: 29, max: 33, total: 310 })
    expect(random.exceptions.map((i) => i + 1)).toEqual([1, 3, 5, 6, 9])
    expect(batch[0][5].costs.slice(3).map((row) => row[0])).toEqual([28, 33])
  })

  it('flags a trial only when every joint leader strictly loses', () => {
    const trials = [
      [1, 2, 1],
      [2, 1, 5],
      [3, 3, 1],
    ].map((row) => ({
      data: '',
      result: '',
      costs: row.map((n) => [n]),
    }))
    expect(summarize(trials, 0)).toMatchObject({ leaders: [0, 1], exceptions: [2] })
  })

  it('uses weighted means including both endpoints, preserving exact ties', () => {
    expect(estimate(random, nearly, 0).means).toEqual([29.7, 66, 12.8, 57.5, 24.8])
    expect(estimate(random, nearly, 100).means).toEqual([62.2, 66, 42.7, 31.2, 31])
    expect(estimate(random, nearly, 50)).toEqual({
      means: [45.95, 66, 27.75, 44.35, 27.9],
      leaders: [2],
    })
    expect(estimate(random, nearly, 60)).toEqual({
      means: [49.2, 66, 30.74, 41.72, 28.52],
      leaders: [4],
    })
    expect(names(estimate(sorted, reversed, 0))).toEqual(['归并排序'])
    expect(names(estimate(sorted, reversed, 100))).toEqual(['冒泡排序', '插入排序'])
  })
})

describe('experiment links', () => {
  it.each(studies)('restores every control on $id including last sample and batch', (study) => {
    const settings = {
      study,
      size: study.sizes.at(-1)!,
      group: 1,
      other: 0,
      batch: maxBatch,
      trial: count - 1,
      metric: study.metrics.length - 1,
      percent: 0,
    }
    expect(readBench(benchLink(settings))).toEqual(settings)
  })

  it('rejects invalid, out-of-range and conflicting parameters independently', () => {
    expect(
      readBench(
        benchPath + '?study=bad&size=11&group=bad&with=random&batch=0&metric=-1&sample=11&pct=55',
      ),
    ).toEqual(defaults)
    expect(
      readBench(benchPath + '?group=sorted&with=sorted&batch=1e3&metric=1&sample=0&pct=100'),
    ).toEqual({
      ...defaults,
      group: 2,
      other: 0,
      metric: 1,
      percent: 100,
    })
  })
})
