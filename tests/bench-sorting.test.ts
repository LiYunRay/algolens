import { describe, expect, it } from 'vitest'
import { getAlgorithm } from '../src/core/catalog'
import { arraySpec } from '../src/core/model'
import { sorting } from '../src/problems/bench/sorting'

describe('order distributions', () => {
  it('keeps the sequence in shared experiments stable', () => {
    expect(sorting.sample(8, 'random', 1)).toBe('66 10 57 98 96 34 64 74')
  })

  it.each(sorting.sizes)('reuses the same %i orders and varies their arrival pattern', (size) => {
    for (const seed of [0, 1, 2, 127, 4294967295]) {
      const sample = (group: string) => arraySpec.parse({ data: sorting.sample(size, group, seed) })
      const random = sample('random')
      expect(sample('random')).toEqual(random)
      expect(random).toHaveLength(size)
      expect(new Set(random).size).toBe(size)
      const sorted = [...random].sort((a, b) => a - b)
      expect(sample('sorted')).toEqual(sorted)
      expect(sample('reversed')).toEqual([...sorted].reverse())
      const almost = sample('nearly')
      expect([...almost].sort((a, b) => a - b)).toEqual(sorted)
      const inversions = almost.reduce(
        (sum, v, i) => sum + almost.slice(i + 1).filter((x) => x < v).length,
        0,
      )
      expect(inversions).toBeGreaterThanOrEqual(1)
      expect(inversions).toBeLessThanOrEqual(3)
      const repeated = sample('duplicates')
      expect(new Set(repeated)).toEqual(new Set([20, 50, 80]))
      expect(sorted.map((v) => repeated[random.indexOf(v)])).toEqual([...repeated].sort((a, b) => a - b))
    }
    expect(sorting.sample(size, 'random', 1)).not.toEqual(sorting.sample(size, 'random', 2))
  })

  it.each(sorting.groups)('matches actual lesson counters and answers on $label', ({ id }) => {
    for (const size of sorting.sizes) {
      for (const seed of [1, 17, 908]) {
        const data = sorting.sample(size, id, seed)
        const { costs, result } = sorting.measure(data)
        const sorted = arraySpec.parse({ data }).sort((a, b) => a - b)
        expect(result).toBe('升序 · ' + sorted.join(' '))
        sorting.methods.forEach((method, i) => {
          const lesson = getAlgorithm(method.id)
          const { steps, answer } = lesson.run({ data })
          expect(lesson.title).toBe(method.name)
          expect(answer).toEqual(sorted)
          expect(steps.at(-1)!.table[1]).toEqual([size, ...costs[i]])
        })
      }
    }
  })

  it('counts comparisons and original writes, skipping self-swaps and including merge copies', () => {
    function measure(data: string) {
      const { costs } = sorting.measure(data)
      return Object.fromEntries(sorting.methods.map(({ id }, i) => [id, costs[i]]))
    }
    expect(measure('1 2 3 4 5 6 7 8')).toEqual({
      'bubble-sort': [7, 0],
      'selection-sort': [28, 0],
      'insertion-sort': [7, 0],
      'quick-sort': [28, 0],
      'merge-sort': [12, 24],
    })
    expect(measure('8 7 6 5 4 3 2 1')).toEqual({
      'bubble-sort': [28, 56],
      'selection-sort': [28, 8],
      'insertion-sort': [28, 56],
      'quick-sort': [28, 8],
      'merge-sort': [12, 24],
    })
    expect(measure('5 5 5 5 5 5 5 5')).toEqual(measure('1 2 3 4 5 6 7 8'))
  })
})
