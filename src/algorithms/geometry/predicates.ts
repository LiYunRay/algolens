import {
  defineAlgorithm,
  integer,
  letter,
  randomInt,
  show,
  type InputSpec,
  type Point,
  type PredicateScene,
  type Step,
} from '../../core/model'
import { inBox, intersection, onSegment, orientation } from '../../core/geometry'

const format = ([x, y]: Point) => `(${show(x)}, ${show(y)})`
const side = (v: number) => (v > 0 ? '左侧' : v < 0 ? '右侧' : '共线')
const samePoint = (p: Point, q: Point) => p[0] === q[0] && p[1] === q[1]
function coordinates(
  count: 3 | 4,
  sample: string,
  presets: { label: string; data: string }[],
): InputSpec<Point[]> {
  return {
    sample,
    presets,
    label: count === 3 ? '点 A、B、C 的坐标' : '线段 AB 和 CD 的端点',
    hint: `按 ${count === 3 ? 'A、B、C' : 'A、B、C、D'} 的顺序，每行填写一个点的 x 和 y，用空格或逗号分隔。坐标均为 −100 至 100 的整数，允许重合。`,
    random() {
      const x = randomInt(-8, -4),
        y = randomInt(-3, 3),
        k = randomInt(-3, 3)
      const a = [x, y],
        b = [-x, k],
        c = [randomInt(-7, 7), randomInt(-4, 4)]
      if (count === 3) {
        if (Math.random() < 0.5) {
          b[1] = -y
          c[0] = 0
          c[1] = 0
        }
        return [a, b, c].map((p) => p.join(' ')).join('\n')
      }
      return [a, b, [randomInt(-7, 1), randomInt(1, 4)], [randomInt(-1, 7), randomInt(-4, -1)]]
        .map((p) => p.join(' '))
        .join('\n')
    },
    parse({ data }) {
      const lines = data.trim().split(/\r?\n/)
      if (lines.length !== count) throw new Error(`请按顺序填写 ${count} 行坐标，每行两个整数。`)
      return lines.map((line, i): Point => {
        const parts = line.trim().split(/[\s,，、]+/)
        if (parts.length !== 2) throw new Error(`点 ${letter(i)} 需要 x 和 y 两个坐标。`)
        return [integer(parts[0], -100, 100, 'x 坐标'), integer(parts[1], -100, 100, 'y 坐标')]
      })
    },
  }
}
const abc = coordinates(3, '-8 -4\n8 4\n2 1', [
  { label: '共线', data: '-8 -4\n8 4\n2 1' },
  { label: '偏离直线', data: '-8 -4\n8 4\n2 3' },
  { label: '垂直线', data: '1 -4\n1 4\n1 0' },
  { label: '延长线上', data: '-8 -3\n1 0\n7 2' },
  { label: '两点重合', data: '-4 -2\n-4 -2\n5 3' },
])
const abcd = coordinates(4, '-8 -3\n8 3\n-6 4\n6 -4', [
  { label: '内部相交', data: '-8 -3\n8 3\n-6 4\n6 -4' },
  { label: '端点接触', data: '-8 -3\n8 -3\n2 -3\n5 4' },
  { label: '共线重叠', data: '-8 -4\n4 2\n-4 -2\n8 4' },
  { label: '平行分离', data: '-8 -4\n6 1\n-6 0\n8 5' },
  { label: '共线分离', data: '-9 0\n-2 0\n2 0\n8 0' },
  { label: '非整数交点', data: '-7 -3\n8 4\n-7 4\n8 -3' },
  { label: '退化为点', data: '-8 -4\n8 4\n2 1\n2 1' },
])
function recorder(points: Point[], mode: PredicateScene['mode']) {
  const steps: Step[] = []
  function add(
    line: number,
    title: string,
    note: string,
    table: Step['table'],
    extra: Partial<PredicateScene> = {},
  ) {
    steps.push({ line, title, note, table, scene: { kind: 'predicate', mode, points, ...extra } })
  }
  return { add, steps }
}
const collinear = defineAlgorithm(
  {
    id: 'collinear',
    category: 'geometry',
    title: '三点共线判定',
    english: 'Collinearity · Orientation',
    difficulty: '入门',
    keywords: ['叉积', '共线判定', '三角形面积', '方向'],
    time: 'O(1)',
    space: 'O(1)',
    summary:
      '三个点在同一条直线上时，它们围出的三角形面积为零。用向量 AB 和 AC 的叉积，可以同时判定共线与转向。',
    insight:
      '叉积等于三角形有向面积的两倍。正数表示 C 在有向直线 AB 左侧，负数表示在右侧。这里直接计算整数乘法和减法，垂直线也适用。若 A、B 重合，叉积仍为零，但这两点无法单独确定唯一的直线。',
    experiment:
      '把 C 拖到直线两侧，观察符号怎样改变。再选“延长线上”，切换到点在线段上判定，看看同一组点的答案有何不同。',
    quiz: {
      question: 'AB 是一条垂直线时，哪种方法仍然可以直接判定共线？',
      choices: ['分别计算两条直线的斜率', '判断向量 AB 和 AC 的叉积是否为 0', '只比较三个点的纵坐标'],
      correct: 1,
      why: '叉积不需要用横坐标差做除法。AB 垂直时，公式仍能正确得出结果。',
    },
    code: `A, B, C = points
u, v = B - A, C - A
z = u.x * v.y - u.y * v.x
return z == 0`,
  },
  abc,
  (points) => {
    const [a, b, c] = points,
      { add, steps } = recorder(points, 'collinear')
    const u: Point = [b[0] - a[0], b[1] - a[1]],
      v: Point = [c[0] - a[0], c[1] - a[1]]
    const z = orientation(a, b, c),
      triangle: [number, number, number] = [0, 1, 2]
    const table = [
      ['叉积', '三角形面积', '判定'],
      [z, Math.abs(z) / 2, z === 0 ? '共线' : '不共线'],
    ]
    add(1, '观察三个点', '先预测 C 是否落在直线 AB 上。拖动任一点，可直接看到新的判定结果。', [
      ['点', 'A', 'B', 'C'],
      ['坐标', ...points.map(format)],
    ])
    add(
      2,
      '从 A 出发构造向量',
      `分别减去 A 的坐标，得到 AB = 【${format(u)}】，AC = 【${format(v)}】。`,
      [
        ['向量', 'x', 'y'],
        ['AB', ...u],
        ['AC', ...v],
      ],
      { triangle },
    )
    add(
      3,
      '计算二维叉积',
      `两项乘积分别是 ${u[0] * v[1]} 和 ${u[1] * v[0]}，相减得到 【${z}】。它的绝对值是三角形面积的两倍。`,
      [
        ['AB × AC', '面积'],
        [z, Math.abs(z) / 2],
      ],
      { triangle },
    )
    const result = z === 0 ? '三点共线' : '三点不共线'
    add(
      4,
      result,
      samePoint(a, b)
        ? 'A 与 B 重合。存在经过这三个点的直线，叉积为 0，但 A 和 B 不能唯一确定直线。'
        : z === 0
          ? '叉积为 【0】，三角形面积为 0。C 在直线 AB 上，也可能位于线段之外。'
          : `叉积为 【${z}】，C 在有向直线 AB 的${side(z)}。三角形面积为 ${Math.abs(z) / 2}。`,
      table,
      { triangle, result },
    )
    return { steps, answer: z === 0 }
  },
)
const on = defineAlgorithm(
  {
    id: 'point-on-segment',
    category: 'geometry',
    title: '点在线段上判定',
    english: 'Point on Segment',
    difficulty: '入门',
    keywords: ['点与线段', '包含', '叉积', '共线'],
    time: 'O(1)',
    space: 'O(1)',
    summary:
      '判断 C 是否落在闭线段 AB 上，两个端点也算。先验证共线，再检查 C 的横纵坐标是否都落在 A、B 围成的范围内。',
    insight:
      'ABC 共线只保证 C 在同一条直线上。再加上两个坐标都处于闭区间内，才能排除延长线。若 AB 缩成一个点，两个区间都只含一个值，条件仍然适用。',
    experiment: '选择“延长线上”。虽然叉积为零，C 在包围盒外。拖动 C 到端点 B，再观察结果。',
    quiz: {
      question: '已知 A、B、C 共线，还要检查什么才能确认 C 在线段 AB 上？',
      choices: ['C 的两个坐标都落在端点确定的闭区间内', '只要 A、B 不重合', '只要 C 与 A 的横坐标不同'],
      correct: 0,
      why: '范围检查能排除延长线上的点，对竖直、水平或退化的线段同样成立。',
    },
    code: `A, B, C = points
z = cross(B - A, C - A)
inside = in_box(C, A, B)
return z == 0 and inside`,
  },
  abc,
  (points) => {
    const [a, b, c] = points,
      { add, steps } = recorder(points, 'on-segment')
    const z = orientation(a, b, c),
      inside = inBox(a, b, c),
      ok = z === 0 && inside
    const checks = [
      ['叉积', '包围盒内', '在线段上'],
      [z, inside ? '是' : '否', ok ? '是' : '否'],
    ]
    const range = (k: number) => `[${Math.min(a[k], b[k])}, ${Math.max(a[k], b[k])}]`
    add(1, '确定闭线段 AB', '紫色线段包括两个端点。试着预测橙色点 C 是否在线段上。', [
      ['A', 'B', 'C'],
      points.map(format),
    ])
    add(
      2,
      '检查共线',
      `AB × AC = 【${z}】。${z === 0 ? '满足共线条件，仍需检查范围。' : '不满足共线条件，继续观察范围检查。'}`,
      [
        ['叉积', '共线'],
        [z, z === 0 ? '是' : '否'],
      ],
      { triangle: [0, 1, 2] },
    )
    add(
      3,
      '检查包围盒',
      `x 范围为 ${range(0)}，y 范围为 ${range(1)}。C ${inside ? '处于范围内' : '超出范围'}。`,
      [
        ['x 范围', 'y 范围', 'C'],
        [range(0), range(1), format(c)],
      ],
      { bounds: true },
    )
    const result = ok ? 'C 在线段 AB 上' : 'C 不在线段 AB 上'
    add(
      4,
      result,
      ok
        ? '两个条件同时成立，端点也属于闭线段。'
        : z === 0
          ? '三个点共线，但 C 的位置超出了线段两端的范围。'
          : '叉积不为零，点 C 偏离直线 AB。',
      checks,
      { result, bounds: true, hit: ok ? [c] : [] },
    )
    return { steps, answer: ok }
  },
)
const segments = defineAlgorithm(
  {
    id: 'segment-intersection',
    category: 'geometry',
    title: '线段相交判定',
    english: 'Segment Intersection',
    difficulty: '进阶',
    keywords: ['判定线段相交', '相交', '交点', '重叠', '跨立实验', '叉积'],
    time: 'O(1)',
    space: 'O(1)',
    summary:
      '判断两条闭线段 AB、CD 是否相交。用四个叉积检查是否互相跨立，再处理端点接触、共线重叠和退化为点的情形。',
    insight:
      '若 C、D 严格位于 AB 两侧，且 A、B 严格位于 CD 两侧，两条线段在内部相交。若有叉积为零，还要检查端点是否在另一条闭线段上。把四个端点中同时落在两条线段上的点去重。若有两个不同的点，它们之间就是重叠区间。',
    experiment:
      '依次切换“共线分离”和“共线重叠”。四个叉积完全相同，为什么答案不同？拖动一个端点让两条线段恰好接触。',
    quiz: {
      question: '四个叉积都为零时，能直接判断两条线段相交吗？',
      choices: ['能，必定相交', '不能，还要检查是否有公共点', '能，必定不相交'],
      correct: 1,
      why: '共线的两个有限区间可能分离、只接触一个点，也可能重叠一段。需要检查端点范围。',
    },
    code: `A, B, C, D = points
u = orient(A, B, C)
v = orient(A, B, D)
w = orient(C, D, A)
z = orient(C, D, B)
proper = u*v < 0 and w*z < 0
if proper: return crossing(A,B,C,D)
P = {p in points | on(AB,p) and on(CD,p)}
return span(P) if P else ∅`,
  },
  abcd,
  (points) => {
    const { add, steps } = recorder(points, 'segments')
    const [a, b, c, d] = points
    const result = intersection(a, b, c, d)
    const values: number[] = []
    const labels = ['ABC', 'ABD', 'CDA', 'CDB']
    const table = () => [labels, labels.map((_, i) => values[i] ?? '–')]
    add(
      1,
      '观察两条闭线段',
      '紫色为 AB，绿色为 CD。端点接触也算相交。拖动任一端点，可直接查看新的交集。',
      table(),
    )
    const triples: [number, number, number][] = [
      [0, 1, 2],
      [0, 1, 3],
      [2, 3, 0],
      [2, 3, 1],
    ]
    triples.forEach((triangle, i) => {
      const [u, v, x] = triangle.map((k) => points[k])
      const z = orientation(u, v, x),
        name = labels[i],
        line = name.slice(0, 2),
        pt = name[2]
      values.push(z)
      add(
        2 + i,
        `判断 ${pt} 相对 ${line} 的位置`,
        `叉积 ${name} = 【${z}】。${samePoint(u, v) ? '两个基准点重合，稍后检查重合点的位置。' : z === 0 ? pt + ' 在直线 ' + line + ' 上，仍需检查范围。' : pt + ' 在有向直线 ' + line + ' 的' + side(z) + '。'}`,
        table(),
        { triangle },
      )
    })
    const proper = result.type === 'cross'
    add(
      6,
      '检查严格跨立',
      proper
        ? '两对叉积分别异号，端点互相分居另一条直线两侧。交点在两条线段内部。'
        : '未满足严格跨立。继续检查是否有端点同时落在两条线段上。',
      table(),
      { bounds: !proper },
    )
    if (!proper) {
      const membership = (p: Point, q: Point) => points.map((x) => (onSegment(p, q, x) ? '是' : '否'))
      add(
        8,
        '逐个检查端点',
        '同一列里两个“是”表示该点在两条线段上。若几个端点坐标相同，只计一次。',
        [
          ['端点', 'A', 'B', 'C', 'D'],
          ['在 AB 上', ...membership(a, b)],
          ['在 CD 上', ...membership(c, d)],
        ],
        { bounds: true },
      )
    }
    const name = { cross: '内部相交', touch: '单点接触', overlap: '共线重叠', none: '两线段不相交' }[
      result.type
    ]
    const hit = result.points
    add(
      proper ? 7 : 9,
      name,
      proper
        ? `交点坐标为 【${format(hit[0])}】（显示至多两位小数）。`
        : result.type === 'touch'
          ? `唯一的公共点是 【${format(hit[0])}】。闭线段包含端点。`
          : result.type === 'overlap'
            ? `重叠区间从 【${format(hit[0])}】 到 【${format(hit[1])}】，有无穷多个公共点。`
            : '既不严格跨立，也没有端点同时位于两条闭线段上。交集为空。',
      table(),
      { result: name, hit },
    )
    return { steps, answer: result }
  },
)
export default [collinear, on, segments]
