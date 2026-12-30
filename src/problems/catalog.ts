import { benchLink, isBench, readBench } from './bench'
import routes from './routes'
import cutting from './cutting'
import market from './market'
import pipes from './pipes'
import type { Problem } from './model'

export const problems: Problem[] = [routes, cutting, market, pipes]
export const isProblem = (hash: string) => /^#\/problems(?:[/?]|$)/.test(hash)

// Restore only internal problem links. An externally opened replay has no
// lab entry behind it, so it uses the canonical setup instead of history.back.
export function experimentOrigin(hash: string) {
  const from = new URLSearchParams(hash.split('?')[1]).get('from')
  if (!from || !isProblem(from)) return null
  if (isBench(from)) return benchLink(readBench(from))
  const { problem, value, phase, selected } = readProblem(from)
  return problemLink(problem, value, phase, selected)
}

export type Phase = 'predict' | 'compare' | 'transfer'
export type ProblemLocation = {
  problem: Problem
  value: number
  phase: Phase
  selected: 0 | 1
}

export function readProblem(hash: string): ProblemLocation {
  const [path, search] = hash.split('?')
  const problem = problems.find((p) => path === '#/problems/' + p.id) ?? problems[0]
  const params = new URLSearchParams(search)
  const { min, max, initial } = problem.parameter
  const input = params.get('v')
  const value = input && /^\d+$/.test(input) && +input >= min && +input <= max ? +input : initial
  const phase = params.get('view')
  return {
    problem,
    value,
    phase: phase === 'compare' || phase === 'transfer' ? phase : 'predict',
    selected: params.get('method') === '1' ? 1 : 0,
  }
}

// The URL carries the setup only. A learner’s choices never travel to classmates.
export function problemLink(
  p: Problem,
  v = p.parameter.initial,
  phase: Phase = 'predict',
  method: 0 | 1 = 0,
) {
  const params = new URLSearchParams({ v: String(v) })
  if (phase !== 'predict') {
    params.set('view', phase)
    if (method) params.set('method', '1')
  }
  return '#/problems/' + p.id + '?' + params.toString()
}
