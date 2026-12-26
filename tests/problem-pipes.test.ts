import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import pipes from '../src/problems/pipes'
import { getAlgorithm } from '../src/core/catalog'
import { flowSpec } from '../src/core/directed'
import { indices } from '../src/core/model'

describe('pipe capacity experiment', () => {
  it('describes the new shipping constraints without revealing the answer or water network', () => {
    const svg = renderToStaticMarkup(pipes.transfer.diagram())
    expect(svg).toContain('role="img"')
    const description = svg.match(/aria-label="([^"]+)"/)?.[1]
    expect(description).toContain('仓库每小时最多发 5 箱')
    expect(description).toContain('一号线从每小时 3 箱扩到 6 箱')
    expect(description).toContain('二号线仍为每小时 3 箱')
    expect(description).toContain('收货站不限量')
    expect(svg).toContain('3 → 6 箱')
    expect(svg).not.toMatch(/水源|水厂|管道|最小割|增广|BFS|瓶颈|送达 5 箱|答案/)
  })
  it.each(indices(7))('checks the prediction against all 16 cuts at capacity %i', (x) => {
    const { prediction, strategies, diagram } = pipes.run(x)
    const { choices, correct } = prediction
    expect(new Set(choices.map((c) => c.label)).size).toBe(3)
    expect(choices.every((c) => c.feedback.length > 0)).toBe(true)
    const preview = renderToStaticMarkup(diagram(null))
    expect(preview).not.toMatch(/最小割|第1轮|停止|流量/)
    for (const s of strategies) {
      const { id, values, index } = s.replay!
      const { edges } = flowSpec.parse(values)
      expect(edges[0]).toEqual([0, 1, x])
      const capacities = indices(16).map((mask) => {
        const sourceSide = (v: number) => v === 0 || !!(mask & (1 << (v - 1)))
        return edges.reduce((sum, [a, b, c]) => sum + (sourceSide(a) && !sourceSide(b) ? c : 0), 0)
      })
      const best = Math.min(...capacities)
      expect(best).toBe(Math.min(x + 2, 5))
      expect(choices[correct].label).toBe(best + ' 吨')
      expect(s.result).toBe(best + ' 吨/分')
      const { answer, steps } = getAlgorithm(id).run(values)
      expect(answer).toMatchObject({ total: best, capacity: best, cut: x <= 3 ? [0, 1] : [5, 6] })
      const frame = steps[index].scene
      if (frame.kind !== 'graph' || !frame.flow) throw Error('missing replay frame')
      expect(frame.flow.amount).toBeGreaterThan(0)
      expect(frame.flow.path.some((a) => a.reverse)).toBe(x > 0 && x < 5)
    }
  })
  it('shows the same flow with different BFS batches, including the final failed search', () => {
    const { strategies, diagram } = pipes.run(3)
    expect(strategies.map((s) => s.replay!.id)).toEqual(['edmonds-karp', 'dinic'])
    expect(strategies[0].detail).toContain('4 轮（含末次失败）')
    expect(strategies[1].detail).toContain('3 轮（含末次失败）')
    expect(renderToStaticMarkup(diagram(0))).toContain('第1轮 +2　第2轮 +1　第3轮 +2　第4轮 停止')
    expect(renderToStaticMarkup(diagram(1))).toContain('第1轮 +2 +1　第2轮 +2　第3轮 停止')
  })
})
