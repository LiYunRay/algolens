import closest from '../../algorithms/divide/closest'
import { indices, letter, show, type Point } from '../../core/model'
import type { Study } from './model'
import { random } from './random'

function sample(size: number, group: string, seed: number) {
  const draw = random(seed)
  const int = (n: number) => Math.floor(draw() * n)
  // Draw without replacement, leaving enough space to see every station on a phone.
  function scatter(count: number, center: number, cols: number, rows: number) {
    const cells = indices(cols * rows)
    return indices(count).map((): Point => {
      const [cell] = cells.splice(int(cells.length), 1)
      return [
        center + ((cell % cols) - (cols - 1) / 2) * 8,
        (Math.floor(cell / cols) - (rows - 1) / 2) * 8,
      ]
    })
  }
  let sites: Point[]
  if (group === 'clusters') {
    sites = [...scatter(size / 2, -60, 5, 5), ...scatter(size / 2, 60, 5, 5)]
  } else if (group === 'street') {
    const x = int(13) - 6,
      y = int(49) - 24,
      gap = 6 + int(3)
    sites = indices(size).map((i) => [x + (2 * i + 1 - size) * gap, y])
  } else if (group === 'columns') {
    const x = int(61) - 30,
      y = int(3) - 1,
      gap = 3 + int(3)
    sites = indices(size).map((i) => [x + (i % 2 ? gap : -gap), y + (2 * i + 1 - size) * 3])
  } else {
    sites = scatter(size, 0, 23, 9)
  }
  return sites.map((p) => p.join(' ')).join('\n')
}

function solve(data: string) {
  const { steps } = closest.run({ data })
  const scene = steps.at(-1)!.scene
  if (scene.kind !== 'closest' || !scene.best) throw new Error('最近点对缺少求解结果')
  return { steps, sites: scene.points, best: scene.best, comparisons: scene.comparisons }
}

function measure(data: string) {
  const { sites, best, comparisons } = solve(data)
  let minimum = Infinity,
    checks = 0
  for (let i = 0; i < sites.length; i++) {
    for (let j = i + 1; j < sites.length; j++) {
      const dx = sites[i][0] - sites[j][0],
        dy = sites[i][1] - sites[j][1]
      minimum = Math.min(minimum, dx * dx + dy * dy)
      checks++
    }
  }
  if (minimum !== best.squared) throw new Error('两种算法得到的最短距离不一致')
  const distance = Math.sqrt(minimum)
  return {
    result: '最短距离 ' + (Number.isInteger(distance) ? '' : '≈ ') + show(distance),
    costs: [[checks], [comparisons]],
  }
}

export const points: Study = {
  id: 'points',
  short: '最近点对',
  title: '找出相距最近的两个站点，需要量多少次距离？',
  context: '同样多的站点，沿街排开或集中在两个街区。分治法能跳过多少对站点？',
  sizes: [8, 10, 12],
  groups: [
    { id: 'spread', label: '全域散布', hint: '从全城网格上随机选取不同站点。' },
    { id: 'clusters', label: '双区聚集', hint: '两个相隔较远的街区内，分别随机放置一半站点。' },
    { id: 'street', label: '沿街等距', hint: '站点沿东西向街道等距排开，每个样本改变间距或位置。' },
    { id: 'columns', label: '双列交错', hint: '两排站点隔街相望，沿南北方向交替出现。' },
  ],
  methods: [
    { id: 'brute', name: '逐对枚举', replay: false },
    { id: closest.id, name: '分治法' },
  ],
  metrics: [
    {
      label: '距离计算次数',
      description: '每计算一对站点的欧氏距离平方记 1 次。排序、筛选候选点和递归开销未计入。',
    },
  ],
  sample,
  measure,
  discuss(group) {
    if (group === 'clusters')
      return '两区内部已找到很短的距离，最外层的中线附近没有候选点。回放最后一次合并，看看分治法跳过了哪些跨区点对。'
    if (group === 'street')
      return '最短距离有多个并列答案。最外层合并时，中线两侧各有一个站点入带，为什么比较后仍会保留左边的答案？'
    if (group === 'columns')
      return '左右两列的站点都进入了最外层候选带。按纵坐标看，相邻站点恰好分属两侧。与双区聚集相比，多算了几次距离？'
    return '逐对枚举总要计算 n(n−1)/2 次。分治法先用两侧各自的最短距离缩小候选带，再按纵向间距筛选。换一个样本，看带内点数如何变化。'
  },
}

export function PointsPreview({ data }: { data: string }) {
  const { steps, sites, best } = solve(data)
  const root = steps.find(
    ({ scene }) => scene.kind === 'closest' && scene.depth === 0 && scene.band,
  )?.scene
  const band = root?.kind === 'closest' ? root.band : undefined
  const x = (a: number) => 180 + 1.6 * a,
    y = (b: number) => 62 - 1.6 * b
  const [u, v] = best.ids
  const name = (i: number) => letter(i) + '(' + sites[i].join(', ') + ')'
  const count = band?.ids.length ?? 0
  return (
    <svg
      width="100%"
      viewBox="0 0 360 150"
      role="img"
      aria-label={`${sites.length} 个站点，最外层候选带内有 ${count} 个站点，最近的一对为 ${name(u)} 和 ${name(v)}`}
    >
      <g stroke="var(--grid)">
        {indices(11).map((i) => (
          <path key={i} d={`M${20 + 32 * i} 0v124`} />
        ))}
        {indices(4).map((i) => (
          <path key={i} d={`M0 ${14 + 32 * i}h360`} />
        ))}
      </g>
      {band && (
        <g>
          <rect
            x={x(band.x - band.radius)}
            width={3.2 * band.radius}
            height={124}
            fill="var(--purple)"
            opacity=".16"
          />
          <path d={`M${x(band.x)} 0v124`} stroke="var(--purple)" strokeDasharray="4 3" />
        </g>
      )}
      <line
        x1={x(sites[u][0])}
        y1={y(sites[u][1])}
        x2={x(sites[v][0])}
        y2={y(sites[v][1])}
        stroke="var(--amber)"
        strokeWidth={3}
      />
      {sites.map(([a, b], i) => {
        const nearest = u === i || v === i
        return (
          <circle
            key={i}
            cx={x(a)}
            cy={y(b)}
            r={nearest ? 4.6 : 3.8}
            fill={nearest ? 'var(--orange)' : 'var(--deep)'}
            stroke={nearest ? 'var(--amber)' : 'var(--panel)'}
            strokeWidth={1.2}
          >
            <title>{name(i)}</title>
          </circle>
        )
      })}
      <g fill="var(--body)" fontSize={12}>
        <rect x={64} y={134} width={13} height={10} fill="var(--purple)" opacity=".22" />
        <text x={83} y={143}>
          最外层候选带 · {count} 点
        </text>
        <circle cx={227} cy={139} r={4} fill="var(--orange)" stroke="var(--amber)" />
        <text x={237} y={143}>
          最近的一对
        </text>
      </g>
    </svg>
  )
}
