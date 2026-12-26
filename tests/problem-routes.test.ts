import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getAlgorithm } from '../src/core/catalog'
import routes from '../src/problems/routes'

describe('commute experiment', () => {
  it('compares physical routes even when both algorithms return the same route', () => {
    const { min, max } = routes.parameter
    for (let direct = min; direct <= max; direct++) {
      const {
        strategies: [bfs, dijkstra],
        prediction,
      } = routes.run(direct)
      const via = 2 + 3
      expect(bfs.result).toBe(`${direct} 分钟`)
      expect(bfs.detail).toBe('A → C · 1 段 · 中途 0 站')
      expect(dijkstra.result).toBe(`${Math.min(direct, via)} 分钟`)
      expect(dijkstra.detail).toBe(direct <= via ? bfs.detail : 'A → B → C · 2 段 · 中途 1 站')
      expect(prediction.choices[prediction.correct].label).toBe(
        direct < via ? '直达更快' : direct === via ? '两条一样快' : '经 B 更快',
      )
    }
  })

  it('replays discovery and the decisive comparison, including an early settlement', () => {
    for (const direct of [1, 3, 5, 9]) {
      const [bfs, dijkstra] = routes.run(direct).strategies.map(({ replay }) => {
        const { id, values, index } = replay!
        const trace = getAlgorithm(id).run(values)
        return { frame: trace.steps[index], answer: trace.answer }
      })
      // B was visited before C, but B was not the parent of C.
      expect(bfs.answer).toEqual([0, 1, 2])
      expect(bfs.frame.scene).toMatchObject({ current: 0, focus: 2, frontier: [1, 2] })
      expect(dijkstra.frame.title).toBe(
        direct === 1 ? '确定顶点 C 的最短距离' : direct > 5 ? '更新顶点 C 的距离' : '保留顶点 C 的距离',
      )
      expect(dijkstra.answer).toMatchObject({ path: direct > 5 ? [0, 1, 2] : [0, 2] })
    }
  })

  it('withholds the solution until a strategy is selected and handles ties', () => {
    const { diagram } = routes.run(9)
    const preview = renderToStaticMarkup(diagram(null))
    expect(preview).toContain('A 至 C 9 分钟')
    expect(preview).not.toMatch(/选中|BFS|Dijkstra|→/)
    expect(renderToStaticMarkup(diagram(0))).toContain('BFS 选中 A → C')
    expect(renderToStaticMarkup(diagram(1))).toContain('Dijkstra 选中 A → B → C')
    const tie = routes.run(5)
    expect(tie.insight).toContain('仅在更快时改路')
    expect(renderToStaticMarkup(tie.diagram(1))).toContain('Dijkstra 选中 A → C')
  })

  it('includes all outcomes and explains why equal travel times change the guarantee', () => {
    expect(routes.presets.map((p) => routes.run(p.value).prediction.correct).sort()).toEqual([0, 1, 2])
    const { transfer } = routes
    expect(transfer.choices[transfer.correct].feedback).toContain('总车程等于路段数乘以 4')
    expect(routes.run(routes.parameter.initial).insight).toContain('边权非负')
  })

  it('describes both unmarked routes on the transfer map with no previous campus times', () => {
    const map = renderToStaticMarkup(routes.transfer.diagram())
    expect(map).toContain('role="img"')
    expect(map).toContain(
      'aria-label="北校区，从北门 A 到操场 E。A 至 B 4 分钟，B 至 E 4 分钟，A 至 C 4 分钟，C 至 D 4 分钟，D 至 E 4 分钟"',
    )
    expect(map.match(/<line /g)).toHaveLength(5)
    expect(map.match(/4 分钟<\/text>/g)).toHaveLength(5)
    expect(map).not.toMatch(/图书馆|湖心岛|体育馆|选中|BFS|Dijkstra|→|最快|stroke-dasharray/)
  })
})
