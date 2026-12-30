import { useLayoutEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Equal,
  Lightbulb,
  MapPin,
  RefreshCw,
  Share2,
  SlidersHorizontal,
} from 'lucide-react'
import { getAlgorithm } from '../core/catalog'
import { fragment } from '../core/session'
import { problemLink, problems } from '../problems/catalog'
import {
  benchLink,
  benchPath,
  count,
  estimate,
  isBench,
  maxBatch,
  readBench,
  runBatch,
  studies,
  summarize,
  type Setup,
  type Summary,
  type Trials,
} from '../problems/bench'
import { FlowPreview } from '../problems/bench/flow'
import { PointsPreview } from '../problems/bench/points'

function OrdersPreview({ data }: { data: string }) {
  const values = data.split(' ').map(Number)
  const step = 360 / values.length
  return (
    <svg
      role="img"
      aria-label={'到达顺序，优先级依次为 ' + values.join('、')}
      viewBox="0 0 360 132"
      width="100%"
      textAnchor="middle"
    >
      {[25, 50, 75, 100].map((y) => (
        <path key={y} d={'M0 ' + (126 - y) + 'h360'} stroke="var(--grid)" strokeDasharray="3 4" />
      ))}
      {values.map((n, i) => (
        <g key={i} transform={'translate(' + (i + 0.5) * step + ' 126)'}>
          <rect x={-0.36 * step} width={0.72 * step} height={n} y={-n} fill="var(--purple)" rx={3.5} />
          <text y={-n - 6} fontSize="12" fontWeight={600} fill="var(--body)">
            {n}
          </text>
        </g>
      ))}
    </svg>
  )
}
const layouts: Record<string, { icon: typeof Droplets; unit: string; preview: typeof OrdersPreview }> = {
  sorting: { icon: ChartNoAxesColumn, unit: '订单数', preview: OrdersPreview },
  points: { icon: MapPin, unit: '站点数', preview: PointsPreview },
  flow: { icon: Droplets, unit: '中转站', preview: FlowPreview },
}

type Controls = { setup: Setup; change: (patch: Partial<Setup>) => void }
type Comparison = Controls & { rows: Summary[] }

function jumpTo(id: string) {
  const target = document.getElementById(id)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView?.({ block: 'start' })
}

function Matrix({ setup, change, rows }: Comparison) {
  const { study, metric, group, other } = setup
  const { methods, metrics, groups } = study
  const peak = Math.max(1, ...rows.flatMap((r) => r.stats.map((s) => s.total)))
  const columns = { gridTemplateColumns: 'var(--label) repeat(' + methods.length + ', minmax(0,1fr))' }
  return (
    <section className="bench-card matrix" id="matrix" tabIndex={-1}>
      <div className="bench-line">
        <h2>分布对照</h2>
        {metrics.length > 1 ? (
          <div className="bench-segment" role="group" aria-label="统计指标">
            {metrics.map(({ label }, i) => (
              <button key={label} aria-pressed={metric === i} onClick={() => change({ metric: i })}>
                {label}
              </button>
            ))}
          </div>
        ) : (
          <strong>{metrics[0].label}</strong>
        )}
      </div>
      <div className="matrix-key">
        <span>每行 {count} 例的平均值</span>
        <span>
          <Check size={14} strokeWidth={3} /> 行内最少
        </span>
        <span>点击行查看样本</span>
      </div>
      <div className="matrix-head" style={columns}>
        <span>数据分布</span>
        {methods.map(({ id, name }) => (
          <span key={id}>{study.id === 'sorting' ? name.replace('排序', '') : name}</span>
        ))}
      </div>
      <div role="group" aria-label="选择数据分布">
        {groups.map(({ id, label }, i) => {
          const { leaders, stats } = rows[i]
          return (
            <button
              type="button"
              key={id}
              style={columns}
              className="matrix-row"
              aria-label={
                label +
                '，' +
                methods
                  .map(
                    (m, j) =>
                      m.name + ' ' + stats[j].total / count + (leaders.includes(j) ? ' 最少' : ''),
                  )
                  .join('，')
              }
              aria-pressed={group === i}
              onClick={() => change({ group: i, other: i === other ? group : other })}
            >
              <span>
                {label}
                <ChevronRight size={14} />
              </span>
              {stats.map(({ total }, j) => (
                <span className={leaders.includes(j) ? 'is-low' : ''} key={j}>
                  <b>
                    {leaders.includes(j) && <Check size={12} strokeWidth={3} />}
                    {total / count}
                  </b>
                  <i>
                    <span style={{ width: (total * 100) / peak + '%' }} />
                  </i>
                </span>
              ))}
            </button>
          )
        })}
      </div>
      <p className="matrix-note">{metrics[metric].description} 计数不代表运行时间。</p>
      <div className="sample-jump">
        <button className="text-btn" onClick={() => jumpTo('sample')}>
          {groups[group].label} · 查看样本 <ArrowDown size={14} />
        </button>
        <button className="text-btn" onClick={() => jumpTo('mix')}>
          调整占比 <ArrowDown size={14} />
        </button>
      </div>
    </section>
  )
}

