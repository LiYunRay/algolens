import {
  arraySpec,
  defineAlgorithm,
  indices,
  integer,
  numbers,
  randomInt,
  type InputSpec,
  type Point,
  type Step,
} from '../../core/model'

function matrix(rows: string[], cols: string[]) {
  const cells: (number | null)[][] = rows.map((_, i) => cols.map((_, j) => (i && j ? null : 0)))
  const steps: Step[] = []
  function record(
    line: number,
    title: string,
    note: string,
    focus: Point,
    refs: Point[] = [],
    path?: Point[],
  ) {
    const [i, j] = focus
    steps.push({
      line,
      title,
      note,
      scene: {
        kind: 'grid',
        rows,
        cols,
        cells: cells.map((row) => [...row]),
        focus,
        refs,
        path: path?.slice(),
      },
      table: [
        ['行 i', '列 j', 'dp[i][j]'],
        [i, j, cells[i][j] ?? '–'],
      ],
    })
  }
  return { cells, steps, record }
}
const strings: InputSpec<[string[], string[]]> = {
  label: '两个字符串',
  hint: '每行一个字符串，每个 1 至 9 个字符。可以使用中文，区分大小写。',
  sample: 'ABCBDAB\nBDCABA',
  random: () =>
    indices(2)
      .map(() =>
        indices(7)
          .map(() => 'ABCD'[randomInt(0, 3)])
          .join(''),
      )
      .join('\n'),
  parse({ data }) {
    const lines = data
      .trim()
      .split(/\r?\n/)
      .map((s) => Array.from(s.trim()))
    if (
      lines.length !== 2 ||
      lines.some((a) => a.length < 1 || a.length > 9 || a.some((s) => /\s/.test(s)))
    )
      throw new Error('需要两行字符串，每行 1 至 9 个字符，不能包含空格。')
    return [lines[0], lines[1]]
  },
}
const lcs = defineAlgorithm(
  {
    id: 'lcs',
    category: 'dp',
    title: '最长公共子序列',
    english: 'Longest Common Subsequence · LCS',
    difficulty: '进阶',
    time: 'O(mn)',
    space: 'O(mn)',
    summary: '从两个字符串中各删去若干字符，保留剩余字符的相对次序。目标是得到尽可能长的相同序列。',
    insight:
      'dp[i][j] 只处理前 i 和前 j 个字符。若末尾相同，就能把它们接到左上角的答案后面。若不同，至少要舍弃其中一个末尾，取上方与左方的较大值。',
    experiment: '输入 ABC 和 ACB，比较表格中不同的回溯路线。长度相同的最优答案一定唯一吗？',
    quiz: {
      question: '当两个前缀的末尾字符不同时，为什么取上方和左方的最大值？',
      choices: ['至少一个末尾不能被同时匹配', '两个字符都必须删掉', '所有字符必须连续'],
      correct: 0,
      why: '公共子序列不能同时用这两个不同的字符作为结尾。丢弃任一方的末尾，就覆盖了所有可能。',
    },
    code: `dp = zeros(m+1, n+1)
for i in 1 ... m:
    for j in 1 ... n:
        if x[i-1] == y[j-1]:
            dp[i][j] = dp[i-1][j-1] + 1
        else:
            dp[i][j] = max(dp[i-1][j],
                           dp[i][j-1])
seq = backtrack(dp, x, y)
return dp[m][n], seq`,
  },
  strings,
  ([x, y]) => {
    const { cells: d, steps, record } = matrix(['∅', ...x], ['∅', ...y])
    record(1, '建立前缀表', '第一行和第一列表示空串。任何字符串与空串的公共子序列长度都是 0。', [0, 0])
    for (let i = 1; i <= x.length; i++)
      for (let j = 1; j <= y.length; j++) {
        const same = x[i - 1] === y[j - 1]
        d[i][j] = same ? d[i - 1][j - 1]! + 1 : Math.max(d[i - 1][j]!, d[i][j - 1]!)
        record(
          same ? 5 : 7,
          same ? '匹配末尾字符' : '舍弃一个末尾字符',
          same
            ? `两个末尾都是 【${x[i - 1]}】，取左上角的值加 1，得到 【${d[i][j]}】。`
            : `${x[i - 1]} 和 ${y[j - 1]} 不相同。取上方 ${d[i - 1][j]} 与左方 ${d[i][j - 1]} 的较大值 【${d[i][j]}】。`,
          [i, j],
          same
            ? [[i - 1, j - 1]]
            : [
                [i - 1, j],
                [i, j - 1],
              ],
        )
      }
    let i = x.length,
      j = y.length,
      seq = ''
    const path: Point[] = []
    while (i && j) {
      if (x[i - 1] === y[j - 1]) {
        seq = x[i - 1] + seq
        path.push([i, j])
        record(
          9,
          '回溯匹配位置',
          `向左上角回溯，已找到的公共子序列后缀为 【${seq}】。`,
          [i, j],
          [],
          path,
        )
        i--
        j--
      } else if (d[i - 1][j]! >= d[i][j - 1]!) i--
      else j--
    }
    const len = d[x.length][y.length]!
    record(
      10,
      '读取右下角',
      `最长公共子序列的长度为 【${len}】。${seq ? '其中一种答案是 【' + seq + '】。' : '两个串没有共同的字符。'}`,
      [x.length, y.length],
      [],
      path,
    )
    return { steps, answer: len }
  },
)

