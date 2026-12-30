// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../src/App'
import { benchPath, readBench, studies } from '../src/problems/bench'
import { experimentOrigin } from '../src/problems/catalog'
import { readSession } from '../src/core/session'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  history.replaceState(null, '', '/')
})
function open(hash: string) {
  history.replaceState(null, '', hash)
  render(<App />)
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const state = () => readBench(location.hash)

it('finds strict single-case exceptions and an actual change of leader without resampling', () => {
  const spy = vi.spyOn(studies[0], 'measure')
  open(benchPath)
  const runs = spy.mock.calls.length
  expect(runs).toBe(50)
  click('第 6 个样本，反例')
  expect(screen.getByText(/快速排序比归并排序少 5 次/)).toBeTruthy()
  click('下个反例')
  expect(state().trial).toBe(8)
  click('下一个样本')
  click('下一个样本')
  expect(state().trial).toBe(0)
  click('上一个样本')
  expect(state().trial).toBe(9)
  click('查看反例')
  expect(state().trial).toBe(0)
  click(/试试随机乱序 50%/)
  expect(screen.getByText('27.75')).toBeTruthy()
  click(/试试随机乱序 60%/)
  expect(screen.getByText('28.52')).toBeTruthy()
  click(/^近乎有序，/)
  expect(state()).toMatchObject({ group: 1, other: 0 })
  click('原数组写入')
  expect(screen.queryByText(/下个反例/)).toBeNull()
  expect(spy).toHaveBeenCalledTimes(runs)
  click(/换一批/)
  expect(spy).toHaveBeenCalledTimes(2 * runs)
  expect(state()).toMatchObject({ batch: 2, trial: 0, group: 1, other: 0, metric: 1 })
})
it.each(studies)('round trips every replay link with identical input for $id', (study) => {
  open(benchPath + '?study=' + study.id + '&sample=7&batch=3&metric=1&pct=20')
  const { size, group } = state()
  const input = study.sample(size, study.groups[group].id, 27)
  const table = within(screen.getByRole('table'))
  for (const { name, id, replay } of study.methods) {
    const a = table.queryByRole('link', { name: '回放' + name + '当前样本' })
    if (replay === false) {
      expect(a).toBeNull()
      continue
    }
    const hash = a!.getAttribute('href')!
    expect(experimentOrigin(hash)).toBe(location.hash)
    const lesson = readSession(hash)
    expect(lesson.invalid).toBe(false)
    expect(lesson.algo.id).toBe(id)
    expect(lesson.values.data).toBe(input)
  }
})
