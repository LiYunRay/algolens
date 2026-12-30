import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BusFront,
  Check,
  CircleCheck,
  Droplets,
  Lightbulb,
  RotateCcw,
  Scissors,
  Share2,
  Store,
} from 'lucide-react'
import { getAlgorithm } from '../core/catalog'
import { fragment, load, save } from '../core/session'
import { isProblem, problemLink, problems, readProblem, type Phase } from '../problems/catalog'
import { benchPath } from '../problems/bench'
import type { Question, Strategy } from '../problems/model'

const icons = { routes: BusFront, cutting: Scissors, market: Store, pipes: Droplets }
const phases = ['predict', 'compare', 'transfer'] as const
const phaseNames = ['先预测', '比策略', '试新题']

function Answers({
  question,
  pick,
  choose,
  checked,
}: {
  question: Question
  pick: number | null
  choose: (choice: number) => void
  checked: boolean
}) {
  return (
    <fieldset className="lab-answers">
      <legend>{question.prompt}</legend>
      {question.choices.map(({ label }, i) => (
        <label
          key={i}
          className={
            checked && i === pick ? (pick === question.correct ? 'lab-success' : 'lab-miss') : ''
          }
        >
          <input
            type="radio"
            name="experiment-answer"
            value={i}
            checked={i === pick}
            onChange={() => choose(i)}
            disabled={checked && pick === question.correct}
          />
          <span>{String.fromCharCode(65 + i)}</span>
          {label}
        </label>
      ))}
    </fieldset>
  )
}

function Replay({ strategy, back }: { strategy: Strategy; back: string }) {
  const to = strategy.replay
  if (!to) return null
  const hash = fragment(getAlgorithm(to.id), to.values, to.index)
  return (
    <a
      className="text-btn lab-replay"
      href={hash + (hash.includes('?') ? '&' : '?') + 'from=' + encodeURIComponent(back)}
      aria-label={'回放' + strategy.name + '关键步骤'}
    >
      回放关键步骤 <ArrowUpRight size={16} />
    </a>
  )
}

type Guess = { value: number; choice: number }
function savedGuess(): Guess | null {
  const g = history.state?.prediction
  return Number.isInteger(g?.value) && Number.isInteger(g?.choice) ? g : null
}

