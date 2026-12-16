import {
  defineAlgorithm,
  indices,
  letter,
  numbers,
  randomInt,
  type InputSpec,
  type Point,
  type Step,
} from '../../core/model'
import { orientation } from '../../core/geometry'
const points: InputSpec<Point[]> = {
  label: '平面点集',
  hint: '每行填写一个点的 x 和 y 坐标。输入 3 至 14 个不同的点，坐标为 0 至 100 的整数。',
  sample: '8 45\n20 12\n29 68\n39 36\n51 92\n61 21\n68 60\n88 76\n94 31\n50 48',
  random: () =>
    indices(10)
      .map((i) => [i * 9 + randomInt(2, 9), randomInt(5, 94)].join(' '))
      .join('\n'),
  parse({ data }) {
    const lines = data.trim().split(/\r?\n/)
    if (lines.length < 3 || lines.length > 14) throw new Error('请填写 3 至 14 行坐标。')
    const pts = lines.map((line) => numbers(line, 2, 2, 0, 100) as Point)
    if (new Set(pts.map((p) => p.join(','))).size !== pts.length) throw new Error('点的坐标不能重复。')
    return pts
  },
}
function geometry(p: Point[]) {
  const steps: Step[] = []
  const order = (a: number, b: number) => p[a][0] - p[b][0] || p[a][1] - p[b][1]
  const delta = (a: number, b: number, axis: number) => p[b][axis] - p[a][axis]
  function cross(a: number, b: number, c: number) {
    return orientation(p[a], p[b], p[c])
  }
  const dist = (a: number, b: number) => delta(a, b, 0) ** 2 + delta(a, b, 1) ** 2
  function record(
    line: number,
    title: string,
    note: string,
    chains: number[][],
    probe: number[] = [],
    focus?: number,
    closed = false,
  ) {
    const value = probe.length === 3 ? cross(probe[0], probe[1], probe[2]) : null
    steps.push({
      line,
      title,
      note,
      scene: { kind: 'points', points: p, chains: chains.map((c) => [...c]), probe, focus, closed },
      table:
        value === null
          ? [
              ['点数', closed ? '凸包顶点数' : '已选点数'],
              [p.length, new Set(chains.flat()).size],
            ]
          : [
              ['有向点列', '叉积', '转向'],
              [probe.map(letter).join(' → '), value, value === 0 ? '共线' : value > 0 ? '左转' : '右转'],
            ],
    })
  }
  return { steps, order, cross, dist, record }
}

const andrew = defineAlgorithm(
  {
    id: 'andrew',
    title: 'Andrew 单调链凸包',
    category: 'geometry',
    english: 'Monotone Chain Convex Hull',
    difficulty: '进阶',
    time: 'O(n log n)',
    space: 'O(n)',
    summary:
      '想象用一根橡皮筋套住所有点，松手后它围出的就是凸包。按横坐标排序后，分别从两个方向构建下凸链与上凸链。',
    insight:
      '沿逆时针方向走凸包边界，每一步都应该左转。加入新点时，若最后三个点的叉积不为正，就弹出中间点。每个点在每条链中至多入栈和出栈各一次。',
    experiment: '把三个点改为共线，例如 (0,0)、(50,50)、(100,100)。观察中间点为什么最终会被弹出。',
    quiz: {
      question: '如果想只保留凸包的极点，遇到三个共线的点该怎么做？',
      choices: ['保留中间点', '弹出中间点', '停止扫描'],
      correct: 1,
      why: '按坐标有序扫描时，中间点位于首尾点的连线上，移除它不会改变凸包。',
    },
    code: `P = sort(points, by=(x, y))
def chain(P):
    S = []
    for p in P:
        while len(S) >= 2:
            if cross(S[-2], S[-1], p) > 0:
                break
            S.pop()
        S.push(p)
    return S[:-1]
return chain(P) + chain(reverse(P))`,
  },
  points,
  (p) => {
    const { steps, cross, order, record } = geometry(p)
    const sorted = indices(p.length).sort(order),
      chains: number[][] = []
    record(
      1,
      '按坐标排序',
      `先比较横坐标，相同时比较纵坐标。扫描顺序为 ${sorted.map(letter).join(' → ')}。`,
      [],
    )
    function scan(ids: number[], name: string) {
      const stack: number[] = []
      chains.push(stack)
      for (const c of ids) {
        while (stack.length >= 2) {
          const a = stack.at(-2)!,
            b = stack.at(-1)!,
            v = cross(a, b, c)
          record(
            6,
            `${name} · 判断转向`,
            `从 ${letter(a)} 经 ${letter(b)} 走向 ${letter(c)}，叉积为 【${v}】。${v > 0 ? '形成左转，保留末点。' : '没有形成左转，需要回退。'}`,
            chains,
            [a, b, c],
            c,
          )
          if (v > 0) break
          stack.pop()
          record(
            8,
            `弹出 ${letter(b)}`,
            `移除 【${letter(b)}】，再尝试把 ${letter(c)} 接到新的末端。`,
            chains,
            [a, c],
            c,
          )
        }
        stack.push(c)
        record(
          9,
          `加入 ${letter(c)}`,
          `${name}目前有 ${stack.length} 个顶点。继续检查下一个点。`,
          chains,
          [],
          c,
        )
      }
      return stack.slice(0, -1)
    }
    const answer = [...scan(sorted, '下凸链'), ...scan([...sorted].reverse(), '上凸链')]
    record(
      11,
      '拼接两条链',
      `去掉重复端点，凸包由 【${answer.map(letter).join(' → ')}】 构成。`,
      [answer],
      [],
      undefined,
      true,
    )
    return { steps, answer }
  },
)

