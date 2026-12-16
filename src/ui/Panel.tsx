import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CircleHelp,
  CodeXml,
  Copy,
  Lightbulb,
  ListTree,
  Timer,
  Database,
  CheckCircle2,
} from 'lucide-react'
import type { Algorithm, Step } from '../core/model'
import { sourceUrl } from '../core/catalog'

function Rich({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(【[^】]*】)/)
        .map((t, i) => (t.startsWith('【') ? <strong key={i}>{t.slice(1, -1)}</strong> : t))}
    </>
  )
}
const keywords = new Set(
  'for in while def if else break return not repeat until and or continue true false'.split(' '),
)
function syntax(text: string) {
  return text.split(/([a-zA-Z_]+|[0-9]+|∞|π)/).map((token, i, all) => {
    const kind = keywords.has(token)
      ? 'keyword'
      : /^[0-9]+$|^[∞π]$/.test(token)
        ? 'number'
        : all[i + 1]?.startsWith('(')
          ? 'fn'
          : undefined
    return kind ? (
      <span className={kind} key={i}>
        {token}
      </span>
    ) : (
      token
    )
  })
}
export function Variables({ step: s }: { step: Step }) {
  const max = Math.max(...s.table.map((r) => r.length))
  const scene = s.scene
  return (
    <div className="table-box">
      <table className={'variables ' + (max > 7 ? 'compact' : '')}>
        <tbody>
          {s.table.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => {
                const col = scene.kind === 'graph' && scene.mode !== 'traversal' && j > 0
                const className = col
                  ? scene.current === j - 1
                    ? 'hot'
                    : scene.settled.includes(j - 1)
                      ? 'done'
                      : ''
                  : i === 0
                    ? 'heading'
                    : ''
                return (
                  <td
                    key={j}
                    className={className}
                    colSpan={j === row.length - 1 ? max - row.length + 1 : 1}
                  >
                    {v}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
function Code({ algo, step, notify }: { algo: Algorithm; step: Step; notify: (msg: string) => void }) {
  const list = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    const root = list.current,
      row = root?.children[step.line - 1] as HTMLElement | undefined
    if (root && row) {
      const top = row.offsetTop
      if (top < root.scrollTop || top + row.offsetHeight > root.scrollTop + root.clientHeight)
        root.scrollTop = top - root.clientHeight * 0.45
    }
  }, [step])
  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 1800)
      return () => clearTimeout(timer)
    }
  }, [copied])
  return (
    <div className="code">
      <div className="code-bar">
        <h3>
          <CodeXml size={18} /> 伪代码
        </h3>
        <div>
          <a href={sourceUrl(algo)} target="_blank" rel="noreferrer">
            查看源码 <ArrowUpRight size={14} />
          </a>
          <button
            className="icon-btn"
            title="复制伪代码"
            aria-label="复制伪代码"
            onClick={async () => {
              if (await copy(algo.code)) {
                setCopied(true)
                notify('伪代码已复制')
              } else notify('请选中伪代码后手动复制')
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </div>
      </div>
      <div ref={list} className="code-lines" tabIndex={0} aria-label="伪代码">
        {algo.code.split('\n').map((line, i) => (
          <div key={i} className={step.line === i + 1 ? 'on' : ''}>
            <span aria-hidden="true" className="line-no">
              {i + 1}
            </span>
            <code>{syntax(line)}</code>
          </div>
        ))}
      </div>
    </div>
  )
}
const tabs = [
  ['步骤解析', ListTree],
  ['算法原理', BookOpen],
  ['小测验', CircleHelp],
] as const
function InlineHint({ children }: { children: ReactNode }) {
  return (
    <div className="insight">
      <Lightbulb size={19} />
      <p>{children}</p>
    </div>
  )
}
export function Panel({
  algo,
  step,
  index,
  notify,
  done,
  tab,
  setTab,
}: {
  algo: Algorithm
  step: Step
  index: number
  notify: (msg: string) => void
  done: () => void
  tab: number
  setTab: (tab: number) => void
}) {
  const [answer, setAnswer] = useState(-1)
  const quiz = algo.quiz,
    correct = answer === quiz.correct
  return (
    <section className="panel side">
      <div className="tabs">
        {tabs.map(([title, Icon], i) => (
          <button key={title} aria-pressed={tab === i} onClick={() => setTab(i)}>
            <Icon size={17} />
            {title}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <>
          <div className="step-info">
            <div className="explain" aria-live="polite" aria-atomic="true">
              <h3>
                <span className="step-tag">第 {index + 1} 步</span>
                {step.title}
              </h3>
              <p>
                <Rich text={step.note} />
              </p>
            </div>
            <Variables step={step} />
          </div>
          <Code algo={algo} step={step} notify={notify} />
        </>
      ) : tab === 1 ? (
        <article className="exposition">
          <h3>{algo.title}</h3>
          <small>{algo.english}</small>
          <p>{algo.summary}</p>
          <div className="costs">
            <div>
              <Timer size={17} /> 时间复杂度 <b>{algo.time}</b>
            </div>
            <div>
              <Database size={17} /> 空间复杂度 <b>{algo.space}</b>
            </div>
          </div>
          <h4>为什么有效？</h4>
          <p>{algo.insight}</p>
          <InlineHint>{algo.experiment}</InlineHint>
        </article>
      ) : (
        <article className="exposition quiz">
          <small>练习 · {algo.title}</small>
          <h3>{quiz.question}</h3>
          {quiz.choices.map((choice, i) => (
            <button
              key={i}
              aria-pressed={answer === i}
              className={'answer ' + (answer === i ? (correct ? 'right' : 'wrong') : '')}
              onClick={() => {
                setAnswer(i)
                if (quiz.correct === i) done()
              }}
            >
              <span>{String.fromCharCode(65 + i)}</span>
              {choice}
              {answer === i && correct && <CheckCircle2 size={19} />}
            </button>
          ))}
          {answer !== -1 && (
            <div className={'feedback ' + (correct ? 'right' : 'wrong')} role="status">
              <b>{correct ? '答对了，已记入学习进度' : '再试一次'}</b>
              <p>{correct ? quiz.why : algo.insight}</p>
            </div>
          )}
          <button
            className="text-btn"
            onClick={() => {
              setTab(0)
              setAnswer(-1)
            }}
          >
            回到步骤解析
          </button>
        </article>
      )}
    </section>
  )
}
