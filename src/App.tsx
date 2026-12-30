import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Keyboard,
  Moon,
  Search,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react'
import { all, catalog, categories, getAlgorithm, repo } from './core/catalog'
import { fragment, load, save } from './core/session'
import type { Algorithm, Category, Values } from './core/model'
import { Logo, Github, Illustration } from './ui/art'
import { Contribute, Editor, Modal, Paths, Picker } from './ui/Dialogs'
import { Panel, copy, Variables } from './ui/Panel'
import { useLab } from './ui/useLab'
import { Player } from './ui/Player'
import ProblemLab from './ui/ProblemLab'
import { experimentOrigin, isProblem, readProblem } from './problems/catalog'
import { benchPath, isBench, readBench } from './problems/bench'
import DistributionLab from './ui/DistributionLab'

type Dialog = 'search' | 'select' | 'edit' | 'paths' | 'guide' | 'shortcuts' | 'share'
const titles: Record<Dialog, string> = {
  search: '搜索算法',
  select: '切换算法',
  edit: '自定义数据',
  paths: '学习路径',
  guide: '贡献指南',
  shortcuts: '键盘快捷键',
  share: '分享此步骤',
}
const keys = [
  ['Space', '播放或暂停'],
  ['← / →', '上一步或下一步'],
  ['↑ ↓ ← → / Esc', '移动或取消选中几何点'],
  ['Home / End', '跳到首步或末步'],
  ['F', '切换专注模式'],
  ['/', '搜索算法'],
  ['Esc', '关闭弹窗或退出专注模式'],
]
function App() {
  const scrollTarget = useRef<string | null>(null)
  const [route, setRoute] = useState(() => location.hash)
  const inLab = isProblem(route)
  const inBench = isBench(route)
  const labTitle = inBench
    ? readBench(route).study.title
    : inLab
      ? readProblem(route).problem.title
      : null
  const lesson = useLab()
  const returnToLab = inLab ? null : experimentOrigin(route)
  function enterLab() {
    if (inLab) return
    pause()
    if (returnToLab && history.state?.labOrigin === returnToLab) history.back()
    else location.hash = returnToLab ?? benchPath
  }
  const {
    algo,
    steps,
    values,
    index,
    sessionId,
    running,
    speed,
    pause,
    jump,
    play,
    setSpeed,
    tab,
    setTab,
    editPoints,
    openLessonAtStart,
  } = lesson
  const step = steps[index],
    total = steps.length
  const [pickerCategory, setPickerCategory] = useState<Category>(algo.category)
  const [expanded, setExpanded] = useState(false)
  const [night, setNight] = useState(() => load('night', false))
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [learned, setLearned] = useState<string[]>(() => {
    const raw = load<string[]>('learned', [])
    return Array.isArray(raw) ? raw : []
  })
  const [message, setMessage] = useState('')
  const [link, setLink] = useState('')
  const category = categories.find((c) => c.id === pickerCategory)!
  const close = () => setDialog(null)
  const open = (d: Dialog) => {
    pause()
    setDialog(d)
  }
  function start(next: Algorithm, input?: Values) {
    openLessonAtStart(next, input)
    setRoute(location.hash)
    close()
  }
  function choose(next: Algorithm) {
    if (inLab) {
      close()
      location.hash = fragment(next, { data: next.input.sample }, 0)
      return
    }
    if (next.id === algo.id) {
      close()
      return
    }
    // Only reuse user data between lessons with a shared input schema.
    const same = next.input === algo.input
    start(next, same ? values : undefined)
  }
  function switchCategory(id: Category) {
    setPickerCategory(id)
    open('select')
  }
  function markLearned() {
    const list = [...new Set([...learned, algo.id])]
    save('learned', list)
    setLearned(list)
  }
  async function share(hash: string) {
    pause()
    const url = window.location.href.split('#')[0] + hash
    if (await copy(url))
      setMessage(
        inBench
          ? '已复制实验链接，包含本批数据和当前样本'
          : inLab
            ? '题目链接已复制，不含答案'
            : '已复制当前步骤的分享链接',
      )
    else {
      setLink(url)
      open('share')
    }
  }
  useEffect(() => {
    if (lesson.invalid) setMessage('分享数据无效，已载入默认示例')
  }, [lesson.invalid])
  useEffect(() => {
    if (message) {
      const timer = window.setTimeout(() => setMessage(''), 2500)
      return () => clearTimeout(timer)
    }
  }, [message])
  useEffect(() => {
    document.documentElement.dataset.theme = night ? 'dark' : 'light'
    save('night', night)
  }, [night])
  useEffect(() => {
    document.title = (labTitle ?? algo.title) + ' · AlgoLens 算法实验室'
  }, [algo, labTitle])
  useLayoutEffect(() => {
    if (scrollTarget.current) {
      document.querySelector(scrollTarget.current)?.scrollIntoView?.({ block: 'start' })
      scrollTarget.current = null
    }
  }, [route])
  useEffect(() => {
    const onHash = (event: HashChangeEvent) => {
      const origin = experimentOrigin(location.hash)
      const previous = event.oldURL ? new URL(event.oldURL).hash : ''
      if (origin && previous === origin) scrollTarget.current = '.lab-return'
      else if (isBench(location.hash) && experimentOrigin(previous) === location.hash)
        scrollTarget.current = '#sample'
      if (origin && previous === origin) history.replaceState({ labOrigin: origin }, '', location.href)
      setRoute(location.hash)
      close()
      setExpanded(false)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (dialog || e.isComposing || e.defaultPrevented) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open('search')
        return
      }
      if (e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'Escape') {
        setExpanded(false)
        return
      }
      if (
        (e.target as HTMLElement)?.matches(
          'textarea, input:not([type=range]), select, [contenteditable]',
        )
      )
        return
      if (inLab && e.key !== '/') return
      if (e.key === ' ' && (e.target as Element)?.closest?.('button, a, [role=button]')) return
      if (e.repeat && [' ', 'f', 'F'].includes(e.key)) {
        e.preventDefault()
        return
      }
      switch (e.key.toLowerCase()) {
        case ' ':
          play()
          break
        case 'arrowleft':
          jump(index - 1)
          break
        case 'arrowright':
          jump(index + 1)
          break
        case 'home':
          jump(0)
          break
        case 'end':
          jump(total - 1)
          break
        case '/':
          open('search')
          break
        case 'f':
          setExpanded((v) => !v)
          break
        case '?':
          open('shortcuts')
          break
        default:
          return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  return (
    <>
      <header inert={expanded}>
        <div className="wrapper header-content">
          <a className="brand" href="./" aria-label="AlgoLens 首页">
            <Logo />
            AlgoLens
          </a>
          <nav aria-label="主导航">
            <button aria-current={inLab ? undefined : 'page'} onClick={() => open('search')}>
              算法目录
            </button>
            <button aria-current={inLab ? 'page' : undefined} onClick={enterLab}>
              问题实验室
            </button>
            <button onClick={() => open('paths')}>学习路径</button>
            <button onClick={() => open('guide')}>贡献指南</button>
          </nav>
          <div className="header-tools">
            <button className="search-btn" aria-label="搜索算法" onClick={() => open('search')}>
              <Search size={17} />
              <span>搜索算法...</span>
              <kbd>/</kbd>
            </button>
            <button
              aria-label={night ? '切换浅色模式' : '切换深色模式'}
              title={night ? '切换浅色模式' : '切换深色模式'}
              className="icon-btn"
              onClick={() => setNight((v) => !v)}
            >
              {night ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <span className="separator" />
            <a
              className="icon-btn"
              href={repo}
              target="_blank"
              rel="noreferrer"
              title="GitHub 仓库"
              aria-label="GitHub 仓库"
            >
              <Github />
            </a>
          </div>
        </div>
      </header>
      {inBench ? (
        <DistributionLab key={route} hash={route} share={share} />
      ) : inLab ? (
        <ProblemLab key={route} hash={route} share={share} />
      ) : (
        <main className={'wrapper' + (expanded ? ' expanded' : '')}>
          {returnToLab && !expanded && (
            <button className="text-btn lab-return" onClick={enterLab}>
              <ArrowLeft size={16} />
              返回问题实验室
            </button>
          )}
          <div className="categories" aria-label="算法分类">
            {categories.map((c) => (
              <button
                key={c.id}
                aria-pressed={c.id === algo.category}
                onClick={() => switchCategory(c.id)}
                aria-haspopup="dialog"
                title={'选择' + c.name + '中的算法'}
                className={'category ' + c.id}
              >
                <span className="category-text">
                  <b>{c.name}</b>
                  <small>
                    {catalog(c.id).length} 个算法 <ChevronRight size={13} />
                  </small>
                </span>
                <Illustration type={c.id} />
              </button>
            ))}
          </div>
          <div className="lesson-heading">
            <div className="lesson-id">
              <h1>
                <button title="切换算法" onClick={() => switchCategory(algo.category)}>
                  {algo.title}
                  <ChevronDown size={22} strokeWidth={2.4} />
                </button>
              </h1>
              <span className={'level l' + algo.difficulty}>{algo.difficulty}</span>
              <span className="cost" title="时间复杂度">
                <Clock3 size={15} />
                {algo.time}
              </span>
            </div>
            <div className="actions">
              <button className="btn edit" onClick={() => open('edit')}>
                <SlidersHorizontal size={16} />
                自定义数据
              </button>
              <button
                className="btn"
                onClick={() => start(algo, { ...values, data: algo.input.random() })}
              >
                <Shuffle size={16} />
                随机生成
              </button>
              <button
                className="btn share"
                onClick={() => share(fragment(algo, values, index))}
                title="分享当前步骤"
                aria-label="分享当前步骤"
              >
                <Share2 size={16} />
                <span>分享</span>
              </button>
            </div>
          </div>
          <div className="workspace">
            <Player
              key={algo.category === 'graph' ? 'graph-' + values.data : 'player-' + sessionId}
              scene={step.scene}
              running={running}
              onToggle={play}
              position={index}
              total={total}
              speed={speed}
              onSpeed={setSpeed}
              jump={jump}
              label={algo.english}
              data={values.data}
              inputSpec={algo.input}
              alternative={algo.alternative}
              switchMethod={(id) => choose(getAlgorithm(id))}
              chooseExample={(data) => start(algo, { data })}
              editPoints={editPoints}
              endpoints={(startAt, goal) => start(algo, { ...values, start: startAt, goal })}
              expanded={expanded}
              expand={() => setExpanded((v) => !v)}
              pause={pause}
            />
            {expanded ? (
              <section className="focus-description">
                <b>{step.title}</b> {step.note.replace(/[【】]/g, '')}{' '}
                <div className="portrait-table">
                  <Variables step={step} />
                </div>
                <button className="icon-btn" aria-label="退出专注" onClick={() => setExpanded(false)}>
                  <X size={17} />
                </button>
              </section>
            ) : (
              <Panel
                key={'panel-' + sessionId}
                algo={algo}
                step={step}
                index={index}
                tab={tab}
                setTab={setTab}
                notify={setMessage}
                done={markLearned}
              />
            )}
          </div>
          <footer>
            <div>
              <button onClick={() => open('shortcuts')}>
                <Keyboard size={17} />
                快捷键
              </button>
              <span>
                <kbd>Space</kbd>播放 / 暂停
              </span>
              <span>
                <kbd>←</kbd>
                <kbd>→</kbd>单步
              </span>
            </div>
            <button onClick={() => open('paths')}>
              学习进度{' '}
              <b>
                {learned.filter((id) => all.some((a) => a.id === id)).length} / {all.length}
              </b>
              <ChevronRight size={14} />
            </button>
          </footer>
        </main>
      )}
      {dialog && (
        <Modal
          title={
            dialog === 'select'
              ? category.name
              : dialog === 'share' && inLab
                ? inBench
                  ? '分享实验'
                  : '分享题目'
                : titles[dialog]
          }
          close={close}
          wide={dialog === 'paths'}
        >
          {(dialog === 'search' || dialog === 'select') && (
            <Picker
              category={dialog === 'select' ? pickerCategory : undefined}
              current={algo}
              choose={choose}
            />
          )}
          {dialog === 'edit' && (
            <Editor values={values} algo={algo} close={close} apply={(v) => start(algo, v)} />
          )}
          {dialog === 'paths' && <Paths learned={learned} choose={choose} />}
          {dialog === 'guide' && <Contribute />}
          {dialog === 'shortcuts' && (
            <div className="keys">
              {keys.map(([k, v]) => (
                <div key={k}>
                  {v}
                  <kbd>{k}</kbd>
                </div>
              ))}
            </div>
          )}
          {dialog === 'share' && (
            <label>
              {inBench
                ? '复制链接可复现当前实验、批次和样本。'
                : inLab
                  ? '复制下方链接分享题目和当前条件，不含答案。'
                  : '复制下方链接即可分享当前输入和步骤。'}
              <input className="url" readOnly value={link} onFocus={(e) => e.target.select()} />
            </label>
          )}
        </Modal>
      )}
      {message && (
        <div role="status" className="toast">
          <Check size={17} />
          {message}
        </div>
      )}
    </>
  )
}
export default App
