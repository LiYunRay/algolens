import { useState, useRef, useLayoutEffect } from 'react'
import {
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
import { indices, letter, type Scene } from '../core/model'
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
  expand: () => void
  expanded: boolean
  label: string
}
function PointPicker({
  label,
  value,
  n,
  change,
}: {
  label: string
  value: number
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
            <option key={i} value={i}>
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
                  label="起点"
                  value={s.start}
                  n={s.n}
                  change={(v) => p.endpoints(v, s.goal)}
                />
                {s.mode === 'route' && (
                  <PointPicker
                    label="终点"
                    value={s.goal}
                    n={s.n}
                    change={(v) => p.endpoints(s.start, v)}
                  />
                )}
              </>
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
            <SceneView key={layout} scene={s} />
          </div>
        </div>
        <Legend scene={s} />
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
