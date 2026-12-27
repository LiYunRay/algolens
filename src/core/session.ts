import { getAlgorithm } from './catalog'
import type { Algorithm, Values } from './model'

export function openLesson(algo: Algorithm, values: Values = { data: algo.input.sample }, position = 0) {
  const { steps } = algo.run(values)
  const index = Math.min(steps.length - 1, Math.max(0, Number.isSafeInteger(position) ? position : 0))
  // The graph parser may replace endpoints after an edit removes a vertex.
  // Keep explicit choices in sync with the picture, but leave implicit defaults implicit.
  const scene = steps[index].scene
  if (scene.kind === 'graph') {
    values = { ...values }
    if (values.start !== undefined) values.start = scene.start
    if (values.goal !== undefined) values.goal = scene.goal
  }
  return { algo, values, steps, index }
}
export function readSession(hash: string) {
  if (!hash || hash === '#') return { ...openLesson(getAlgorithm('dijkstra')), invalid: false }
  const [id, params] = hash.replace(/^#\/?/, '').split('?')
  const algo = getAlgorithm(id)
  try {
    const q = new URLSearchParams(params)
    const data = q.get('data') ?? algo.input.sample
    if (id !== algo.id || data.length > 420) throw new Error('Invalid shared data')
    const from = q.get('s'),
      to = q.get('t')
    return {
      ...openLesson(
        algo,
        { data, start: from === null ? undefined : +from, goal: to === null ? undefined : +to },
        Number(q.get('step') ?? 1) - 1,
      ),
      invalid: false,
    }
  } catch {
    return { ...openLesson(algo), invalid: true }
  }
}
export function fragment(algo: Algorithm, values: Values, position: number) {
  const q = new URLSearchParams()
  if (values.data !== algo.input.sample) q.set('data', values.data)
  if (values.start !== undefined) q.set('s', String(values.start))
  if (values.goal !== undefined) q.set('t', String(values.goal))
  if (position) q.set('step', String(position + 1))
  return '#/' + algo.id + (q.size ? '?' + q.toString() : '')
}
export function load<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('algolens:' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function save<T>(key: string, value: T) {
  try {
    localStorage.setItem('algolens:' + key, JSON.stringify(value))
  } catch {
    /* Keep playback and quizzes usable without storage. */
  }
}
