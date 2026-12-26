import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import cutting, { greedySale } from '../src/problems/cutting'
import lessons from '../src/algorithms/dp/cutting'

const rod = lessons.find((lesson) => lesson.id === 'rod-cutting')!
describe('selling steel by the metre', () => {
  it('demonstrates the price increase that lowers greedy revenue and then restores it', () => {
    const trials = cutting.presets.map(({ value }) => cutting.run(value))
    expect(trials.map((trial) => trial.strategies.map((s) => s.result))).toEqual([
      ['10 元', '10 元'],
      ['9 元', '10 元'],
      ['10 元', '10 元'],
    ])
    expect(trials.map((trial) => trial.prediction.correct)).toEqual([0, 2, 1])
    expect(trials[1].insight).toContain('少赚 1 元')
    expect(trials[2].insight).toContain('较短的首段')
    expect(trials[2].strategies[0].detail).toContain('3 米、1 米')
    expect(trials[2].strategies[1].detail).toContain('1 米、3 米')
  })

  it('uses exact unit prices, breaks ties in favour of shorter pieces, and reconsiders the remainder', () => {
    expect(greedySale([1, 6, 9, 11])).toEqual({ pieces: [2, 2], revenue: 12 })
    expect(greedySale([1, 4, 7, 8, 9])).toEqual({ pieces: [3, 2], revenue: 11 })
    expect(greedySale([0, 0, 0])).toEqual({ pieces: [1, 1, 1], revenue: 0 })
  })

  it('matches every possible partition of four metres and links the lesson to the right decision', () => {
    for (let price = cutting.parameter.min; price <= cutting.parameter.max; price++) {
      // The five unordered partitions are 4, 3+1, 2+2, 2+1+1, 1+1+1+1.
      const best = Math.max(9, price + 1, 5 + 5, 5 + 1 + 1, 4)
      const trial = cutting.run(price)
      const [greedy, dp] = trial.strategies
      expect(greedy.result).toBe((price <= 7 ? 10 : price + 1) + ' 元')
      expect(dp.result).toBe(best + ' 元')
      expect(trial.prediction.correct).toBe(price <= 7 ? 0 : price === 8 ? 2 : 1)
      expect(new Set(trial.prediction.choices.map((choice) => choice.feedback)).size).toBe(3)
      expect(greedy.replay).toBeUndefined()
      const { id, values, index } = dp.replay!
      expect(id).toBe(rod.id)
      expect(values.data).toBe(`1 5 ${price} 9`)
      const { steps } = rod.run(values)
      expect(steps[index].scene).toMatchObject({
        kind: 'rod',
        stage: 'settled',
        length: 4,
        best: [0, 1, 5, Math.max(6, price), best],
      })
    }
  })

  it('hides the answer before prediction and shows each plan on demand', () => {
    const { diagram } = cutting.run(cutting.parameter.initial)
    const intro = renderToStaticMarkup(diagram(null))
    expect(intro).toContain('3 米卖 8 元')
    expect(intro).not.toMatch(/依次卖出|10 元/)
    expect(renderToStaticMarkup(diagram(0))).toContain('8 + 1 = 9 元')
    expect(renderToStaticMarkup(diagram(1))).toContain('5 + 5 = 10 元')
  })

  it('shows only the five-metre quote in the accessible transfer diagram', () => {
    const html = renderToStaticMarkup(cutting.transfer.diagram())
    expect(html).toContain('role="img"')
    expect(html).toContain(
      'aria-label="一根尚未切开的 5 米钢条。1 米卖 1 元。2 米卖 5 元。3 米卖 8 元。4 米卖 11 元。5 米卖 12 元"',
    )
    expect(html).toContain('全长 5 米')
    expect(html).toContain('整根出售得 12 元')
    for (const price of [1, 5, 8, 11, 12]) expect(html).toContain(`>${price} 元</text>`)
    expect(html).not.toMatch(/依次卖出|13 元|全长 4 米|每米单价|orange-bg/)
  })

  it('validates the transfer question on a five metre rod', () => {
    const prices = [1, 5, 8, 11, 12]
    expect(greedySale(prices)).toEqual({ pieces: [4, 1], revenue: 12 })
    expect(rod.run({ data: prices.join(' ') }).answer).toEqual({ pieces: [2, 3], revenue: 13 })
    const question = cutting.transfer
    expect(question.choices[question.correct]).toMatchObject({
      label: '2 米和 3 米',
      feedback: expect.stringContaining('13 元'),
    })
  })
})
