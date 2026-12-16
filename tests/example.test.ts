import { it, expect } from 'vitest'
import example from '../examples/running-max'

it('keeps the contribution example runnable', () => {
  const result = example.run({ data: '-5 -1 -3 -1' })
  expect(result.answer).toBe(-1)
  expect(result.steps).toHaveLength(5)
})