const items: InputSpec<{ capacity: number; items: number[][] }> = {
  label: '背包容量与物品',
  hint: '第一行写容量（1 至 12），随后每行一个物品，依次写重量和价值（1 至 99）。最多 7 件。',
  sample: '8\n2 3\n3 4\n4 5\n5 8',
  random: () => ['9', ...indices(5).map(() => randomInt(1, 6) + ' ' + randomInt(2, 15))].join('\n'),
  parse({ data }) {
    const [c, ...lines] = data.trim().split(/\r?\n/)
    if (lines.length < 1 || lines.length > 7) throw new Error('请在容量后填写 1 至 7 件物品。')
    return {
      capacity: integer(c.trim(), 1, 12, '背包容量'),
      items: lines.map((s) => numbers(s, 2, 2, 1, 99)),
    }
  },
}
const knapsack = defineAlgorithm(
  {
    id: 'knapsack',
    category: 'dp',
    title: '0/1 背包',
    english: '0/1 Knapsack',
    difficulty: '进阶',
    time: 'O(nW)',
    space: 'O(nW)',
    summary:
      '物品有重量和价值，每件只能选一次。在不超过容量的前提下，让总价值尽可能高。表格的行标签代表重量和价值，列标签代表容量。',
    insight:
      '每个最优方案只有两种可能。放弃本件，继承上一行同一列的值。或者装入它，从上一行扣除重量后的列中取值，再加上本件价值。两者都只看上一行，所以不会重复选择。',
    experiment: '将容量改成 5，只保留重量 2、价值 3 的一件物品。看看容量 4 和 5 的格子为什么仍然是 3。',
    quiz: {
      question: '把二维表压缩为一行时，应该按什么顺序遍历容量？',
      choices: ['由小到大', '任意顺序', '由大到小'],
      correct: 2,
      why: '倒序更新时，较小容量处保留的是上一行的值，避免同一件物品被反复使用。',
    },
    code: `dp = zeros(n+1, W+1)
for i in 1 ... n:
    w, v = items[i-1]
    for c in 1 ... W:
        dp[i][c] = dp[i-1][c]
        if w <= c:
            take = dp[i-1][c-w] + v
            dp[i][c] = max(dp[i][c], take)
chosen = backtrack(dp)
return dp[n][W], chosen`,
  },
  items,
  ({ capacity: W, items }) => {
    const {
      cells: d,
      record,
      steps,
    } = matrix(['∅', ...items.map(([w, v]) => w + '/' + v)], indices(W + 1).map(String))
    record(1, '初始化背包', '行标签为重量/价值，列为容量。没有物品或容量为 0 时，最优价值为 0。', [0, 0])
    items.forEach(([w, v], index) => {
      const i = index + 1
      for (let c = 1; c <= W; c++) {
        const skip = d[i - 1][c]!,
          take = w > c ? -Infinity : d[i - 1][c - w]! + v
        d[i][c] = Math.max(skip, take)
        record(
          w > c ? 5 : 8,
          w > c ? '剩余容量不足' : take > skip ? '装入更划算' : '沿用原方案',
          w > c
            ? `重量 ${w} 超过容量 ${c}，继承上一行的值 【${skip}】。`
            : `不装价值为 ${skip}，装入价值为 ${d[i - 1][c - w]} + ${v} = ${take}。取较大值 【${d[i][c]}】。`,
          [i, c],
          w > c
            ? [[i - 1, c]]
            : [
                [i - 1, c],
                [i - 1, c - w],
              ],
        )
      }
    })
    const selected: number[] = [],
      path: Point[] = []
    let c = W
    for (let i = items.length; i > 0; i--) {
      if (d[i][c] !== d[i - 1][c]) {
        selected.unshift(i)
        path.push([i, c])
        record(
          9,
          '回溯选择',
          `选中第 【${i}】 件物品。扣掉它的重量后，还要在上一行查找容量 ${c - items[i - 1][0]} 对应的方案。`,
          [i, c],
          [],
          path,
        )
        c -= items[i - 1][0]
      }
    }
    const answer = d[items.length][W]!
    record(
      10,
      '找到最优方案',
      `${selected.length ? '选择第 ' + selected.join('、') + ' 件物品' : '没有物品可装入'}，总价值为 【${answer}】。`,
      [items.length, W],
      [],
      path,
    )
    return { steps, answer }
  },
)