function Mixture({ setup, change, rows }: Comparison) {
  const { study, group, other, percent, metric } = setup
  const { groups, methods } = study
  const { means, leaders } = estimate(rows[group], rows[other], percent)
  const order = methods.map((_, i) => i).sort((a, b) => means[a] - means[b])
  const peak = Math.max(1, ...rows.flatMap((r) => r.stats.map((s) => s.total / count)))
  const suggestion = Array.from({ length: 11 }, (_, i) => i * 10)
    .sort((a, b) => Math.abs(a - percent) - Math.abs(b - percent))
    .find((p) => estimate(rows[group], rows[other], p).leaders.join() !== leaders.join())
  return (
    <section className="bench-card mix" id="mix" tabIndex={-1}>
      <h2>
        <SlidersHorizontal size={18} />
        如果两种情况交替出现呢？
      </h2>
      <p>每次任务只遇到一种分布。拖动占比，用两行均值加权估算每次的{study.metrics[metric].label}。</p>
      <div className="mix-line">
        <strong>
          {groups[group].label} {percent}%
        </strong>
        <label>
          {100 - percent}%
          <select
            aria-label="另一种数据分布"
            value={other}
            onChange={(e) => change({ other: Number(e.target.value) })}
          >
            {groups.map(({ id, label }, i) =>
              i === group ? null : (
                <option key={id} value={i}>
                  {label}
                </option>
              ),
            )}
          </select>
        </label>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={10}
        value={percent}
        aria-label={groups[group].label + '占比'}
        aria-valuetext={percent + '%'}
        onChange={(e) => change({ percent: e.target.valueAsNumber })}
      />
      <div
        className="mix-estimates"
        style={{ gridTemplateColumns: 'repeat(' + methods.length + ',minmax(0,1fr))' }}
        aria-live="polite"
      >
        {order.map((i) => (
          <div key={methods[i].id} className={leaders.includes(i) ? 'is-low' : ''}>
            <span>{study.id === 'sorting' ? methods[i].name.replace('排序', '') : methods[i].name}</span>
            <b>
              {leaders.includes(i) && <Check size={12} strokeWidth={3} />}
              {means[i]}
            </b>
            <i>
              <span style={{ width: (means[i] * 100) / peak + '%' }} />
            </i>
          </div>
        ))}
      </div>
      <div className="mix-prompt">
        {suggestion !== undefined ? (
          <>
            <span>改变占比，最少的一项会变吗？</span>
            <button className="text-btn" onClick={() => change({ percent: suggestion })}>
              试试{groups[group].label} {suggestion}% <ChevronRight size={14} />
            </button>
          </>
        ) : (
          <span>
            两组的最低项相同。无论占比如何，{leaders.map((i) => methods[i].name).join('、')}
            的加权均值都最低。
          </span>
        )}
      </div>
    </section>
  )
}

