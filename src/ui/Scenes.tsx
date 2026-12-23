import {
  indices,
  letter,
  show,
  type BarScene,
  type GeometryScene,
  type GridScene,
  type NetworkScene,
  type Point,
  type Scene,
  type SignalScene,
} from '../core/model'
import { CuttingView, cuttingLegend } from './CuttingView'
import { ClosestView, closestLegend } from './ClosestView'
import { OrderView, orderLegend } from './OrderView'
import { SubarrayView, subarrayLegend } from './SubarrayView'
import { EditView } from './EditView'
import { PredicateView } from './PredicateView'
import { GraphView } from './GraphView'

function Bars({ scene: s }: { scene: BarScene }) {
  const {
    values,
    scale: [min, max],
    auxiliary,
  } = s
  const w = 680 / values.length,
    top = 46,
    bot = auxiliary ? 244 : 289,
    scale = (bot - top) / (max - min || 1),
    zero = top + max * scale
  return (
    <svg className="bars-view" viewBox="0 0 760 340" role="img" aria-label={'数组 ' + values.join('，')}>
      <path d={`M32 ${zero}h696`} className="axis" />
      {values.map((v, i) => {
        const x = 40 + w * (i + 0.5),
          bw = Math.min(76, w * 0.69),
          y = zero - v * scale
        return (
          <g key={i} className={'bar ' + s.colors[i]}>
            <rect
              x={x - bw / 2}
              y={Math.min(y, zero)}
              width={bw}
              height={Math.max(3, Math.abs(y - zero))}
              rx="5"
            />
            <text x={x} y={y + (v < 0 ? 17 : -15)} fontSize="17" fontWeight="650">
              {v}
            </text>
            <text className="muted" fontSize="14" x={x} y={auxiliary ? 282 : 325}>
              {i}
            </text>
            {auxiliary && (
              <>
                <rect className="aux" x={x - bw / 2} y={300} width={bw} height={32} rx={5} />
                <text x={x} y={317}>
                  {auxiliary[i] ?? '·'}
                </text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}
function Grid({ scene: s }: { scene: GridScene }) {
  const is = (a: Point, i: number, j: number) => a[0] === i && a[1] === j
  const w = Math.min(66, 685 / (s.cols.length + 1)),
    h = Math.min(53, 371 / (s.rows.length + 1))
  return (
    <svg className="grid-view" viewBox="0 0 760 382" role="img" aria-label="动态规划状态表">
      <g
        transform={`translate(${(760 - (s.cols.length + 1) * w) / 2 + w / 2} ${(382 - (s.rows.length + 1) * h) / 2 + h / 2})`}
      >
        {s.cols.map((label, j) => (
          <text key={j} x={(j + 1) * w} y={0} className={j === s.focus[1] ? 'axis-hot' : 'muted'}>
            {label}
          </text>
        ))}
        {s.cells.map((row, i) => (
          <g key={i} transform={`translate(0 ${(i + 1) * h})`}>
            <text
              fontSize={s.rows[i].length > 3 ? 13 : 16}
              className={i === s.focus[0] ? 'axis-hot' : 'muted'}
            >
              {s.rows[i]}
            </text>
            {row.map((value, j) => (
              <g
                key={j}
                className={
                  'dp-cell ' +
                  (is(s.focus, i, j)
                    ? 'hot'
                    : s.refs.some((p) => is(p, i, j))
                      ? 'mark'
                      : s.path?.some((p) => is(p, i, j))
                        ? 'path'
                        : value !== null
                          ? 'done'
                          : 'base')
                }
                transform={`translate(${(j + 1) * w} 0)`}
              >
                <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w - 4} height={h - 4} rx="6" />
                <text y="1">{value ?? '·'}</text>
              </g>
            ))}
          </g>
        ))}
      </g>
    </svg>
  )
}
function Signal({ scene: s }: { scene: SignalScene }) {
  const n = s.signal.length,
    w = 634 / n,
    max = Math.max(1, ...s.signal.map(Math.abs))
  const bmax = Math.max(1, ...s.bins.map((b) => b ?? 0))
  return (
    <svg viewBox="0 0 760 360" className="signal-view" role="img" aria-label="输入信号和未归一化的频谱">
      <text x={72} y={18} style={{ textAnchor: 'start' }} className="muted">
        时域 · x[t]
      </text>
      <text x={72} y={193} style={{ textAnchor: 'start' }} className="muted">
        {s.caption}
      </text>
      <path className="axis" d="M62 90H698M62 320H698" />
      <polyline
        points={s.signal.map((v, i) => [62 + w * (i + 0.5), 90 - (48 * v) / max].join(',')).join(' ')}
        stroke="var(--purple)"
        strokeWidth="3"
        fill="none"
      />
      {s.signal.map((v, i) => {
        const x = 62 + w * (i + 0.5),
          y = 90 - (48 * v) / max,
          b = s.bins[i],
          bh = b === null ? 0 : Math.max(2, (96 * b) / bmax)
        return (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r="7"
              stroke="var(--panel)"
              strokeWidth={2}
              fill={s.sample === i ? 'var(--orange)' : 'var(--purple)'}
            />
            <text x={x} y={y + (v < 0 ? 22 : -19)}>
              {v}
            </text>
            <rect
              width={40}
              height={bh}
              rx={4}
              x={x - 20}
              y={320 - bh}
              fill={s.index === i ? 'var(--orange)' : 'var(--green)'}
            />
            <text x={x} y={304 - bh}>
              {b === null ? '·' : show(b)}
            </text>
            <text className="muted" x={x} y={343}>
              k={i}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function Network({ scene: s }: { scene: NetworkScene }) {
  const n = s.stages[0].length,
    x = (c: number) => 100 + (c * 560) / (s.stages.length - 1),
    y = (i: number) => 42 + ((i + 0.5) * 328) / n
  const conv = s.caption === '卷积'
  return (
    <svg
      viewBox="0 0 760 380"
      className="network-view"
      role="img"
      aria-label={conv ? '频域相乘后进行逆变换' : 'FFT 蝶形网络'}
    >
      {s.stages.map(
        (col, c) =>
          c > 0 &&
          col.map((_, i) => {
            const other = i ^ (2 ** (c - 1))
            const hot = (conv ? c === 2 : c === s.level) && s.pair?.includes(i)
            return (
              <g
                key={c + '-' + i}
                stroke={hot ? 'var(--orange)' : c <= s.level ? 'var(--purple)' : 'var(--wire)'}
                opacity={hot ? 1 : 0.52}
                strokeWidth={hot ? 2.8 : 1.6}
              >
                {(!conv || c !== 1) && <line x1={x(c - 1)} y1={y(i)} x2={x(c)} y2={y(i)} />}
                {!conv && <line x1={x(c - 1)} y1={y(other)} x2={x(c)} y2={y(i)} />}
              </g>
            )
          }),
      )}
      {indices(n).map((i) => (
        <text className="muted" key={i} x="22" y={y(i)}>
          {i}
        </text>
      ))}
      {s.stages.map((col, c) => (
        <g key={c}>
          <text className={s.level === c ? 'axis-hot' : 'muted'} x={x(c)} y={20}>
            {conv ? ['FFT(a)', 'FFT(b)', '逐点乘积', '逆变换'][c] : c === 0 ? s.caption : `第 ${c} 层`}
          </text>
          {col.map((v, i) => (
            <g
              key={i}
              className={
                'dp-cell ' +
                ((s.level === c || (conv && c < 2)) && s.pair?.includes(i)
                  ? 'hot'
                  : v !== null
                    ? 'done'
                    : 'base')
              }
              transform={`translate(${x(c)} ${y(i)})`}
            >
              <rect x="-54" y="-15" width="108" height="30" rx="6" />
              <text fontSize={v && v.length > 9 ? 12 : 15} y="1">
                {v ?? '·'}
              </text>
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
function Plane({ scene: s }: { scene: GeometryScene }) {
  const pos = s.points.map(([x, y]) => [70 + x * 6.2, 324 - y * 2.93])
  const labelPositions: number[][] = []
  return (
    <svg viewBox="0 0 760 365" className="plane" role="img" aria-label="点集与凸包">
      {indices(6).map((i) => (
        <g key={i} className="muted" fontSize="12">
          <path className="axis" opacity=".55" d={`M70 ${324 - i * 58.6}H690M${70 + i * 124} 31V324`} />
          <text x={46} y={324 - i * 58.6}>
            {i * 20}
          </text>
          <text x={70 + i * 124} y={345}>
            {i * 20}
          </text>
        </g>
      ))}
      {s.chains.map((chain, i) => (
        <polyline
          key={i}
          points={(s.closed ? [...chain, chain[0]] : chain).map((j) => pos[j].join(',')).join(' ')}
          stroke="var(--purple)"
          strokeWidth="3.2"
          strokeLinejoin="round"
          fill={s.closed ? 'var(--soft)' : 'none'}
        />
      ))}
      <polyline
        points={s.probe.map((j) => pos[j].join(',')).join(' ')}
        stroke="var(--orange)"
        strokeWidth="3"
        strokeDasharray="6 4"
        fill="none"
      />
      {pos.map(([x, y], i) => {
        const [tx, ty] = [
          [0, -19],
          [19, 0],
          [-19, 0],
          [0, 19],
          [14, 14],
          [-14, -14],
        ]
          .map(([a, b]) => [a + x, y + b])
          .find(
            ([a, b]) => ![...pos, ...labelPositions].some(([cx, cy]) => Math.hypot(a - cx, b - cy) < 17),
          ) ?? [x, y - 19]
        labelPositions.push([tx, ty])
        return (
          <g key={i}>
            <title>
              {letter(i)} ({s.points[i].join(', ')})
            </title>
            <circle
              cx={x}
              cy={y}
              r={7}
              fill={
                s.focus === i
                  ? 'var(--orange)'
                  : s.chains.some((c) => c.includes(i))
                    ? 'var(--purple)'
                    : 'var(--idle)'
              }
              stroke="var(--panel)"
              strokeWidth="2"
            />
            <text fontWeight="600" x={tx} y={ty}>
              {letter(i)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function SceneView({
  scene,
  residual,
  editPoints,
  jump,
}: {
  jump: (index: number) => void
  scene: Scene
  residual: boolean
  editPoints: (points: Point[], final: boolean) => void
}) {
  switch (scene.kind) {
    case 'rod':
    case 'matrix':
      return <CuttingView scene={scene} />
    case 'inversions':
    case 'selection':
      return <OrderView scene={scene} />
    case 'closest':
      return <ClosestView scene={scene} />
    case 'subarray':
      return <SubarrayView scene={scene} jump={jump} />
    case 'edits':
      return <EditView scene={scene} jump={jump} />
    case 'graph':
      return <GraphView scene={scene} residual={residual} />
    case 'predicate':
      return <PredicateView scene={scene} edit={editPoints} />
    case 'bars':
      return <Bars scene={scene} />
    case 'grid':
      return <Grid scene={scene} />
    case 'signal':
      return <Signal scene={scene} />
    case 'network':
      return <Network scene={scene} />
    case 'points':
      return <Plane scene={scene} />
  }
}

function legendFor(s: Scene, residual: boolean): Record<string, string> {
  switch (s.kind) {
    case 'rod':
    case 'matrix':
      return cuttingLegend(s)
    case 'inversions':
    case 'selection':
      return orderLegend(s)
    case 'closest':
      return closestLegend(s)
    case 'subarray':
      return subarrayLegend(s)
    case 'edits':
      return { hot: '当前状态', mark: '候选来源', done: '最优路径' }
  }
  return s.kind === 'predicate'
    ? s.mode === 'segments'
      ? { line: '线段 AB', tealLine: '线段 CD', hot: '交集' }
      : { line: '线段 AB', hot: '点 C', dash: '辅助线' }
    : s.kind === 'graph'
      ? s.mode === 'spfa'
        ? { mark: '队列中', hot: '当前顶点', line: '前驱边', warn: '负环' }
        : s.mode === 'flow'
          ? s.flow?.cut
            ? residual
              ? { done: '源点侧', neutralLine: '正向残量', tealLine: '反向残量' }
              : { done: '源点侧', line: '流量 / 容量', warn: '最小割边' }
            : residual
              ? { neutralLine: '正向残量', tealLine: '反向残量', orangeLine: '增广路' }
              : { line: '流量 / 容量', orangeLine: '增广路', warn: '最小割边' }
          : s.mode === 'tree'
            ? { base: '未连接', done: '已连接', line: '已选边', hot: '检查中' }
            : s.mode === 'traversal'
              ? { base: '未访问', mark: '等待处理', done: '已访问', hot: '当前顶点' }
              : { base: '未确定', done: '已确定', hot: '当前顶点', line: '最短路径' }
      : s.kind === 'bars'
        ? { base: '未处理', hot: '当前操作', mark: '关注区间', done: '已确定' }
        : s.kind === 'grid'
          ? { base: '待计算', done: '已计算', mark: '依赖状态', hot: '当前状态' }
          : s.kind === 'signal'
            ? { done: '输入采样', hot: '当前计算', mark: '频率幅值' }
            : s.kind === 'points'
              ? { idle: '原始点', hot: '当前点', line: '凸包边', orangeLine: '候选边' }
              : { base: '待计算', done: '已计算', hot: '当前运算' }
}
export function Legend({ scene: s, residual }: { scene: Scene; residual: boolean }) {
  const labels = legendFor(s, residual)
  return (
    <div className={'legend ' + s.kind}>
      {Object.entries(labels).map(([color, text]) => (
        <span key={color}>
          <i className={color} />
          {text}
        </span>
      ))}
    </div>
  )
}