const lis = defineAlgorithm(
  {
    id: 'lis',
    category: 'dp',
    title: '最长递增子序列',
    english: 'Longest Increasing Subsequence · LIS',
    difficulty: '入门',
    time: 'O(n²)',
    space: 'O(n)',
    summary: '从序列中选出严格递增且保持原有先后次序的一组数，让元素个数尽可能多。选中的数可以不相邻。',
    insight:
      '固定最后一个元素，把问题变成寻找最好的前驱。只要前面的值更小，就能接在它对应的递增子序列后面。全局答案取所有结尾中的最大值。',
    experiment: '输入 2 2 2 2，再输入 2 3 2 3。严格递增这个条件对结果有什么影响？',
    quiz: {
      question: 'dp[i] 表示以第 i 个数结尾的最长长度，最终答案是什么？',
      choices: ['最后一格', '所有格子的最大值', '所有格子的总和'],
      correct: 1,
      why: '最优子序列可能在中途结束。例如 1 2 3 0 中，最后一个数无法接到前三个数之后。',
    },
    code: `dp = [1] * n
for i in 0 ... n-1:
    for j in 0 ... i-1:
        if a[j] < a[i]:
            dp[i] = max(dp[i], dp[j]+1)
return max(dp)`,
  },
  { ...arraySpec, sample: '3 1 5 2 6 4 9 7' },
  (a) => {
    const dp = a.map(() => 1),
      prev = a.map(() => -1),
      steps: Step[] = []
    const scale: [number, number] = [Math.min(0, ...a), Math.max(0, ...a)]
    function add(line: number, title: string, note: string, i = -1, j = -1, path: number[] = []) {
      steps.push({
        line,
        title,
        note,
        scene: {
          kind: 'bars',
          scale,
          values: a,
          auxiliary: dp.slice(),
          colors: indices(a.length).map((k) =>
            i === k ? 'hot' : j === k ? 'mark' : path.includes(k) ? 'done' : 'base',
          ),
        },
        table: [
          ['当前 i', '候选 j', '最长长度'],
          [i < 0 ? '–' : i, j < 0 ? '–' : j, Math.max(...dp)],
        ],
      })
    }
    add(1, '初始化长度', '每个数本身都是长度为 1 的子序列。柱子下方的方格记录以这个数结尾的最长长度。')
    for (let i = 1; i < a.length; i++)
      for (let j = 0; j < i; j++) {
        if (a[j] < a[i]) {
          if (dp[i] < dp[j] + 1) {
            dp[i] = dp[j] + 1
            prev[i] = j
          }
          add(
            5,
            '尝试接在前驱后',
            `${a[j]} < ${a[i]}，候选长度为 ${dp[j]} + 1。以 【${a[i]}】 结尾的当前最长长度为 ${dp[i]}。`,
            i,
            j,
          )
        } else
          add(4, '跳过不满足条件的前驱', `【${a[j]}】 不小于 【${a[i]}】，无法构成严格递增序列。`, i, j)
      }
    const answer = Math.max(...dp),
      path: number[] = []
    for (let i = dp.indexOf(answer); i >= 0; i = prev[i]) path.unshift(i)
    add(
      6,
      '找到最长长度',
      `一种最优子序列为 【${path.map((i) => a[i]).join(' → ')}】，长度为 ${answer}。`,
      -1,
      -1,
      path,
    )
    return { steps, answer }
  },
)
export default [lis, lcs, knapsack]