export default function ProblemLab({ hash, share }: { hash: string; share: (hash: string) => void }) {
  const initial = readProblem(hash)
  const { problem: p } = initial,
    param = p.parameter
  const [value, setValue] = useState(initial.value)
  const [phase, setPhase] = useState<Phase>(initial.phase)
  const [selected, setSelected] = useState<0 | 1>(initial.selected)
  const [guess, setGuess] = useState<Guess | null>(savedGuess)
  const [pick, setPick] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [done, setDone] = useState<string[]>(() => {
    const list = load<unknown>('solved-problems', [])
    return Array.isArray(list)
      ? problems.filter((item) => list.includes(item.id)).map((item) => item.id)
      : []
  })
  const current = problems.indexOf(p)
  const next = problems[(current + 1) % problems.length]
  const experiment = useMemo(() => p.run(value), [p, value])
  const { prediction, strategies } = experiment
  const previous = useMemo(
    () =>
      guess && guess.value !== value && guess.value >= param.min && guess.value <= param.max
        ? p.run(guess.value)
        : null,
    [guess, value, p, param],
  )
  const original = guess?.value === value ? prediction.choices[guess.choice] : undefined
  const comparing = phase === 'compare',
    predicting = phase === 'predict'
  const transferring = phase === 'transfer'
  const correct = checked && pick === p.transfer.correct
  const canonical = problemLink(p, value, phase, selected)
  const board = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (isProblem(location.hash)) history.replaceState({ prediction: guess }, '', canonical)
  }, [canonical, guess])

  function changePhase(nextPhase: Phase) {
    setPick(null)
    setChecked(false)
    setPhase(nextPhase)
    if (nextPhase === 'predict') {
      setGuess(null)
      setSelected(0)
    }
    if ((board.current?.getBoundingClientRect().top ?? 0) < 0)
      board.current?.scrollIntoView?.({ block: 'start' })
  }

  function changeValue(v: number) {
    if (value === v) return
    setValue(v)
    if (predicting) setPick(null)
  }
  function submit() {
    if (pick === null) return
    if (predicting) {
      setGuess({ value, choice: pick })
      changePhase('compare')
    } else {
      setChecked(true)
      if (pick === p.transfer.correct && !done.includes(p.id)) {
        const completed = [...done, p.id]
        save('solved-problems', completed)
        setDone(completed)
      }
    }
  }

  return (
    <main className="wrapper problem-lab">
      <a className="text-btn lab-return" href={benchPath}>
        <ArrowLeft size={16} /> 分布实验
      </a>
      <div className="lab-switch" aria-label="问题实验">
        {problems.map((item, i) => {
          const Icon = icons[item.id as keyof typeof icons] ?? Lightbulb
          return (
            <a
              key={item.id}
              href={item === p ? canonical : problemLink(item)}
              className={'lab-topic topic-' + item.id}
              aria-current={item === p ? 'page' : undefined}
            >
              <Icon size={20} />
              <span>{item.short}</span>
              {done.includes(item.id) ? (
                <CircleCheck size={17} aria-label="已通过新题" />
              ) : (
                <small>0{i + 1}</small>
              )}
            </a>
          )
        })}
      </div>
      <div className="lab-heading">
        <h1>{transferring ? '换个情境试试' : p.title}</h1>
        <button
          className="btn"
          title="分享原题和当前参数，隐藏作答与解法"
          onClick={() => share(problemLink(p, value))}
        >
          <Share2 size={16} />
          {transferring ? '分享原题' : '分享题目'}
        </button>
      </div>
      <p className="lab-context">
        {transferring
          ? '这里的条件和原题不同。试着用刚才的思路作出判断，也可以点「比策略」返回原题验证。'
          : p.context}
      </p>
      <div className="lab-workspace">
        <div className="lab-board panel" ref={board}>
          <div className="lab-caption">
            <b>{transferring ? '新题条件' : predicting ? '观察题目' : strategies[selected].name}</b>
            {comparing && <span className="lab-switch-hint">点击下方策略切换图解</span>}
            {transferring ? (
              <button className="text-btn" onClick={() => changePhase('compare')}>
                回看原题
              </button>
            ) : !predicting ? (
              <Replay strategy={strategies[selected]} back={canonical} />
            ) : (
              <span>改变下方条件，再做预测</span>
            )}
          </div>
          <div className="lab-diagram">
            {transferring ? p.transfer.diagram() : experiment.diagram(predicting ? null : selected)}
          </div>
          {comparing && (
            <div className="lab-strategies" role="group" aria-label="选择策略查看图解">
              {strategies.map((s, i) => (
                <button
                  key={s.name}
                  type="button"
                  aria-pressed={selected === i}
                  onClick={() => setSelected(i === 0 ? 0 : 1)}
                >
                  <strong>{s.name}</strong>
                  <b>{s.result}</b>
                  <small>{s.detail}</small>
                </button>
              ))}
            </div>
          )}
          {phase !== 'transfer' && (
            <div className="lab-controls">
              <div className="lab-value">
                <label htmlFor="lab-range">
                  {param.label}{' '}
                  <strong>
                    {value} {param.unit}
                  </strong>
                </label>
                <div>
                  {p.presets.map((s) => (
                    <button
                      key={s.value}
                      aria-pressed={s.value === value}
                      onClick={() => changeValue(s.value)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="lab-track">
                <span>{param.min}</span>
                <input
                  id="lab-range"
                  type="range"
                  min={param.min}
                  max={param.max}
                  value={value}
                  step={1}
                  aria-label={param.label}
                  aria-valuetext={value + ' ' + param.unit}
                  onChange={(e) => changeValue(+e.target.value)}
                />
                <span>{param.max}</span>
              </div>
            </div>
          )}
        </div>
        <section className="lab-sheet panel" aria-label="问题探究">
          <div className="lab-phases">
            {phases.map((step, i) => (
              <button
                key={step}
                disabled={predicting && i > 0}
                aria-current={step === phase ? 'step' : undefined}
                onClick={() => {
                  if (step !== phase) changePhase(step)
                }}
              >
                <span>{i + 1}</span>
                {phaseNames[i]}
              </button>
            ))}
          </div>
          <div className="lab-question" aria-live="polite">
            {comparing ? (
              <>
                {original && (
                  <div
                    className={
                      'lab-response ' +
                      (guess?.choice === prediction.correct ? 'lab-success' : 'lab-miss')
                    }
                  >
                    <strong>
                      {guess?.choice === prediction.correct ? '预测正确' : '再看一眼你的判断'}
                    </strong>
                    <p>
                      你选了「{original.label}」。{original.feedback}
                    </p>
                  </div>
                )}
                {previous && guess && (
                  <div className="lab-reference">
                    <span>
                      预测时为 {guess.value} {param.unit}
                    </span>
                    <button className="text-btn" onClick={() => changeValue(guess.value)}>
                      恢复条件
                    </button>
                    {previous.strategies.map((s, i) => (
                      <div key={s.name}>
                        {s.name}　{s.result} → <b>{strategies[i].result}</b>
                      </div>
                    ))}
                  </div>
                )}
                <h2>为什么会这样？</h2>
                <p>{experiment.insight}</p>
                <div className="lab-hint">
                  <Lightbulb size={18} />
                  <span>{p.explore}</span>
                </div>
              </>
            ) : (
              <>
                <Answers
                  question={predicting ? prediction : p.transfer}
                  pick={pick}
                  choose={(i) => {
                    setPick(i)
                    setChecked(false)
                  }}
                  checked={checked}
                />
                {checked && pick !== null && (
                  <div
                    role="status"
                    className={'lab-response ' + (correct ? 'lab-success' : 'lab-miss')}
                  >
                    <strong>{correct ? '新题已通过' : '再试一次'}</strong>
                    <p>{p.transfer.choices[pick].feedback}</p>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="lab-bottom">
            {comparing || correct ? (
              <button className="text-btn" onClick={() => changePhase('predict')}>
                <RotateCcw size={15} />
                重新预测
              </button>
            ) : null}
            {comparing ? (
              <button className="btn primary" onClick={() => changePhase('transfer')}>
                换个情境试试 <ArrowRight size={17} />
              </button>
            ) : correct ? (
              <a className="btn primary" href={problemLink(next)}>
                下一题 · {next.short} <ArrowRight size={16} />
              </a>
            ) : (
              <button className="btn primary" onClick={submit} disabled={pick === null || checked}>
                {predicting ? '验证预测' : '检查答案'}
                <ArrowRight size={17} />
              </button>
            )}
          </div>
        </section>
      </div>
      <div className="lab-foot">
        <span>
          <Check size={16} />
          新题通过 {done.length} / {problems.length}
        </span>
        <span>分享题目只带实验条件，不含答案。</span>
      </div>
    </main>
  )
}
