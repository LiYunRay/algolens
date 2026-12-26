// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import App from '../src/App'
import { problemLink, problems, readProblem } from '../src/problems/catalog'
import { fragment, readSession } from '../src/core/session'
import { getAlgorithm } from '../src/core/catalog'

beforeEach(() => {
  history.replaceState(null, '', '/')
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const navigate = (hash: string) => {
  history.pushState(null, '', hash)
  fireEvent(window, new HashChangeEvent('hashchange'))
}

it('validates lab routes and falls back to a safe input', () => {
  expect(readProblem('#/problems/typo?v=-1').problem).toBe(problems[0])
  for (const p of problems) {
    for (const v of ['', '1.2', '99999', '-2', 'abc', 'NaN'])
      expect(readProblem('#/problems/' + p.id + '?v=' + v + '&view=bogus&method=9')).toMatchObject({
        value: p.parameter.initial,
        phase: 'predict',
        selected: 0,
      })
    const { min, max } = p.parameter
    for (let i = min; i <= max; i++) {
      expect(readProblem(problemLink(p, i, 'compare', 1))).toMatchObject({
        value: i,
        phase: 'compare',
        selected: 1,
      })
      const r = p.run(i)
      expect(r.prediction.choices[r.prediction.correct]?.feedback).toBeTruthy()
      expect(new Set(r.prediction.choices.map((c) => c.label)).size).toBe(r.prediction.choices.length)
      for (const { replay } of r.strategies) {
        if (!replay) continue
        const restored = readSession(fragment(getAlgorithm(replay.id), replay.values, replay.index))
        expect(restored.invalid).toBe(false)
        expect(restored.index).toBe(replay.index)
        expect(restored.algo.id).toBe(replay.id)
      }
    }
  }
})

it('compares all nonempty market intervals and distinguishes mandatory, optional and excluded days', () => {
  const p = problems.find((p) => p.id === 'market')!
  for (let loss = 0; loss <= 9; loss++) {
    const a = [2, 4, -loss, 3, 2, -6]
    const ranges = a.flatMap((_, i) =>
      a
        .slice(i)
        .map((_, k) => ({
          value: a.slice(i, i + k + 1).reduce((x, y) => x + y),
          rents: i <= 2 && i + k >= 2,
        })),
    )
    const optimum = Math.max(...ranges.map((r) => r.value))
    const choices = ranges.filter((r) => r.value === optimum)
    const r = p.run(loss)
    expect(r.prediction.correct).toBe(
      choices.every((s) => s.rents) ? 0 : choices.some((s) => s.rents) ? 1 : 2,
    )
    for (const strategy of r.strategies) expect(strategy.result).toBe(optimum + ' 百元')
  }
})

it.each(problems)('$id separates a prediction, live comparison and a fresh transfer question', (p) => {
  history.replaceState(null, '', problemLink(p))
  render(<App />)
  const slider = screen.getByRole('slider', { name: p.parameter.label })
  expect(screen.queryByText('为什么会这样？')).toBeNull()
  fireEvent.click(screen.getAllByRole('radio')[0])
  const next = p.parameter.initial === p.parameter.min ? p.parameter.max : p.parameter.min
  fireEvent.change(slider, { target: { value: next } })
  expect(screen.getByRole('button', { name: '验证预测' }).hasAttribute('disabled')).toBe(true)
  const r = p.run(next)
  fireEvent.click(screen.getAllByRole('radio')[r.prediction.correct])
  click('验证预测')
  expect(screen.getByText('预测正确')).toBeTruthy()
  const toggles = within(screen.getByRole('group', { name: '选择策略查看图解' }))
  fireEvent.click(toggles.getAllByRole('button')[1])
  expect(readProblem(location.hash)).toMatchObject({ value: next, selected: 1, phase: 'compare' })
  expect(screen.getByRole('link', { name: /回放/ })).toBeTruthy()
  fireEvent.change(slider, { target: { value: p.parameter.initial } })
  expect(screen.queryByText('预测正确')).toBeNull()
  click('恢复条件')
  expect(screen.getByText('预测正确')).toBeTruthy()
  const original = screen.getByRole('img').getAttribute('aria-label')
  click('换个情境试试')
  expect(screen.getByRole('img').getAttribute('aria-label')).not.toBe(original)
  expect(screen.queryByRole('slider')).toBeNull()
  expect(screen.queryByRole('link', { name: /回放/ })).toBeNull()
  fireEvent.click(screen.getAllByRole('radio')[(p.transfer.correct + 1) % 3])
  click('检查答案')
  expect(screen.getByText('再试一次')).toBeTruthy()
  expect(localStorage.getItem('algolens:solved-problems')).toBeNull()
  fireEvent.click(screen.getAllByRole('radio')[p.transfer.correct])
  click('检查答案')
  expect(screen.getByText('新题已通过')).toBeTruthy()
  expect(JSON.parse(localStorage.getItem('algolens:solved-problems')!)).toEqual([p.id])
  expect(localStorage.getItem('algolens:learned')).toBeNull()
  click('重新预测')
  expect(location.hash).toBe(problemLink(p, next))
  expect(screen.queryByRole('radio', { checked: true })).toBeNull()
})

it('shares the starting condition with no choices or revealed answers, even in comparison', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  history.replaceState(null, '', '#/problems/routes?v=5&view=compare&method=1')
  render(<App />)
  click('分享题目')
  expect(await screen.findByText('题目链接已复制，不含答案')).toBeTruthy()
  expect(writeText).toHaveBeenCalledWith(location.origin + '/#/problems/routes?v=5')
  expect(readProblem(location.hash).phase).toBe('compare')
})

it('isolates experiment controls and leaves the player paused when navigating out', () => {
  render(<App />)
  click('播放')
  navigate('#/problems/pipes?v=0')
  const slider = screen.getByRole('slider')
  expect(fireEvent.keyDown(slider, { key: 'ArrowRight' })).toBe(true)
  expect(fireEvent.keyDown(document.body, { key: ' ' })).toBe(true)
  expect(slider.getAttribute('aria-valuetext')).toContain('0')
  navigate('#/max-subarray?step=77')
  click('下一步')
  expect(readSession(location.hash).index).toBe(77)
  click('小测验')
  expect(fireEvent.keyDown(screen.getByRole('button', { name: /左边最大前缀/ }), { key: ' ' })).toBe(
    true,
  )
  expect(screen.getByRole('button', { name: '小测验' }).getAttribute('aria-pressed')).toBe('true')
})
