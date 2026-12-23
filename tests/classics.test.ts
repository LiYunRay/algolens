import { describe, it, expect } from 'vitest'
import { getAlgorithm, all } from '../src/core/catalog'
import { fragment, readSession } from '../src/core/session'
import type { Result } from '../src/core/subarray'
import type { Change } from '../src/core/edits'

const lessonIds = [
  'kadane',
  'max-subarray',
  'rod-cutting',
  'matrix-chain',
  'edit-distance',
  'inversions',
  'quickselect',
  'closest-pair',
]
function brute(values: number[]) {
  let answer: Result = { lo: 0, hi: 0, sum: -Infinity }
  for (let i = 0; i < values.length; i++) {
    let sum = 0
    for (let j = i; j < values.length; j++) {
      sum += values[j]
      if (sum > answer.sum) answer = { lo: i, hi: j, sum }
    }
  }
  return answer
}
describe('two approaches to the maximum subarray', () => {
  it('agrees with every contiguous nonempty range on ternary arrays up to length 5', () => {
    for (let n = 1; n <= 5; n++)
      for (let mask = 0; mask < 3 ** n; mask++) {
        const a = Array.from({ length: n }, (_, i) => (Math.floor(mask / 3 ** i) % 3) - 1)
        const expected = brute(a)
        for (const id of ['kadane', 'max-subarray']) {
          const { answer, steps } = getAlgorithm(id).run({ data: a.join(' ') })
          expect(answer).toEqual(expected)
          expect(steps.at(-1)!.scene).toMatchObject({ best: expected, complete: true })
        }
      }
  })
  it('uses the same input object in both methods and records the correct return for every node', () => {
    const algo = getAlgorithm('max-subarray')
    expect(algo.input).toBe(getAlgorithm('kadane').input)
    const { steps, answer } = algo.run({ data: algo.input.sample })
    expect(answer).toEqual({ lo: 3, hi: 6, sum: 6 })
    const s = steps.at(-1)!.scene
    if (s.kind !== 'subarray' || s.method !== 'divide') throw Error('no tree')
    expect(s.tree.length).toBe(2 * s.values.length - 1)
    for (const node of s.tree) {
      const ans = brute(s.values.slice(node.lo, node.hi + 1))
      expect(node.answer).toEqual({ lo: node.lo + ans.lo, hi: node.lo + ans.hi, sum: ans.sum })
      expect(steps[node.returnedAt!].scene).toMatchObject({ best: node.answer })
    }
    expect(steps[0].scene).not.toHaveProperty('tree.0.answer')
  })
})
describe('edit distance', () => {
  it.each([
    ['kitten', 'sitting', 3],
    ['我学算术', '我爱学算法', 2],
    ['ab', 'ba', 2],
    ['∅', 'A', 1],
    ['∅', '∅', 0],
    ['A', '∅', 1],
    ['🍎梨', '🍎桃', 1],
    ['repeated', 'repeated', 0],
    ['abcdefgh', 'zzzzzzzz', 8],
  ])('reconstructs %s → %s at minimum cost', (x, y, d) => {
    const { answer, steps } = getAlgorithm('edit-distance').run({ data: x + '\n' + y })
    const { distance, script } = answer as { distance: number; script: Change[] }
    expect(distance).toBe(d)
    expect(script.map((p) => p.from).join('')).toBe(x === '∅' ? '' : x)
    expect(script.map((p) => p.to).join('')).toBe(y === '∅' ? '' : y)
    expect(script.filter((p) => p.from !== p.to)).toHaveLength(d)
    expect(steps.at(-1)!.scene).toMatchObject({ script })
    expect(steps[0].scene).toMatchObject({ script: [], path: [] })
  })
})
it.each(lessonIds)('%s replays all presets and preserves each step reference', (id) => {
  const a = getAlgorithm(id)
  expect(a.id).toBe(id)
  expect(a.input.presets!.length).toBeGreaterThan(1)
  if (a.alternative) expect(all.find((b) => b.id === a.alternative?.id)?.input).toBe(a.input)
  for (const { data } of a.input.presets!) {
    const { steps } = a.run({ data })
    expect(steps.length).toBeGreaterThan(1)
    for (const step of steps) {
      expect(a.code.split('\n')[step.line - 1]?.trim()).toBeTruthy()
      expect(step.note).not.toMatch(/NaN|undefined/)
    }
    const copy = readSession(fragment(a, { data }, steps.length - 1))
    expect(copy.invalid).toBe(false)
    expect(copy.steps[copy.index]).toEqual(steps.at(-1))
  }
})
