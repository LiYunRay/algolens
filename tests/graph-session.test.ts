import { describe, expect, it } from 'vitest'
import { getAlgorithm } from '../src/core/catalog'
import { fragment, openLesson, readSession } from '../src/core/session'

describe('graph session endpoints', () => {
  it.each(['dijkstra', 'bfs', 'spfa', 'edmonds-karp', 'dinic'])(
    '%s does not bring back removed endpoints when the graph grows again',
    (id) => {
      const algo = getAlgorithm(id)
      const data = 'A B 1\nB C 2\nC D 3'
      const original = openLesson(algo, { data, start: 3, goal: 2 })
      const input = Object.freeze({ ...original.values, data: 'A B 1' })
      const smaller = openLesson(algo, input, 1)
      expect(smaller.values).toEqual({ data: 'A B 1', start: 0, goal: 1 })
      expect(smaller.steps[smaller.index].scene).toMatchObject({ start: 0, goal: 1 })
      const shared = readSession(fragment(algo, smaller.values, smaller.index))
      expect(shared.values).toEqual(smaller.values)
      expect(shared.index).toBe(1)
      const expanded = openLesson(algo, { ...shared.values, data })
      expect(expanded.steps[0].scene).toMatchObject({ start: 0, goal: 1 })
    },
  )

  it.each(['#/dijkstra?step=4', '#/spfa?s=2', '#/dinic?t=3', '#/edmonds-karp?s=5', '#/bfs'])(
    'does not introduce missing endpoint parameters in %s',
    (hash) => {
      const { algo, values, index, invalid } = readSession(hash)
      expect(invalid).toBe(false)
      expect(fragment(algo, values, index)).toBe(hash)
    },
  )

  it('repairs out-of-range flow endpoints before a larger data set makes them both valid', () => {
    const { algo, values, invalid } = readSession('#/dinic?data=A+B+1&s=2&t=2')
    expect(invalid).toBe(false)
    expect(values).toEqual({ data: 'A B 1', start: 0, goal: 1 })
    expect(fragment(algo, values, 0)).toBe('#/dinic?data=A+B+1&s=0&t=1')
    const random = openLesson(algo, { ...values, data: algo.input.random() })
    expect(random.steps[0].scene).toMatchObject({ start: 0, goal: 1 })
  })

  it('retains a valid source when the replacement sink would coincide with it', () => {
    const { values } = readSession('#/edmonds-karp?data=A+B+1&s=1&t=3')
    expect(values).toEqual({ data: 'A B 1', start: 1, goal: 0 })
  })

  it('normalizes malformed endpoint numbers, but still rejects explicitly equal flow terminals', () => {
    expect(readSession('#/spfa?data=A+B+1&s=NaN&t=-1').values).toEqual({
      data: 'A B 1',
      start: 0,
      goal: 1,
    })
    expect(readSession('#/dinic?s=1&t=1').invalid).toBe(true)
    expect(readSession('#/dijkstra?s=1&t=1').values).toMatchObject({ start: 1, goal: 1 })
  })
})
