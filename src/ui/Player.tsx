import { useState, useRef, useLayoutEffect } from 'react'
import {
  ArrowRightLeft,
  ZoomIn,
  ZoomOut,
  Undo2,
  ChevronDown,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  StepForward,
} from 'lucide-react'
import { indices, letter, type Scene, type Point, type Algorithm } from '../core/model'
import { Legend, SceneView } from './Scenes'

export type PlayerProps = {
  scene: Scene
  position: number
  total: number
  running: boolean
  onToggle: () => void
  pause: () => void
  speed: number
  onSpeed: (speed: number) => void
  jump: (pos: number) => void
  endpoints: (start: number, end: number) => void
  inputSpec: Algorithm['input']
  alternative?: Algorithm['alternative']
  switchMethod: (id: string) => void
  data: string
  chooseExample: (data: string) => void
  editPoints: (points: Point[], final: boolean) => void
  expand: () => void
  expanded: boolean
  label: string
}
function PointPicker({
  label,
  value,
  exclude,
  n,
  change,
}: {
  label: string
  value: number
  exclude?: number
  n: number
  change: (v: number) => void
}) {
  return (
    <label className="point-picker">
      {label}
      <span>
        <b>{letter(value)}</b> <ChevronDown size={14} />
        <select
          aria-label={label}
          value={value}
          onChange={(e) => {
            change(Number(e.target.value))
            e.target.blur()
          }}
        >
          {indices(n).map((i) => (
            <option key={i} value={i} disabled={i === exclude}>
              {letter(i)}
            </option>
          ))}
        </select>
      </span>
    </label>
  )
}
export function Player(p: PlayerProps) {
  const { scene: s, jump, position: i, total, running } = p
  const [residual, setResidual] = useState(false)
  const flow = s.kind === 'graph' ? s.flow : undefined
  const examples = [...(p.inputSpec.presets ?? [])]
  if (examples.length && !examples.some((x) => x.data === p.inputSpec.sample))
    examples.unshift({ label: '默认示例', data: p.inputSpec.sample })
  const [zoom, setZoom] = useState(false)
  const [layout, setLayout] = useState(0)
  const scroll = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = scroll.current
    if (el) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2
    }
  }, [zoom, p.expanded])
  const end = i === total - 1
  const play = running ? '暂停' : end ? '重新播放' : '播放'
  return (
    <section className={'panel player' + (running ? ' is-playing' : '')} aria-label="算法可视化">
      <div className="drawing">
        <div className="drawing-tools">
          <div>
            {s.kind === 'graph' && s.mode !== 'tree' ? (
              <>
                <PointPicker
                  label={flow ? '源点' : '起点'}
                  exclude={flow ? s.goal : undefined}
                  value={s.start}
                  n={s.n}
                  change={(v) => p.endpoints(v, s.goal)}
                />
                {flow && (
                  <button
                    className="swap-ends"
                    aria-label="交换源点与汇点"
                    title="交换源点与汇点"
                    onClick={() => p.endpoints(s.goal, s.start)}
                  >
                    <ArrowRightLeft size={15} />
                  </button>
                )}
                {(s.mode === 'route' || s.mode === 'flow' || s.mode === 'spfa') && (
                  <PointPicker
                    label={flow ? '汇点' : '终点'}
                    exclude={flow ? s.start : undefined}
                    value={s.goal}
                    n={s.n}
                    change={(v) => p.endpoints(s.start, v)}
                  />
                )}
              </>
            ) : examples.length ? (
              <div className="case-select">
                <label>
                  示例
                  <select
                    aria-label={s.kind === 'predicate' ? '几何示例' : '选择示例'}
                    value={examples.findIndex((x) => x.data === p.data)}
                    onChange={(e) => {
                      const found = examples[+e.target.value]
                      if (found) p.chooseExample(found.data)
                    }}
                  >
                    <option value="-1" disabled>
                      自定义
                    </option>
                    {examples.map((item, i) => (
                      <option key={item.label} value={i}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                {s.kind === 'predicate' && <span className="drag-hint">坐标步长 1</span>}
                {p.alternative && (
                  <button
                    className="change-method"
                    title="保留输入，切换解法"
                    onClick={() => p.switchMethod(p.alternative!.id)}
                  >
                    <ArrowRightLeft size={14} />
                    {p.alternative.label}
                  </button>
                )}
              </div>
            ) : (
              <span className="draw-title">{p.label}</span>
            )}
          </div>
          <div className="view-actions">
            {s.kind === 'graph' && (
              <button
                type="button"
                onClick={() => {
                  setLayout((v) => v + 1)
                  setZoom(false)
                }}
                className="icon-btn"
                title="恢复顶点布局"
                aria-label="恢复顶点布局"
              >
                <Undo2 size={17} />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                p.pause()
                setZoom((z) => !z)
              }}
              title={zoom ? '还原大小' : '放大画布'}
              aria-label={zoom ? '还原大小' : '放大画布'}
            >
              {zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
            </button>
            <button
              className="icon-btn expand"
              onClick={p.expand}
              title={p.expanded ? '退出专注模式 (Esc)' : '专注模式 (F)'}
              aria-label={p.expanded ? '退出专注模式' : '专注模式'}
            >
              {p.expanded ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
          </div>
        </div>
        <div ref={scroll} className={'canvas' + (zoom ? ' magnified' : '')} onPointerDown={p.pause}>
          <div className="world">
            <SceneView
              jump={jump}
              key={layout}
              scene={s}
              residual={!!flow && residual}
              editPoints={p.editPoints}
            />
          </div>
        </div>
        {flow && (
          <div className="flow-info">
            <div className="view-switch" role="group" aria-label="网络视图">
              <button
                aria-pressed={!residual}
                onClick={() => {
                  p.pause()
                  setResidual(false)
                }}
              >
                流量图
              </button>
              <button
                aria-pressed={residual}
                onClick={() => {
                  p.pause()
                  setResidual(true)
                }}
              >
                残量图
              </button>
            </div>
            <span>
              总流量 <b>{flow.total}</b>
            </span>
            <span>
              BFS <b>{flow.round}</b> 轮
            </span>
            {flow.amount !== undefined && (
              <span>
                瓶颈 <b>{flow.amount}</b>
              </span>
            )}
          </div>
        )}
        {s.kind === 'graph' && s.mode === 'spfa' && (
          <div className="queue-strip">
            <span>队首</span>
            {s.frontier?.length ? s.frontier.map((i) => <b key={i}>{letter(i)}</b>) : <em>空队列</em>}
            <span>队尾</span>
          </div>
        )}
        {s.kind === 'predicate' && <div className="result-label">{s.result}</div>}
        <Legend scene={s} residual={!!flow && residual} />
      </div>
      <div className="control-bar">
        <div className="transport">
          <button
            title="回到开头 (Home)"
            aria-label="回到开头"
            onClick={() => jump(0)}
            className="icon-btn reset"
          >
            <RotateCcw size={19} />
          </button>
          <button
            title="上一步 (←)"
            aria-label="上一步"
            disabled={!i}
            className="icon-btn"
            onClick={() => jump(i - 1)}
          >
            <StepBack size={20} fill="currentColor" />
          </button>
          <button title={play + ' (空格)'} aria-label={play} className="play" onClick={p.onToggle}>
            {running ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>
          <button
            title="下一步 (→)"
            aria-label="下一步"
            disabled={end}
            className="icon-btn"
            onClick={() => jump(i + 1)}
          >
            <StepForward size={20} fill="currentColor" />
          </button>
        </div>
        <div className="scrubber">
          <input
            aria-label="播放进度"
            type="range"
            onPointerDown={p.pause}
            min={1}
            max={total}
            value={i + 1}
            style={{
              backgroundImage: `linear-gradient(to right,var(--purple) ${(i / (total - 1)) * 100}%,var(--rail) ${(i / (total - 1)) * 100}%)`,
            }}
            onChange={(e) => jump(+e.target.value - 1)}
          />
          <span className="readout">
            <b>{i + 1}</b>
            <span>/</span>
            {total}
          </span>
        </div>
        <label className="speed">
          {p.speed}× <ChevronDown size={14} />
          <select
            aria-label="播放速度"
            value={p.speed}
            onChange={(e) => {
              p.onSpeed(+e.target.value)
              e.target.blur()
            }}
          >
            {[0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  )
}