function Sample({ setup, change, trials, row }: { trials: Trials; row: Summary } & Controls) {
  const { study, group, trial, metric } = setup
  const { methods, groups } = study
  const { label, hint, id } = groups[group]
  const { data, result, costs } = trials[trial]
  const best = Math.min(...costs.map((cost) => cost[metric]))
  const { exceptions, stats } = row
  const currentException = exceptions.includes(trial)
  const cheapest = costs.findIndex((row) => row[metric] === best)
  const leader = row.leaders[0]
  const example =
    '本例' +
    methods[cheapest].name +
    '比' +
    methods[leader].name +
    '少 ' +
    (costs[leader][metric] - best) +
    ' 次。'
  const next = exceptions.find((i) => i > trial) ?? exceptions[0]
  const Preview = layouts[study.id].preview
  return (
    <section className="bench-card inspect" id="sample" tabIndex={-1}>
      <div className="bench-line">
        <h2>{label}</h2>
        <div className="step-sample">
          <button
            className="icon-btn"
            onClick={() => change({ trial: (trial + count - 1) % count })}
            aria-label="上一个样本"
          >
            <ChevronLeft size={18} />
          </button>
          <span aria-live="polite">
            样本 {trial + 1} / {count}
          </span>
          <button
            className="icon-btn"
            onClick={() => change({ trial: (trial + 1) % count })}
            aria-label="下一个样本"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="trial-strip" role="group" aria-label="样本编号">
        {trials.map((_, i) => (
          <button
            key={i}
            aria-pressed={trial === i}
            aria-label={'第 ' + (i + 1) + ' 个样本' + (exceptions.includes(i) ? '，反例' : '')}
            className={exceptions.includes(i) ? 'exception' : ''}
            onClick={() => change({ trial: i })}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p>{hint}</p>
      <div className="bench-figure">
        <Preview data={data} />
      </div>
      <div className="shared-answer">
        <Equal size={16} />
        {result}
      </div>
      <table className="trial-table">
        <caption>{study.metrics[metric].label}</caption>
        <thead>
          <tr>
            <th>算法</th>
            <th>本例</th>
            <th>本组范围</th>
            <th>过程</th>
          </tr>
        </thead>
        <tbody>
          {methods.map(({ name, id: method, replay }, i) => {
            const { min, max } = stats[i]
            const hash = replay === false ? null : fragment(getAlgorithm(method), { data }, 0)
            const value = costs[i][metric]
            return (
              <tr key={method}>
                <th scope="row">{name}</th>
                <td className={value === best ? 'is-low' : ''}>
                  {value === best && <Check size={13} strokeWidth={3} />}
                  {value}
                </td>
                <td>{min === max ? min : min + '–' + max}</td>
                <td>
                  {hash ? (
                    <a
                      className="text-btn"
                      aria-label={'回放' + name + '当前样本'}
                      href={
                        hash +
                        (hash.includes('?') ? '&' : '?') +
                        'from=' +
                        encodeURIComponent(benchLink(setup))
                      }
                    >
                      回放
                      <ArrowUpRight size={14} />
                    </a>
                  ) : (
                    <span title="每一对站点都计算一次距离">n(n−1)/2</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {exceptions.length > 0 && (
        <div className="find-case">
          <span aria-live="polite">
            橙点标出 {exceptions.length} 个反例。
            {currentException ? example : '这些样本中，均值最低的算法没有领先。'}
          </span>
          {(!currentException || exceptions.length > 1) && (
            <button className="text-btn" onClick={() => change({ trial: next })}>
              {currentException ? '下个反例' : '查看反例'}
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      )}
      <div className="inspect-tip">
        <Lightbulb size={17} />
        <p>{study.discuss(id)}</p>
      </div>
      <div className="sample-jump">
        <button className="text-btn" onClick={() => jumpTo('matrix')}>
          返回分布对照
        </button>
        <button className="text-btn" onClick={() => jumpTo('mix')}>
          调整占比 <ArrowDown size={14} />
        </button>
      </div>
    </section>
  )
}

export default function DistributionLab({
  hash,
  share,
}: {
  hash: string
  share: (link: string) => void
}) {
  const [setup, setSetup] = useState(() => readBench(hash))
  const { study, size, metric, group, batch } = setup
  const canonical = benchLink(setup)
  useLayoutEffect(() => {
    if (isBench(location.hash)) history.replaceState(null, '', canonical)
  }, [canonical])
  const trials = useMemo(() => runBatch(study, size, batch), [study, size, batch])
  const rows = useMemo(() => trials.map((t) => summarize(t, metric)), [trials, metric])
  const change = (patch: Partial<Setup>) => setSetup((s) => ({ ...s, ...patch }))
  return (
    <main className="wrapper bench">
      <div className="bench-top">
        <div className="study-links" role="group" aria-label="分布实验">
          {studies.map((s) => {
            const Icon = layouts[s.id].icon
            return (
              <a
                key={s.id}
                aria-current={s === study ? 'page' : undefined}
                href={s === study ? canonical : benchPath + '?study=' + s.id}
              >
                <Icon size={18} />
                {s.short}
              </a>
            )
          })}
        </div>
        <a className="text-btn" href={problemLink(problems[0])}>
          <BookOpen size={16} />
          单题练习
        </a>
        <button className="btn" onClick={() => share(canonical)}>
          <Share2 size={16} />
          分享实验
        </button>
      </div>
      <div className="bench-intro">
        <div>
          <h1>{study.title}</h1>
          <p>{study.context}</p>
        </div>
        <div className="bench-controls">
          <span>{layouts[study.id].unit}</span>
          <div className="bench-segment" role="group" aria-label={layouts[study.id].unit}>
            {study.sizes.map((n) => (
              <button key={n} aria-pressed={n === size} onClick={() => change({ size: n })}>
                {n}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => change({ batch: (batch % maxBatch) + 1, trial: 0 })}>
            <RefreshCw size={15} />
            换一批<span>#{batch}</span>
          </button>
        </div>
      </div>
      <div className="bench-grid">
        <Matrix {...{ setup, change, rows }} />
        <Sample {...{ setup, change }} trials={trials[group]} row={rows[group]} />
        <Mixture {...{ setup, change, rows }} />
      </div>
    </main>
  )
}
