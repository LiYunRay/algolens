import {
  defineAlgorithm,
  indices,
  integer,
  letter,
  randomInt,
  show,
  type InputSpec,
  type Point,
  type Step,
} from '../../core/model'
import type { Candidate, ClosestScene } from '../../core/closest'

const sample = '-9 1\n7 4\n-6 -4\n-1 0\n1 1\n4 -4\n-4 4\n10 -1'
const input: InputSpec<Point[]> = {
  sample,
  label: '平面点集',
  hint: '每行一个点，依次写 x 和 y。输入 2 至 14 行，坐标为 −100 至 100 的整数。按输入顺序命名为 A、B、C …，允许重合。',
  presets: [
    { label: '跨过中线', data: sample },
    { label: '重合点', data: '-8 -3\n-4 3\n1 0\n1 0\n5 4\n8 -2' },
    { label: '同一竖线', data: '2 -8\n2 6\n2 2\n2 -3\n2 1\n2 10' },
    { label: '多个最优解', data: '-4 -4\n4 -4\n-4 4\n4 4' },
    { label: '无需跨带', data: '-8 2\n-7 1\n3 -3\n8 2' },
  ],
  random: () =>
    indices(10)
      .map((i) => [2 * i - 9, randomInt(-4, 4)].join(' '))
      .join('\n'),
  parse({ data }) {
    const rows = data.trim().split(/\r?\n/)
    if (rows.length < 2 || rows.length > 14) throw new Error('请填写 2 至 14 行点坐标。')
    return rows.map((row, i): Point => {
      const parts = row.trim().split(/[\s,，、]+/)
      if (parts.length !== 2) throw new Error('点 ' + letter(i) + ' 需要 x 和 y 两个坐标。')
      return [integer(parts[0], -100, 100, 'x 坐标'), integer(parts[1], -100, 100, 'y 坐标')]
    })
  },
}

