import {
  defineAlgorithm,
  indices,
  numbers,
  randomInt,
  type InputSpec,
  type Step,
} from '../../core/model'
import type { RodScene, MatrixScene } from '../../core/cutting'

const rodPrices: InputSpec<number[]> = {
  label: '各长度的整段售价',
  hint: '按长度 1 到 n 顺序输入 1 至 10 个售价，用空格分隔。每个售价为 0 至 99 的整数，个数即钢条总长度 n。',
  sample: '1 5 8 9 10 17 17 20',
  presets: [
    { label: '贪心失手', data: '1 5 8 9' },
    { label: '整根最优', data: '1 3 4 7 15' },
    { label: '切成等长段', data: '1 6 7 8 9 10' },
    { label: '多种最优解', data: '2 4 6 8' },
    { label: '一根短钢条', data: '5' },
  ],
  random: () =>
    indices(7)
      .map((i) => randomInt(2, 6) * (i + 1))
      .join(' '),
  parse: ({ data }) => [0, ...numbers(data, 1, 10, 0, 99)],
}
const rod = defineAlgorithm(
  {
    id: 'rod-cutting',
    category: 'dp',
    title: '钢条切割',
    english: 'Rod Cutting',
    difficulty: '入门',
    keywords: ['算法导论', 'CLRS', '钢条', '切钢条', '收益', '最优切割', '完全背包'],
    time: 'O(n²)',
    space: 'O(n)',
    summary:
      '一根长 n 的钢条可以按整数长度切开销售，每种长度的售价为 p[i]。切割免费，各种长度都可重复出售。怎样卖完这根钢条才能拿到最多的钱？',
    insight:
      '固定首段长度 i，余下 j − i 的钢条必须也卖出最高价，否则改进余段就能让整根赚得更多。枚举所有首段，取 p[i] + r[j − i] 的最大值。i = j 代表整段出售。同价时保留最先尝试的较短首段。',
    experiment:
      '载入“贪心失手”。长度 3 的每单位售价最高，为什么先卖出这一段，反而少赚 1？再把长度 4 的售价改为 11 试试。',
    quiz: {
      question:
        '已知 p[2] = 5，长 3 的钢条最多卖 8。处理长 5 的钢条，若首段取 2，这个候选方案收益是多少？',
      choices: ['10', '13', '无法计算，必须先知道 p[5]'],
      correct: 1,
      why: '首段售价 5 加上余下 3 的最优收益 8，得到 13。需要和其他候选比较后，才能确定长度 5 的最优收益。',
    },
    code: `r[0] = 0
for j in 1 ... n:
    best = -∞
    for i in 1 ... j:
        v = p[i] + r[j-i]
        if v > best:
            best, first[j] = v, i
    r[j] = best
j = n
while j > 0:
    emit(first[j])
    j = j - first[j]
return r[n]`,
  },
  rodPrices,
  (prices) => {
    const n = prices.length - 1,
      steps: Step[] = []
    const best: (number | null)[] = prices.map(() => null),
      first: (number | null)[] = prices.map(() => null)
    best[0] = 0
    function add(
      line: number,
      title: string,
      note: string,
      stage: RodScene['stage'],
      length: number,
      table: Step['table'],
      candidate?: number,
      pieces: number[] = [],
    ) {
      steps.push({
        line,
        title,
        note,
        table,
        scene: {
          kind: 'rod',
          prices,
          stage,
          length,
          candidate,
          pieces: [...pieces],
          best: [...best],
          first: [...first],
        },
      })
    }
    add(
      1,
      '空钢条收益为零',
      `一根长 ${n} 的钢条整根卖能获得 【${prices[n]}】。切开会更赚吗？从 r[0] = 0 逐步求解。`,
      'start',
      0,
      [
        ['钢条总长', '整根售价', 'r[0]'],
        [n, prices[n], 0],
      ],
    )
    for (let j = 1; j <= n; j++) {
      let max = -Infinity
      for (let i = 1; i <= j; i++) {
        const v = prices[i] + best[j - i]!
        const improved = v > max
        const choice = improved
          ? i === 1
            ? '记下第一个候选。'
            : `超过 ${max}，更新最佳首段。`
          : v === max
            ? `收益相同，保留首段 ${first[j]}。`
            : `不及 ${max}，保留首段 ${first[j]}。`
        if (improved) {
          max = v
          first[j] = i
        }
        add(
          improved ? 7 : 6,
          i === j ? `尝试整段出售 · 长 ${j}` : `尝试首段 ${i} · 长 ${j}`,
          `首段售价 ${prices[i]} 加上余段 r[${j - i}] = ${best[j - i]}，合计 【${v}】。${choice}`,
          'compare',
          j,
          [
            ['长度 j', '首段 i', '候选收益', '目前最高'],
            [j, i, v, max],
          ],
          i,
        )
      }
      best[j] = max
      add(
        8,
        `确定长度 ${j} 的收益`,
        `所有首段都已试过。r[${j}] = 【${max}】，${first[j] === j ? '可把这一段整段卖出。' : `首段取 ${first[j]}，余下 ${j - first[j]!} 按已知最优方案出售。`}`,
        'settled',
        j,
        [
          ['长度 j', '最优首段', '最高收益'],
          [j, first[j]!, max],
        ],
        first[j]!,
      )
    }
    const pieces: number[] = []
    let earned = 0
    for (let j = n; j > 0;) {
      const i = first[j]!
      pieces.push(i)
      earned += prices[i]
      add(
        11,
        `还原第 ${pieces.length} 段`,
        `查 first[${j}] = 【${i}】，卖出长 ${i} 的一段，收入 ${prices[i]}。${j === i ? '钢条已全部售出。' : `接着查剩余长度 ${j - i}。`}`,
        'trace',
        j,
        [
          ['已售长度', '剩余长度', '已得收益'],
          [n - j + i, j - i, earned],
        ],
        i,
        pieces,
      )
      j -= i
    }
    const revenue = best[n]!
    add(
      13,
      '得到最优售卖方案',
      `${pieces.length === 1 ? '整根卖出即可' : `分段长度为 【${pieces.join(' + ')}】`}，总收益 【${revenue}】。${revenue > prices[n] ? `比整根卖多赚 ${revenue - prices[n]}。` : pieces.length === 1 ? '无需切割。' : '与整根卖出收益相同。'}`,
      'result',
      n,
      [
        ['切割次数', '整根售价', '最高收益'],
        [pieces.length - 1, prices[n], revenue],
      ],
      undefined,
      pieces,
    )
    return { steps, answer: { revenue, pieces } }
  },
)

