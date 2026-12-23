import {
  defineAlgorithm,
  indices,
  randomInt,
  type InputSpec,
  type Point,
  type Step,
} from '../../core/model'
import type { Change, Option, Operation } from '../../core/edits'

const words: InputSpec<[string[], string[]]> = {
  label: '原串和目标串',
  hint: '每行一个字符串，第一行是原串，第二行是目标串。每行最多 8 个字符，区分大小写，不含空格。用 ∅ 表示空串。',
  sample: 'kitten\nsitting',
  presets: [
    { label: '拼写修改', data: 'kitten\nsitting' },
    { label: '中文短句', data: '我学算术\n我爱学算法' },
    { label: '相邻交换', data: 'ab\nba' },
    { label: '重复字符', data: 'banana\nana' },
    { label: '从空串开始', data: '∅\nABC' },
    { label: '完全相同', data: '算法\n算法' },
  ],
  random() {
    const make = () =>
      indices(randomInt(3, 6))
        .map(() => 'ACGT'[randomInt(0, 3)])
        .join('')
    return [make(), make()].join('\n')
  },
  parse({ data }) {
    const lines = data
      .trim()
      .split(/\r?\n/)
      .map((line) => line.trim())
    if (
      lines.length !== 2 ||
      lines.some((x) => !x || Array.from(x).length > 8 || /\s/.test(x) || (x !== '∅' && x.includes('∅')))
    )
      throw Error('请写两行，每行 1 至 8 个字符，不含空格。空串单独写 ∅。')
    const asChars = (x: string) => Array.from(x === '∅' ? '' : x)
    return [asChars(lines[0]), asChars(lines[1])]
  },
}

export default defineAlgorithm(
  {
    id: 'edit-distance',
    category: 'dp',
    title: '编辑距离',
    english: 'Levenshtein Distance',
    keywords: ['字符串', '修改', '最短编辑距离', '算法导论', 'CLRS', 'Levenshtein'],
    difficulty: '进阶',
    time: 'O(mn + m + n)',
    space: 'O((m+1)(n+1))',
    summary:
      '把一个词变成另一个词。每次可以插入、删除或替换一个字符，每种操作代价均为 1，相同字符直接保留。用表格找出最少修改次数，再还原一种具体改法。',
    insight:
      '第 i 行第 j 列表示把原串前 i 个字符变成目标串前 j 个字符需要的最少修改。上方对应删除，左方对应插入，左上方对应保留或替换。选取代价最小的来源，沿来源逆向回溯就得到一个最优对齐。相等时优先左上、上、左。',
    experiment:
      '切换到“相邻交换”。ab 改成 ba 能否一步完成？再试试“从空串开始”，观察第一行为什么依次递增。',
    quiz: {
      question: '从 a 变为 ab，在前缀表中最后一步应从哪里来？',
      choices: ['上方，删除 a', '左方，插入 b', '左上方，把 a 替换成 b'],
      correct: 1,
      why: '从 a 到 a 已经匹配，无需代价。插入 b 只消耗目标串的一个字符，因此从同一行左侧的格子转移。',
    },
    code: `D[i,0] = i, D[0,j] = j
for i, j in prefix_pairs(x, y):
    drop = D[i-1,j] + 1
    add  = D[i,j-1] + 1
    diag = D[i-1,j-1] + (x[i] != y[j])
    D[i,j] = min(diag, drop, add)
i, j = m, n
while i > 0 or j > 0:
    i, j = trace_one_step(i, j)
return D[m,n], reverse(steps)`,
  },
  words,
  ([source, target]) => {
    const m = source.length,
      n = target.length,
      steps: Step[] = []
    const cells: (number | null)[][] = indices(m + 1).map((i) =>
      indices(n + 1).map((j) => (i === 0 || j === 0 ? i + j : null)),
    )
    const pred = indices(m + 1).map(() => Array<Option | undefined>(n + 1))
    const path: Point[] = [],
      script: Change[] = []
    function record(line: number, title: string, note: string, focus: Point, options: Option[] = []) {
      const [i, j] = focus
      steps.push({
        line,
        title,
        note,
        scene: {
          kind: 'edits',
          source,
          target,
          focus,
          options,
          cells: cells.map((r) => r.slice()),
          path: path.slice(),
          script: script.slice(),
          tracing: path.length > 0,
        },
        table: [
          ['前缀长度 i', '前缀长度 j', '最少编辑次数'],
          [i, j, cells[i][j] ?? '–'],
        ],
      })
    }
    record(
      1,
      '先处理空串',
      '行对应原串，列对应目标串。第一列只能逐个删除，第一行只能逐个插入。∅ 表示空串，字符位置从 1 开始。',
      [0, 0],
    )
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++) {
        const same = source[i - 1] === target[j - 1]
        const options: Option[] = [
          {
            op: same ? '保留' : '替换',
            source: [i - 1, j - 1],
            cost: cells[i - 1][j - 1]! + Number(!same),
          },
          { op: '删除', source: [i - 1, j], cost: cells[i - 1][j]! + 1 },
          { op: '插入', source: [i, j - 1], cost: cells[i][j - 1]! + 1 },
        ]
        const selected = options.reduce((a, b) => (a.cost <= b.cost ? a : b))
        pred[i][j] = selected
        cells[i][j] = selected.cost
        record(
          6,
          `比较第 ${i} 行、第 ${j} 列`,
          `末尾是 ${source[i - 1]} 和 ${target[j - 1]}。${options.map((o) => o.op + '得 ' + o.cost).join('，')}。${options.filter((o) => o.cost === selected.cost).length > 1 ? '有并列，' : ''}选择【${selected.op}】，前缀距离为 ${selected.cost}。`,
          [i, j],
          options,
        )
      }
    let i = m,
      j = n
    const distance = cells[m][n]!
    path.push([i, j])
    record(
      7,
      '从右下角回溯',
      `最少需要 【${distance}】 次修改。沿最优来源退回左上角，还原从原串到目标串的一种改法。`,
      [i, j],
    )
    while (i || j) {
      const selected = pred[i][j]
      const op: Operation = selected?.op ?? (i ? '删除' : '插入')
      const from = op === '插入' ? '' : source[i - 1],
        to = op === '删除' ? '' : target[j - 1]
      const [u, v] = selected?.source ?? (i ? [i - 1, 0] : [0, j - 1])
      script.unshift({ op, from, to })
      const detail = op === '替换' ? `把 ${from} 替换为 ${to}` : op + (from || to)
      path.push([u, v])
      record(
        9,
        `回溯 · ${op}`,
        `从 (${i}, ${j}) 回到 (${u}, ${v})。正向操作为【${detail}】，代价为 ${op === '保留' ? 0 : 1}。`,
        [u, v],
      )
      i = u
      j = v
    }
    record(
      10,
      '得到最少修改次数',
      `把 【${source.join('') || '∅'}】 变成 【${target.join('') || '∅'}】 最少需要 【${distance}】 次修改。对齐中的空位对应插入或删除。`,
      [m, n],
    )
    return { steps, answer: { distance, script } }
  },
)
