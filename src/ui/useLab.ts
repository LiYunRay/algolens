import { useEffect, useReducer, useRef } from 'react'
import type { Algorithm, Values, Point } from '../core/model'
import { fragment, openLesson, readSession } from '../core/session'
import { isProblem } from '../problems/catalog'

type State = ReturnType<typeof readSession> & {
  running: boolean
  speed: number
  sessionId: number
  tab: number
}
type Command =
  | { type: 'open'; lesson: ReturnType<typeof readSession> }
  | { type: 'tab'; tab: number }
  | { type: 'edit'; lesson: ReturnType<typeof openLesson> }
  | { type: 'toggle' | 'pause' }
  | { type: 'tick'; sessionId: number; index: number }
  | { type: 'seek'; index: number }
  | { type: 'speed'; speed: number }

function initial(): State {
  return {
    ...readSession(isProblem(location.hash) ? '' : location.hash),
    running: false,
    speed: 1,
    sessionId: 0,
    tab: 0,
  }
}
// All controls operate on this single step index. A queued tick belongs to one
// specific session and position, so it cannot advance a new lesson or a paused one.
function reduce(s: State, a: Command): State {
  const last = s.steps.length - 1
  switch (a.type) {
    case 'open':
      return { ...a.lesson, running: false, speed: s.speed, sessionId: s.sessionId + 1, tab: 0 }
    case 'edit':
      return { ...s, ...a.lesson, tab: 0, running: false, invalid: false }
    case 'tab':
      return { ...s, tab: a.tab, running: a.tab === 0 && s.running }
    case 'toggle':
      return { ...s, index: s.index === last ? 0 : s.index, running: !s.running, tab: 0 }
    case 'pause':
      return s.running ? { ...s, running: false } : s
    case 'tick':
      if (!s.running || s.sessionId !== a.sessionId || s.index !== a.index) return s
      return { ...s, index: Math.min(last, s.index + 1), running: s.index + 1 < last }
    case 'seek':
      return { ...s, index: Math.min(last, Math.max(0, a.index)), running: false, tab: 0 }
    case 'speed':
      return { ...s, speed: a.speed }
  }
}
// A link from an experiment carries its return address through scrubbing, but
// a regular share link contains just this algorithm, its data and the step.
function replayFragment(s: State) {
  const hash = fragment(s.algo, s.values, s.index)
  const back = new URLSearchParams(location.hash.split('?')[1]).get('from')
  return back && isProblem(back)
    ? hash + (hash.includes('?') ? '&' : '?') + 'from=' + encodeURIComponent(back)
    : hash
}
export function useLab() {
  const [s, dispatch] = useReducer(reduce, undefined, initial)
  const { running, speed, index, sessionId } = s
  const pause = () => dispatch({ type: 'pause' })
  const play = () => dispatch({ type: 'toggle' })
  const jump = (index: number) => dispatch({ type: 'seek', index })
  const setSpeed = (speed: number) => dispatch({ type: 'speed', speed })
  const setTab = (tab: number) => dispatch({ type: 'tab', tab })
  const editOrigin = useRef<string | null>(null)
  function editPoints(points: Point[], final: boolean) {
    if (s.steps[s.index].scene.kind !== 'predicate') return
    const data = points.map((p) => p.join(' ')).join('\n')
    const lesson = openLesson(s.algo, { data }, Number.MAX_SAFE_INTEGER)
    if (!editOrigin.current) editOrigin.current = fragment(s.algo, s.values, s.index)
    if (final) {
      const url = fragment(lesson.algo, lesson.values, lesson.index)
      history.replaceState(null, '', editOrigin.current)
      if (editOrigin.current !== url) history.pushState(null, '', url)
      editOrigin.current = null
    }
    dispatch({ type: 'edit', lesson })
  }
  function openLessonAtStart(next: Algorithm, values?: Values) {
    editOrigin.current = null
    const lesson = openLesson(next, values)
    const url = fragment(lesson.algo, lesson.values, 0)
    const previous = replayFragment(s)
    // A change of dataset is one history entry. Scrubbing never floods history.
    if (previous !== location.hash) history.replaceState(null, '', previous)
    if (url !== previous) history.pushState(null, '', url)
    dispatch({ type: 'open', lesson: { ...lesson, invalid: false } })
  }
  useEffect(() => {
    function restore() {
      editOrigin.current = null
      if (isProblem(location.hash)) dispatch({ type: 'pause' })
      else dispatch({ type: 'open', lesson: readSession(location.hash) })
    }
    function hidden() {
      if (document.hidden) dispatch({ type: 'pause' })
    }
    window.addEventListener('hashchange', restore)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('hashchange', restore)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])
  useEffect(() => {
    if (!running) return
    const id = window.setTimeout(() => dispatch({ type: 'tick', sessionId, index }), 1450 / speed)
    return () => window.clearTimeout(id)
  }, [running, speed, index, sessionId])
  useEffect(() => {
    if (running || editOrigin.current || isProblem(location.hash) || s.invalid) return
    const hash = replayFragment(s)
    if (location.hash !== hash && (location.hash || s.index)) history.replaceState(null, '', hash)
  }, [s, running])
  return { ...s, play, pause, jump, setSpeed, setTab, editPoints, openLessonAtStart }
}
