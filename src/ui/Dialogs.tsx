import { useRef, useEffect, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Circle,
  CodeXml,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { all, categories, catalog, repo } from '../core/catalog'
import type { Algorithm, Category, Values } from '../core/model'
import { Illustration } from './art'

type Choose = (a: Algorithm) => void
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector<HTMLInputElement>('input,textarea')?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            close()
        }
      }}
    >
      <div className="modal-title">
        <h2>{title}</h2>
        <button className="icon-btn" aria-label="关闭" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  )
}
export function Picker({
  category,
  choose,
  current,
}: {
  category?: Category
  choose: Choose
  current: Algorithm
}) {
  const [query, setQuery] = useState('')
  const key = query.toLowerCase().trim()
  const list = (category ? catalog(category) : all).filter((a) =>
    [
      a.id,
      a.title,
      a.english,
      ...(a.keywords ?? []),
      a.category,
      categories.find((c) => c.id === a.category)!.name,
      a.category === 'dp' ? 'DP' : '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(key),
  )
  return (
    <>
      {!category && (
        <label className="search-field">
          <Search size={19} />
          <input
            aria-label="搜索算法"
            placeholder="输入算法名、分类或缩写，如 FFT"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (!e.nativeEvent.isComposing && e.key === 'Enter' && list.length) choose(list[0])
            }}
          />
        </label>
      )}
      <div className="results">
        {list.map((a) => (
          <button
            key={a.id}
            className={'result ' + (current === a ? 'selected' : '')}
            onClick={() => choose(a)}
          >
            <span>
              <b>{a.title}</b>
              <small>{a.english}</small>
            </span>
            <span className={'level l' + a.difficulty}>{a.difficulty}</span>
            <ChevronRight size={17} />
          </button>
        ))}
        {!list.length && <p>没有匹配的算法，试试其他关键词。</p>}
      </div>
    </>
  )
}
export function Editor({
  values,
  algo,
  apply,
  close,
}: {
  values: Values
  algo: Algorithm
  apply: (v: Values) => void
  close: () => void
}) {
  const [data, setData] = useState(values.data)
  const [example, setExample] = useState(false)
  const [error, setError] = useState('')
  const spec = algo.input
  function save() {
    const next = example ? { data: data.trim() } : { ...values, data: data.trim() }
    try {
      algo.run(next)
      apply(next)
    } catch (e) {
      setError((e as Error).message)
    }
  }
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <label htmlFor="dataset">{spec.label}</label>
      <p>{spec.hint}</p>
      {spec.presets && (
        <div className="preset-list" aria-label="填入示例">
          {spec.presets.map((ex) => (
            <button
              type="button"
              key={ex.label}
              aria-pressed={data === ex.data}
              onClick={() => {
                setData(ex.data)
                setExample(true)
                setError('')
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>
      )}
      <textarea
        id="dataset"
        maxLength={420}
        value={data}
        rows={Math.min(13, Math.max(spec.sample.split('\n').length + 1, 3))}
        spellCheck={false}
        onChange={(e) => {
          setData(e.target.value)
          setError('')
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') save()
        }}
      />
      {error && <p role="alert">{error}</p>}
      <div className="form-actions">
        <button
          type="button"
          className="text-btn"
          onClick={() => {
            setData(spec.sample)
            setExample(true)
            setError('')
          }}
        >
          <RefreshCw size={15} />
          恢复示例
        </button>
        <button type="button" className="btn" onClick={close}>
          取消
        </button>
        <button type="submit" className="btn primary">
          应用数据
        </button>
      </div>
    </form>
  )
}
export function Paths({ learned, choose }: { learned: string[]; choose: Choose }) {
  return (
    <div className="paths">
      <p>按每个主题内的顺序探索。答对小测验后，本浏览器会记住你的进度。</p>
      {categories.map((c) => {
        const items = catalog(c.id)
        return (
          <section key={c.id}>
            <Illustration type={c.id} />
            <div>
              <h3>
                {c.name}
                <small>
                  {items.filter((a) => learned.includes(a.id)).length} / {items.length}
                </small>
              </h3>
              <p>{c.intro}</p>
              <div>
                {items.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => choose(a)}
                    className={learned.includes(a.id) ? 'complete' : ''}
                  >
                    {learned.includes(a.id) ? <CheckCircle2 size={15} /> : <Circle size={14} />}
                    {a.title}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}
export function Contribute() {
  return (
    <div className="contribute">
      <p>
        每个算法由输入规则、算法步骤和一份中文讲解组成。可以从修正一句解释开始，也可以添加新的可视化。
      </p>
      <ol>
        <li>
          <b>在本地运行</b>
          <p>
            Fork 仓库并克隆到本地，使用 Node.js 24 运行 <code>npm ci</code> 和 <code>npm run dev</code>。
          </p>
        </li>
        <li>
          <b>添加算法模块</b>
          <p>
            在 <code>src/algorithms/分类/</code> 内新建模块。用 <code>defineAlgorithm</code>{' '}
            声明算法，在关键操作后保存画面快照。平台会自动收录默认导出。
          </p>
        </li>
        <li>
          <b>验证并提交</b>
          <p>
            补充一个已知答案和边界测试，运行 <code>npm run check</code>。在 GitHub 提交 Pull
            Request，附上示例数据和教学目标。
          </p>
        </li>
      </ol>
      <div className="contribution-links">
        <a
          href={repo + '/blob/main/CONTRIBUTING.md'}
          className="btn primary"
          target="_blank"
          rel="noreferrer"
        >
          <CodeXml size={17} />
          开发指南
          <ArrowUpRight size={15} />
        </a>
        <a className="btn" href={repo + '/issues'} target="_blank" rel="noreferrer">
          反馈问题 <ArrowRight size={16} />
        </a>
      </div>
    </div>
  )
}