const jarvis = defineAlgorithm(
  {
    id: 'jarvis',
    title: 'Jarvis 礼品包装法',
    category: 'geometry',
    english: 'Jarvis March',
    difficulty: '进阶',
    time: 'O(nh)',
    space: 'O(h)',
    summary:
      '从最左下的极点出发，像绕线包装礼物一样，每次找出一条使所有点都在其左侧或线上的边，直到回到出发点。h 表示凸包顶点数。',
    insight:
      '从当前点朝候选点看，如果另一个点在右侧，说明候选边还没有贴住外围。换成更靠右的点，直到所有点都在左侧或线上。共线时保留最远的点。',
    experiment: '增加一些内部点，保持凸包顶点数 h 不变。对比单调链算法，哪一种会反复检查内部点？',
    quiz: {
      question: '点数相同时，哪一种情况需要的扫描轮数更少？',
      choices: ['大部分点都在凸包内部', '所有点都在圆周上', '两者完全一样'],
      correct: 0,
      why: '每次扫描全部 n 个点只产生一条凸包边，凸包的顶点越少，需要扫描的轮数越少。',
    },
    code: `s = leftmost(P)
u = s
repeat:
    hull.append(u)
    v = any_point_except(u)
    for p in P except u, v:
        z = cross(u, v, p)
        if z < 0 or farther_collinear:
            v = p
    u = v
until u == s
return hull`,
  },
  points,
  (p) => {
    const { steps, order, dist, cross, record } = geometry(p)
    const start = indices(p.length).reduce((a, b) => (order(a, b) < 0 ? a : b)),
      answer: number[] = []
    let u = start
    record(
      1,
      '寻找起点',
      `横坐标最小且在其中位置最低的点 【${letter(start)}】 一定在凸包上。`,
      [],
      [],
      u,
    )
    do {
      answer.push(u)
      let v = u === 0 ? 1 : 0
      record(5, '设定候选边', `从 ${letter(u)} 出发，先尝试连接 【${letter(v)}】。`, [answer], [u, v], u)
      for (let k = 0; k < p.length; k++) {
        if (k === u || k === v) continue
        const z = cross(u, v, k),
          change = z < 0 || (z === 0 && dist(u, k) > dist(u, v))
        record(
          change ? 9 : 7,
          change ? '替换候选点' : '保留候选点',
          `叉积为 【${z}】。${change ? (z < 0 ? '测试点在右侧' : '测试点共线且更远') + '，改选 ' + letter(k) + '。' : '继续选择 ' + letter(v) + '。'}`,
          [answer],
          [u, v, k],
          k,
        )
        if (change) v = k
      }
      u = v
    } while (u !== start)
    record(
      12,
      '回到起点',
      `得到凸包 【${answer.map(letter).join(' → ')}】，一共扫描了 ${answer.length} 轮。`,
      [answer],
      [],
      undefined,
      true,
    )
    return { steps, answer }
  },
)
export default [andrew, jarvis]