const dimensions: InputSpec<number[]> = {
  label: '矩阵链的维数',
  hint: '输入 2 至 7 个 1 至 50 的整数。相邻两个数定义一个矩阵的行数和列数。例如 10 30 5 表示 10×30 与 30×5 两个矩阵。',
  sample: '30 35 15 5 10 20 25',
  presets: [
    { label: '三矩阵对比', data: '10 30 5 40' },
    { label: '从右开始', data: '40 5 30 10' },
    { label: '相同尺寸', data: '8 8 8 8 8' },
    { label: '单个矩阵', data: '8 12' },
  ],
  random: () =>
    indices(6)
      .map(() => 5 * randomInt(1, 10))
      .join(' '),
  parse: ({ data }) => numbers(data, 2, 7, 1, 50),
}
const matrix = defineAlgorithm(
  {
    id: 'matrix-chain',
    category: 'dp',
    title: '矩阵链乘法',
    english: 'Matrix Chain Multiplication',
    difficulty: '进阶',
    keywords: ['算法导论', 'CLRS', '区间 DP', '区间DP', '矩阵连乘', '最优括号化', '矩阵链', 'MCM'],
    time: 'O(n³)',
    space: 'O(n²)',
    summary:
      '按给定顺序把 n 个矩阵相乘。只改变括号位置，乘积不变，中间矩阵的尺寸却可能相差很大。目标是用常规矩阵乘法，把标量乘法次数降到最低。',
    insight:
      '用 m[i,j] 记录从 Aᵢ 到 Aⱼ 的最少乘法次数。假设最后一次相乘在 k 和 k + 1 之间分开，左右结果的尺寸一定为 p[i−1] × p[k] 与 p[k] × p[j]。因此这一步的成本固定，左右两边各自取最优即可。按区间长度从短到长填表，同价保留最小的 k。',
    experiment:
      '载入“三矩阵对比”。先乘左边两个矩阵，中间结果为 10×5。若先乘右边两个，中间结果变成 30×40。比较两种括号的总成本。',
    quiz: {
      question: '两矩阵的维数分别为 4×6 与 6×3。按常规矩阵乘法，需要多少次标量乘法？',
      choices: ['12', '36', '72'],
      correct: 2,
      why: '结果包含 4 × 3 个元素，每个元素对应长度 6 的内积，因此需要 4 × 6 × 3 = 72 次标量乘法。',
    },
    code: `m[i,i] = 0 for all i
for len in 2 ... n:
    for i in 1 ... n-len+1:
        j = i + len - 1
        best = ∞
        for k in i ... j-1:
            q = m[i,k] + m[k+1,j]
            q += p[i-1]*p[k]*p[j]
            if q < best:
                best, s[i,j] = q, k
        m[i,j] = best
order = parenthesize(s, 1, n)
return m[1,n], order`,
  },
  dimensions,
  (p) => {
    const n = p.length - 1,
      steps: Step[] = []
    const costs: (number | null)[][] = indices(n + 1).map((i) =>
      indices(n + 1).map((j) => (i === j ? 0 : null)),
    )
    const splits = indices(n + 1).map(() => indices(n + 1).map(() => 0))
    function add(
      line: number,
      title: string,
      note: string,
      stage: MatrixScene['stage'],
      i: number,
      j: number,
      table: Step['table'],
      k?: number,
      order = '',
    ) {
      steps.push({
        line,
        title,
        note,
        table,
        scene: {
          kind: 'matrix',
          dimensions: p,
          stage,
          i,
          j,
          k,
          split: splits[i][j] || undefined,
          order,
          costs: costs.map((row) => [...row]),
        },
      })
    }
    const range = (i: number, j: number) => `[${i}, ${j}]`
    const size = (i: number, j: number) => `${p[i - 1]} × ${p[j]}`
    add(
      1,
      '从对角线开始',
      `共有 【${n}】 个矩阵。单个矩阵无需相乘，代价为 0。表格第 i 行、第 j 列表示区间 [i, j]。`,
      'start',
      1,
      n,
      [
        ['矩阵个数', '结果尺寸', '单矩阵代价'],
        [n, size(1, n), 0],
      ],
    )
    for (let len = 2; len <= n; len++) {
      for (let i = 1; i <= n - len + 1; i++) {
        const j = i + len - 1
        let min = Infinity
        for (let k = i; k < j; k++) {
          const a = costs[i][k]!,
            b = costs[k + 1][j]!,
            c = p[i - 1] * p[k] * p[j]
          const q = a + b + c,
            better = q < min
          const choice = better
            ? k === i
              ? '暂取此断点。'
              : `优于 ${min}，更新断点。`
            : q === min
              ? `代价相同，保留 k = ${splits[i][j]}。`
              : `保留较小代价 ${min}。`
          if (better) {
            min = q
            splits[i][j] = k
          }
          add(
            better ? 10 : 9,
            `${range(i, j)} 尝试 k = ${k}`,
            `左右子链各需 ${a} 和 ${b} 次。最后相乘再用 ${p[i - 1]} × ${p[k]} × ${p[j]} = ${c} 次，合计 【${q}】。${choice}`,
            'compare',
            i,
            j,
            [
              ['区间', '断点 k', '候选代价', '目前最低'],
              [range(i, j), k, q, min],
            ],
            k,
          )
        }
        costs[i][j] = min
        const k = splits[i][j]
        add(
          11,
          `确定区间 ${range(i, j)}`,
          `在 A${k} 后断开，左右结果分别为 ${size(i, k)} 和 ${size(k + 1, j)}。区间最少需要 【${min}】 次乘法。`,
          'settled',
          i,
          j,
          [
            ['区间', '最优断点', '最低代价'],
            [range(i, j), k, min],
          ],
          k,
        )
      }
    }
    // Rebuild in postorder so each visible pair of parentheses wraps two finished expressions.
    const expressions = indices(n).map((i) => 'A' + (i + 1))
    function group(i: number, j: number): string {
      if (i === j) return 'A' + i
      const k = splits[i][j]
      const left = group(i, k),
        right = group(k + 1, j),
        expr = '(' + left + '×' + right + ')'
      expressions[i - 1] = expr
      expressions[k] = ''
      add(
        12,
        `给 ${range(i, j)} 加括号`,
        `查到断点 【${k}】，把 ${range(i, k)} 与 ${range(k + 1, j)} 的结果相乘，得到 ${size(i, j)} 矩阵。`,
        'trace',
        i,
        j,
        [
          ['左侧尺寸', '右侧尺寸', '合并代价'],
          [size(i, k), size(k + 1, j), p[i - 1] * p[k] * p[j]],
        ],
        k,
        expressions.filter(Boolean).join('×'),
      )
      return expr
    }
    const order = group(1, n),
      cost = costs[1][n]!
    add(
      13,
      '读出最优顺序',
      `最少需要 【${cost}】 次标量乘法。${n === 1 ? '只有一个矩阵，无需加括号。' : '从最内层括号开始计算，'}最终结果尺寸为 ${size(1, n)}。`,
      'result',
      1,
      n,
      [
        ['矩阵个数', '结果尺寸', '最少乘法次数'],
        [n, size(1, n), cost],
      ],
      splits[1][n] || undefined,
      order,
    )
    return { steps, answer: { cost, order } }
  },
)

export default [rod, matrix]