const label = (pair: Candidate) => pair.ids.map(letter).join('–')
const distance = (pair: Candidate) => show(Math.sqrt(pair.squared))
export default defineAlgorithm(
  {
    id: 'closest-pair',
    title: '平面最近点对',
    english: 'Closest Pair of Points',
    category: 'divide',
    difficulty: '挑战',
    keywords: [
      '算法导论',
      'CLRS',
      '最近点对',
      '计算几何',
      '最近点',
      '分治法',
      '欧氏距离',
      '最短距离',
      'closest pair',
    ],
    time: 'O(n log n)',
    space: 'O(n)',
    summary:
      '在平面上找距离最短的两个点。按横坐标把点分为左右两半，各自递归求解。设两侧较短的距离是 δ，能改写答案的跨侧点对一定都在距分界线小于 δ 的带内。',
    insight:
      '带内点按 y 从小到大排列。对每个点，后续只看纵坐标差小于 δ 的点。它们落在宽 2δ、高 δ 的矩形里。把两侧各自的正方形分成四小格，同侧每格至多一个点，否则距离会小于 δ。合计至多八个点，除去当前点只需看后七个。按 x、y 各排序一次，递归时按 x 排名拆分 y 序列，每层只需线性扫描。δ 为零时可直接返回。',
    experiment:
      '在“跨过中线”中预测左右两侧各自的答案，再看 D、E 如何改写结果。换成“同一竖线”，观察横坐标相同时按排名划分为什么仍然可行。',
    quiz: {
      question: '两侧各自的最小距离为 4 和 6。要找到更短的跨侧点对，需要保留哪些点？',
      choices: ['离分界线小于 4 的点', '只保留每侧离分界线最近的一个点', '只看右侧的点'],
      correct: 0,
      why: '现有答案是 4。跨侧线段的水平跨度至少等于任一端点到分界线的距离，因此两个端点都必须离线小于 4。',
    },
    code: `X, Y = sort_x(P), sort_y(P)
def closest(X, Y):
    if len(X) <= 3: return brute(X)
    L, R, x = split_by_rank(X)
    YL, YR = partition(Y, L, R)
    a = closest(L, YL)
    b = closest(R, YR)
    best = closer(a, b)
    if best.d == 0: return best
    S = [p in Y if |p.x-x| < best.d]
    for p in S:
        for q in next_seven(S, p):
            if q.y-p.y >= best.d: break
            if same_side(p, q): continue
            best = closer(best, (p, q))
    return best
return closest(X, Y)`,
  },
  input,
  (points) => {
    const n = points.length,
      steps: Step[] = []
    const x = (i: number) => points[i][0],
      y = (i: number) => points[i][1]
    const order = indices(n).sort((a, b) => x(a) - x(b) || y(a) - y(b) || a - b)
    const byY = indices(n).sort((a, b) => y(a) - y(b) || x(a) - x(b) || a - b)
    const rank: number[] = []
    order.forEach((id, k) => {
      rank[id] = k
    })
    let comparisons = 0
    type Frame = Pick<ClosestScene, 'lo' | 'hi' | 'depth' | 'mid' | 'band' | 'best' | 'probe' | 'pruned'>
    function record(frame: Frame, line: number, title: string, note: string) {
      const { best, probe } = frame
      const row = (key: string, pair?: Candidate) =>
        pair ? [key, label(pair), pair.squared, distance(pair)] : [key, '–', '–', '–']
      steps.push({
        line,
        title,
        note,
        scene: { kind: 'closest', points, order, comparisons, ...frame },
        table: [['状态', '点对', '距离²', '距离'], row('本层最优', best), row('比较', probe)],
      })
    }
    const root = { lo: 0, hi: n, depth: 0 }
    record(
      root,
      1,
      '先固定两种顺序',
      '点名沿用输入顺序。下方按 x 坐标排序，横坐标相同时再看 y。另存一份 y 有序的点列，用于合并。',
    )
    function compare(frame: Frame, u: number, v: number) {
      const squared = (x(u) - x(v)) ** 2 + (y(u) - y(v)) ** 2
      const probe: Candidate = { ids: [u, v], squared }
      const improved = !frame.best || squared < frame.best.squared
      comparisons++
      const line = frame.band ? 15 : 3
      const dx = Math.abs(x(u) - x(v)),
        dy = Math.abs(y(u) - y(v))
      record(
        { ...frame, probe },
        line,
        (frame.band ? '跨侧比较 ' : '直接比较 ') + label(probe),
        `距离平方为 ${dx}² + ${dy}² = 【${squared}】。${!frame.best ? '这是该子问题的第一对点。' : improved ? '比当前的 ' + frame.best.squared + ' 小，更新答案。' : '没有严格变小，保留 ' + label(frame.best) + '。'}`,
      )
      if (improved) {
        frame.best = probe
        record(
          frame,
          line,
          '记录更近的点对',
          `当前子问题选中 【${label(probe)}】。${squared === 0 ? '两个点重合，距离已经达到下界 0。' : '距离为 √' + squared + '，显示值为 ' + distance(probe) + '。'}`,
        )
      }
    }
    function solve(lo: number, hi: number, ys: number[], depth: number): Candidate {
      const frame: Frame = { lo, hi, depth }
      if (hi - lo <= 3) {
        for (let i = lo; i < hi; i++) for (let j = i + 1; j < hi; j++) compare(frame, order[i], order[j])
        return frame.best!
      }
      const mid = Math.floor((lo + hi) / 2)
      frame.mid = mid
      const center = (x(order[mid - 1]) + x(order[mid])) / 2
      const left = (p: number) => rank[p] < mid
      record(
        frame,
        4,
        '按排名分成两半',
        `左边 ${mid - lo} 个点，右边 ${hi - mid} 个点。分界线 x = 【${center}】。${x(order[mid - 1]) === x(order[mid]) ? '线上有并列的点，按下方排序的位置分组。' : '先求左边，再求右边。'}`,
      )
      const yl = ys.filter(left),
        yr = ys.filter((p) => !left(p))
      record(
        frame,
        6,
        '递归处理左半边',
        `左半边按 y 依次是 【${yl.map(letter).join('、')}】。从原序列中依次筛出，避免重新排序。`,
      )
      const a = solve(lo, mid, yl, depth + 1)
      record(
        { ...frame, best: a },
        7,
        '递归处理右半边',
        `左侧返回 【${label(a)}】，距离 ${distance(a)}。右侧按 y 依次是 ${yr.map(letter).join('、')}。`,
      )
      const b = solve(mid, hi, yr, depth + 1)
      frame.best = a.squared <= b.squared ? a : b
      const squared = frame.best.squared
      record(
        frame,
        8,
        '合并左右答案',
        `左侧 ${label(a)} 的距离平方为 ${a.squared}，右侧 ${label(b)} 为 ${b.squared}。取较小值 【${squared}】 作为上界。`,
      )
      if (!squared) {
        record(frame, 9, '遇到重合点', '最短距离已经是 【0】，无需再找跨侧点对。')
        return frame.best
      }
      const ids = ys.filter((i) => (x(i) - center) ** 2 < squared)
      frame.band = { x: center, radius: Math.sqrt(squared), ids }
      record(
        frame,
        10,
        '筛出中线两侧的点',
        `距中线小于 δ = √${squared} 的点有 【${ids.length}】 个。${ids.length ? '按 y 依次是 ' + ids.map(letter).join('、') + '。' : '没有跨侧点对能改写答案。'}`,
      )
      for (let i = 0; i < ids.length && frame.best.squared > 0; i++) {
        const u = ids[i]
        for (let j = i + 1; j < ids.length && j <= i + 7; j++) {
          const v = ids[j]
          if ((y(v) - y(u)) ** 2 >= frame.best.squared) {
            record(
              { ...frame, pruned: [u, v] },
              13,
              '按纵向距离剪枝',
              `${letter(u)} 与 ${letter(v)} 的纵坐标差为 【${y(v) - y(u)}】，已不小于当前最短距离。从 ${letter(u)} 出发，无需再看后面的点。`,
            )
            break
          }
          if (left(u) !== left(v)) compare(frame, u, v)
          if (frame.best.squared === 0) break
        }
      }
      record(
        frame,
        16,
        '返回本层最优解',
        `本层 ${hi - lo} 个点中，最近的一对为 【${label(frame.best)}】，距离 ${distance(frame.best)}。同一侧的点对已经在递归中处理。`,
      )
      return frame.best
    }
    const best = solve(0, n, byY, 0)
    record(
      { ...root, best },
      17,
      '得到最近点对',
      `【${best.ids.map((i) => letter(i) + '(' + points[i].join(', ') + ')').join(' 和 ')}】 距离为 √${best.squared}。共比较 ${comparisons} 对，全部枚举需 ${(n * (n - 1)) / 2} 对。`,
    )
    return {
      steps,
      answer: { pair: best.ids, squared: best.squared, distance: Math.sqrt(best.squared), comparisons },
    }
  },
)
