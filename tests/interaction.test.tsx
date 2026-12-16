// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import App from '../src/App'
import { all, categories, catalog, getAlgorithm } from '../src/core/catalog'
import { readSession } from '../src/core/session'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const slider = () => screen.getByRole('slider', { name: '播放进度' }) as HTMLInputElement
const seek = (value: number) => fireEvent.change(slider(), { target: { value: String(value) } })
const position = () => Number(slider().value)
const key = (key: string) => fireEvent.keyDown(document.body, { key })
function select(id: string) {
  const a = getAlgorithm(id)
  fireEvent.click(screen.getByText(categories.find((c) => c.id === a.category)!.name, { selector: 'b' }))
  fireEvent.click(within(screen.getByRole('dialog')).getByText(a.title))
}
function checkFrame() {
  const state = readSession(location.hash)
  const actual = state.steps[position() - 1]
  expect(screen.getAllByRole('slider')).toHaveLength(1)
  expect(document.querySelectorAll('.canvas')).toHaveLength(1)
  expect(document.querySelectorAll('.explain')).toHaveLength(1)
  expect(document.querySelector('h1')?.textContent).toBe(state.algo.title)
  expect(document.querySelector('.explain h3')?.textContent).toContain(actual.title)
  expect(document.querySelector('.step-tag')?.textContent).toBe('第 ' + position() + ' 步')
  expect(document.querySelector('.code-lines .on .line-no')?.textContent).toBe(String(actual.line))
  expect(document.querySelectorAll('.code-lines .on')).toHaveLength(1)
  expect(document.querySelector('.variables')?.textContent).toBe(actual.table.flat().join(''))
  expect(Number(slider().max)).toBe(state.steps.length)
}
beforeEach(() => {
  history.replaceState(null, '', '/')
  localStorage.clear()
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('navigation and synchronization', () => {
  it('switches across the entire catalog without stale canvases or controls', () => {
    render(<App />)
    expect(position()).toBe(1)
    for (const cat of categories) {
      for (const a of catalog(cat.id)) {
        select(a.id)
        checkFrame()
        expect(position()).toBe(1)
        click('下一步')
        checkFrame()
        seek(Number(slider().max))
        checkFrame()
        expect((screen.getByRole('button', { name: '下一步' }) as HTMLButtonElement).disabled).toBe(true)
        click('回到开头')
        expect(position()).toBe(1)
      }
    }
  }, 30000)
  it('repeatedly replaces graphs, random data and endpoints without duplicating players', () => {
    render(<App />)
    select('kruskal')
    for (let i = 0; i < 4; i++) {
      click('随机生成')
      click('下一步')
      checkFrame()
    }
    const custom = readSession(location.hash).values.data
    select('dijkstra')
    const start = screen.getByRole('combobox', { name: '起点' })
    fireEvent.change(start, { target: { value: '2' } })
    fireEvent.change(screen.getByRole('combobox', { name: '终点' }), { target: { value: '3' } })
    expect(readSession(location.hash).values).toEqual({ data: custom, start: 2, goal: 3 })
    checkFrame()
    expect(position()).toBe(1)
    click('自定义数据')
    const field = screen.getByRole('textbox')
    fireEvent.change(field, { target: { value: 'A B -1' } })
    click('应用数据')
    expect(screen.getByRole('alert').textContent).toContain('边权')
    fireEvent.change(field, { target: { value: 'A B 2\nB C 0\nC D 5' } })
    click('应用数据')
    checkFrame()
    key('End')
    checkFrame()
    expect(screen.getByText('C → D')).toBeTruthy()
  })
  it('restores a prior step from history, accepts a shared session and bounds malformed links', () => {
    render(<App />)
    seek(9)
    select('lcs')
    const restore = (url: string) => {
      history.replaceState(null, '', url)
      fireEvent(window, new HashChangeEvent('hashchange'))
    }
    restore('#/dijkstra?step=9')
    expect(position()).toBe(9)
    checkFrame()
    restore('#/bubble-sort?data=2+1+2&step=2')
    expect(position()).toBe(2)
    checkFrame()
    restore('#/dijkstra?step=1000')
    expect(position()).toBe(Number(slider().max))
    checkFrame()
  })
  it('searches abbreviations and closes without losing the selected frame', () => {
    render(<App />)
    click('搜索算法')
    const input = screen.getByRole('textbox')
    expect(document.activeElement).toBe(input)
    fireEvent.change(input, { target: { value: 'FFT' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(document.querySelector('h1')?.textContent).toBe('快速傅里叶变换')
    seek(4)
    click('自定义数据')
    key('ArrowRight')
    click('取消')
    expect(position()).toBe(4)
    checkFrame()
  })
})
describe('directed network and geometry interaction', () => {
  it('switches flow views at the same step, including a reverse arc, then swaps endpoints', () => {
    render(<App />)
    select('edmonds-karp')
    const trace = readSession(location.hash)
    const rev = trace.steps.findIndex(
      (s) => s.scene.kind === 'graph' && s.scene.flow?.path.some((a) => a.reverse),
    )
    seek(rev + 1)
    checkFrame()
    expect(document.querySelectorAll('.directed .edge.hot.back')).toHaveLength(1)
    click('残量图')
    expect(position()).toBe(rev + 1)
    expect(document.querySelectorAll('.directed .edge.hot.back')).toHaveLength(1)
    click('流量图')
    key('End')
    checkFrame()
    expect(document.querySelectorAll('.directed .edge.alert')).toHaveLength(2)
    click('交换源点与汇点')
    expect(position()).toBe(1)
    expect((screen.getByLabelText('源点') as HTMLSelectElement).value).toBe('5')
    key('End')
    checkFrame()
    expect(document.querySelector('.flow-info b')?.textContent).toBe('0')
    select('dinic')
    checkFrame()
    expect((screen.getByLabelText('汇点') as HTMLSelectElement).value).toBe('0')
  })
  it('separates the available reverse capacity from the actual cancellation', () => {
    render(<App />)
    select('edmonds-karp')
    seek(11)
    expect(document.querySelectorAll('.vertex .level')).toHaveLength(6)
    expect(screen.getByText('可退2')).toBeTruthy()
    click('下一步')
    expect(screen.getByText('退1')).toBeTruthy()
    click('下一步')
    expect(document.querySelector('.flow-info b')?.textContent).toBe('4')
    expect(document.querySelector('.directed .edge.back')).toBeNull()
    key('End')
    expect(screen.getByText('源点侧')).toBeTruthy()
    expect(document.querySelectorAll('.vertex .level')).toHaveLength(0)
    click('残量图')
    expect(screen.getByText('源点侧')).toBeTruthy()
    expect(document.querySelectorAll('.vertex.done')).toHaveLength(4)
  })
  it('resets endpoints for teaching examples and keeps them for manual edits', () => {
    render(<App />)
    select('spfa')
    fireEvent.change(screen.getByLabelText('起点'), { target: { value: '3' } })
    click('自定义数据')
    click('可达负环')
    click('应用数据')
    expect((screen.getByLabelText('起点') as HTMLSelectElement).value).toBe('0')
    key('End')
    expect(document.querySelector('.explain h3')?.textContent).toContain('可达负环')
    fireEvent.change(screen.getByLabelText('起点'), { target: { value: '3' } })
    click('自定义数据')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'A B 1\nB C 3\nD A -3' } })
    click('应用数据')
    expect((screen.getByLabelText('起点') as HTMLSelectElement).value).toBe('3')
    select('dinic')
    click('交换源点与汇点')
    click('自定义数据')
    click('零容量阻断')
    click('应用数据')
    expect((screen.getByLabelText('源点') as HTMLSelectElement).value).toBe('0')
    expect((screen.getByLabelText('汇点') as HTMLSelectElement).value).toBe('3')
    key('End')
    expect(document.querySelector('.flow-info b')?.textContent).toBe('0')
  })
  it('finds both maximum flow methods by their shared Chinese keyword', () => {
    render(<App />)
    click('搜索算法')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '网络流' } })
    const results = within(screen.getByRole('dialog'))
    expect(results.getByText('Edmonds-Karp 最大流')).toBeTruthy()
    fireEvent.click(results.getByText('Dinic 最大流'))
    checkFrame()
    expect(readSession(location.hash).algo.id).toBe('dinic')
  })
  it('loads and steps back from a reachable negative cycle without leaking state', () => {
    render(<App />)
    select('spfa')
    click('自定义数据')
    click('可达负环')
    click('应用数据')
    key('End')
    checkFrame()
    expect(document.querySelectorAll('.directed .edge.alert')).toHaveLength(2)
    click('上一步')
    checkFrame()
    expect(document.querySelectorAll('.directed .edge.alert')).toHaveLength(0)
    click('回到开头')
    expect(document.querySelector('.queue-strip b')?.textContent).toBe('A')
  })
  it('captures a drag as one history entry, including the final released coordinate', () => {
    render(<App />)
    select('segment-intersection')
    click('播放')
    const target = screen.getByLabelText('点 D (6, -4)')
    const svg = target.closest('svg')!
    // jsdom has no SVG screen transform. Use a 1:1 viewport and derive
    // the release position from the rendered location of point B.
    const readPoint = (el: Element) => {
      const dot = el.querySelector('.handle')!
      return {
        clientX: Number(dot.getAttribute('cx')),
        clientY: Number(dot.getAttribute('cy')),
        pointerId: 42,
        button: 0,
      }
    }
    const start = readPoint(target)
    const last = readPoint(screen.getByLabelText('点 B (8, 3)'))
    Object.defineProperty(svg, 'getScreenCTM', { value: () => ({ inverse: () => ({}) }) })
    Object.defineProperty(target, 'setPointerCapture', { value: vi.fn() })
    vi.stubGlobal(
      'DOMPoint',
      class {
        constructor(
          public x: number,
          public y: number,
        ) {}
        matrixTransform() {
          return this
        }
      },
    )
    const push = vi.spyOn(history, 'pushState')
    try {
      fireEvent.pointerDown(target, start)
      fireEvent.pointerMove(svg, { ...start, clientX: start.clientX - 75 })
      fireEvent.pointerMove(svg, { ...start, clientX: start.clientX - 120 })
      expect(screen.getByRole('button', { name: '重新播放' })).toBeTruthy()
      expect(push).not.toHaveBeenCalled()
      fireEvent.pointerUp(svg, last)
      expect(push).toHaveBeenCalledTimes(1)
      expect(screen.getByLabelText('点 D (8, 3)')).toBeTruthy()
      expect(document.querySelector('.result-label')?.textContent).toBe('单点接触')
      expect(readSession(location.hash).index).toBe(position() - 1)
      checkFrame()
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it('changes a predicate by keyboard without stepping the player and preserves the edited points', () => {
    render(<App />)
    select('collinear')
    key('End')
    expect(document.querySelector('.result-label')?.textContent).toBe('三点共线')
    fireEvent.keyDown(screen.getByLabelText('点 C (2, 1)'), { key: 'ArrowUp' })
    checkFrame()
    expect(document.querySelector('.result-label')?.textContent).toBe('三点不共线')
    expect(readSession(location.hash).values.data).toContain('2 2')
    select('point-on-segment')
    expect(readSession(location.hash).values.data).toContain('2 2')
    select('segment-intersection')
    fireEvent.change(screen.getByLabelText('几何示例'), { target: { value: '2' } })
    expect(position()).toBe(1)
    key('End')
    checkFrame()
    expect(document.querySelector('.result-label')?.textContent).toBe('共线重叠')
    expect(document.querySelectorAll('.hit')).toHaveLength(2)
    click('上一步')
    expect(document.querySelectorAll('.hit')).toHaveLength(0)
    expect(document.querySelector('.explain h3')?.textContent).toContain('逐个检查端点')
    checkFrame()
  })
})
describe('transport controls', () => {
  it('stops the timer when changing lesson, seeking, pausing, opening a modal or switching tabs', () => {
    vi.useFakeTimers()
    render(<App />)
    const advance = (ms: number) =>
      act(() => {
        vi.advanceTimersByTime(ms)
      })
    click('播放')
    advance(1451)
    expect(position()).toBe(2)
    click('暂停')
    advance(3000)
    expect(position()).toBe(2)
    click('播放')
    select('fft')
    advance(3000)
    expect(position()).toBe(1)
    click('播放')
    seek(6)
    advance(3000)
    expect(position()).toBe(6)
    click('播放')
    click('自定义数据')
    advance(3000)
    click('取消')
    expect(position()).toBe(6)
    click('播放')
    click('算法原理')
    advance(3000)
    expect(position()).toBe(6)
    click('下一步')
    expect(position()).toBe(7)
    checkFrame()
    fireEvent.change(screen.getByRole('combobox', { name: '播放速度' }), { target: { value: '4' } })
    click('播放')
    advance(365)
    expect(position()).toBe(8)
    key('End')
    click('重新播放')
    expect(position()).toBe(1)
    advance(365)
    expect(position()).toBe(2)
    checkFrame()
  })
  it('clamps step navigation, toggles focus mode and replays from the end', () => {
    render(<App />)
    key('ArrowLeft')
    expect(position()).toBe(1)
    key('ArrowRight')
    expect(position()).toBe(2)
    key('f')
    expect(screen.getAllByRole('slider')).toHaveLength(1)
    key('ArrowRight')
    key('Escape')
    expect(position()).toBe(3)
    checkFrame()
    key('End')
    key('ArrowRight')
    expect(position()).toBe(Number(slider().max))
    key(' ')
    expect(position()).toBe(1)
    click('暂停')
    checkFrame()
  })
  it('copies a URL that reconstructs the same dataset, algorithm and step', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<App />)
    select('quick-sort')
    click('随机生成')
    seek(5)
    await act(async () => {
      click('分享当前步骤')
    })
    const restored = readSession(new URL(writeText.mock.calls[0][0]).hash)
    expect(restored.index).toBe(4)
    expect(restored.algo.id).toBe('quick-sort')
    expect(restored.values.data).toBe(readSession(location.hash).values.data)
  })
  it('keeps zoom and restoring layout separate from algorithm progress', () => {
    render(<App />)
    seek(5)
    click('放大画布')
    expect(document.querySelectorAll('.magnified')).toHaveLength(1)
    click('下一步')
    click('恢复顶点布局')
    expect(document.querySelectorAll('.magnified')).toHaveLength(0)
    expect(position()).toBe(6)
    checkFrame()
    click('放大画布')
    click('还原大小')
    expect(position()).toBe(6)
  })
  it('stops playing on the last step and supports replay from that step', () => {
    vi.useFakeTimers()
    render(<App />)
    const end = Number(slider().max)
    seek(end - 1)
    click('播放')
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(position()).toBe(end)
    checkFrame()
    click('重新播放')
    expect(position()).toBe(1)
    click('暂停')
  })
  it('persists a quiz result only once even after repeated answers', () => {
    render(<App />)
    click('小测验')
    const a = getAlgorithm('dijkstra')
    fireEvent.click(screen.getByText(a.quiz.choices[0]))
    expect(localStorage.getItem('algolens:learned')).toBe(null)
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByText(a.quiz.choices[a.quiz.correct]))
    expect(JSON.parse(localStorage.getItem('algolens:learned')!)).toEqual([a.id])
    click('学习路径')
    expect(screen.getByRole('dialog').querySelectorAll('.paths section button')).toHaveLength(all.length)
  })
})
