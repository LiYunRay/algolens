import {
  defineAlgorithm,
  indices,
  integer,
  numbers,
  randomInt,
  type InputSpec,
  type Step,
} from '../../core/model'
import type { InversionScene, SelectionScene } from '../../core/order'

const parseArray = (s: string) => numbers(s, 1, 12, -99, 99)
const sampleArray = (length: number) =>
  indices(length)
    .map(() => randomInt(-5, 12))
    .join(' ')

const input: InputSpec<number[]> = {
  label: '原始序列',
  hint: '输入 1 至 12 个整数，用空格或逗号分隔。取值范围为 −99 至 99，相等的数不构成逆序。',
  sample: '5 2 6 4 1 3 2 7',
  presets: [
    { label: '五个数', data: '2 3 8 6 1' },
    { label: '完全倒序', data: '6 5 4 3 2 1' },
    { label: '相等与逆序', data: '2 2 1 1' },
    { label: '已升序', data: '-3 0 0 1 2 3' },
  ],
  random: () => sampleArray(8),
  parse: ({ data }) => parseArray(data),
}

const inversions = defineAlgorithm(
  {
    id: 'inversions',
    category: 'divide',
    title: '逆序对计数',
    english: 'Counting Inversions',
    difficulty: '进阶',
    keywords: ['算法导论', 'CLRS', '逆序数', '归并排序', '分治计数', '逆序对'],
    time: 'O(n log n)',
    space: 'O(n)',
    summary:
      '给一列数，统计有多少对位置满足前面的数严格大于后面的数。将序列从中间切开，先数左半段和右半段内部的逆序，再在归并时一起数出跨越中点的逆序。',
    insight:
      '归并时若右侧最小值比左侧最小值还小，它就比左侧剩余的每个数都小。一次比较便能把这些逆序全部计入。每一对逆序只在首次分隔它们的那次划分所对应的归并中计数。值相等时先取左边，避免误计。',
    experiment:
      '试试“相等与逆序”。先画出两个 2 和两个 1 排序前后的连线。每个 1 会跨过几个 2？若左右两头相等时先取右边并计数，会多算哪些对？',
    quiz: {
      question: '归并中，左侧还剩 [2, 4, 4]，右侧首项为 1。取出 1 时新增几对逆序？',
      choices: ['1 对', '2 对', '3 对'],
      correct: 2,
      why: '左侧三个数都原本在 1 之前，且都比 1 大。两个 4 各占一个位置，分别贡献一对。',
    },
    code: `count = 0
def visit(A):
    global count
    if size(A) ≤ 1: return A
    L, R = split(A)
    L, R = visit(L), visit(R)
    out = []
    while L and R:
        if L.front ≤ R.front:
            out.push(L.pop_front())
        else:
            count += size(L)
            out.push(R.pop_front())
    return out + L + R
visit(A)
return count`,
  },
  input,
  (values) => {
    const steps: Step[] = []
    const n = values.length,
      original = indices(n),
      order = [...original]
    let count = 0
    // Positions in order refer to the immutable input. [lo, hi) is half-open.
    function record(
      line: number,
      title: string,
      note: string,
      frame: Omit<InversionScene, 'kind' | 'values' | 'count'>,
    ) {
      const { lo, hi, written, crossed } = frame
      const scene: InversionScene = { kind: 'inversions', values, count, ...frame }
      steps.push({
        line,
        title,
        note,
        scene,
        table: [
          ['区间', '已归并', '本次新增', '累计逆序对'],
          [lo === hi - 1 ? lo + 1 : `${lo + 1}–${hi}`, written, crossed.length, count],
        ],
      })
    }
    function visit(lo: number, hi: number) {
      const mid = Math.floor((lo + hi) / 2)
      const frame = { lo, mid, hi, written: 0, crossed: [] }
      if (hi - lo === 1) {
        if (n === 1)
          record(4, '单个数自成一段', '至少需要两个位置才能构成逆序。这个序列本身已经有序。', {
            ...frame,
            phase: 'single',
            source: original,
            target: original,
          })
        return
      }
      const before = [...order]
      record(
        5,
        hi - lo === n ? '把逆序分成三类' : '继续划分区间',
        hi - lo === n
          ? '前面的数严格大于后面的数，才算一对逆序。先递归处理左右两半，再数横跨中点的逆序。'
          : `第 ${lo + 1} 至 ${hi} 项从第 【${mid}】 项之后分开。单个数本身有序，区间外的数字保持不动。`,
        { ...frame, phase: 'split', source: before, target: before },
      )
      visit(lo, mid)
      visit(mid, hi)
      const source = [...order]
      const L = source.slice(lo, mid),
        R = source.slice(mid, hi),
        out: number[] = []
      let i = 0,
        j = 0
      function mergeStep(
        line: number,
        title: string,
        note: string,
        picked?: number,
        crossed: number[] = [],
      ) {
        // Display unconsumed items after the output prefix in their old order.
        const target = [
          ...source.slice(0, lo),
          ...out,
          ...L.slice(i),
          ...R.slice(j),
          ...source.slice(hi),
        ]
        record(line, title, note, {
          lo,
          mid,
          hi,
          phase: 'merge',
          source,
          target,
          written: out.length,
          picked,
          crossed,
        })
      }
      mergeStep(
        7,
        '归并两个有序段',
        '上排是两个各自有序的半段。下排从左往右写入结果，虚线连接待取的数。',
      )
      while (i < L.length && j < R.length) {
        const a = values[L[i]],
          b = values[R[j]]
        if (a <= b) {
          const picked = L[i++]
          out.push(picked)
          mergeStep(
            10,
            a === b ? '相等时先取左边' : '取出左侧首项',
            a === b
              ? `两边都是 【${a}】。保持原来的先后次序，相等不产生逆序。`
              : `${a} < ${b}。右侧剩余的数都大于 【${a}】，这一步没有新的逆序。`,
            picked,
          )
        } else {
          count += L.length - i
          // Only the visual trace needs the individual identities.
          const crossed = L.slice(i)
          mergeStep(
            12,
            `一次数出 ${crossed.length} 对逆序`,
            `右侧的 【${b}】 小于左侧首项 ${a}，也小于左侧其余待取的数。一次增加 【${crossed.length}】 对。`,
            R[j],
            crossed,
          )
          const picked = R[j++]
          out.push(picked)
          mergeStep(
            13,
            '把右侧首项写入结果',
            `【${b}】 移到这些数之前，连线发生交叉。刚才已计数，本步只写入。`,
            picked,
          )
        }
      }
      const rest = i < L.length ? L.slice(i) : R.slice(j)
      out.push(...rest)
      i = L.length
      j = R.length
      order.splice(lo, hi - lo, ...out)
      mergeStep(
        14,
        '接上剩余部分',
        `一侧已经取完，按原有顺序接上另一侧的 ${rest.length} 项。区间内的逆序都已计入。`,
      )
    }
    visit(0, n)
    record(
      16,
      `共有 ${count} 对逆序`,
      n === 1
        ? '只有一个元素，逆序对数为 【0】。'
        : `从原序列连到有序序列，先后顺序互换的两条线会交叉。这样的线对共有 【${count}】 对，相等元素仍保持原来的次序。`,
      {
        lo: 0,
        hi: n,
        mid: Math.floor(n / 2),
        phase: 'result',
        source: original,
        target: [...order],
        written: n,
        crossed: [],
      },
    )
    return { steps, answer: count }
  },
)

const selectionSpec: InputSpec<{ values: number[]; k: number }> = {
  label: '目标排名和待选序列',
  hint: '第一行输入 k，从 1 开始，不能超过序列长度。第二行输入 1 至 12 个整数，用空格或逗号分隔，范围 −99 至 99。重复值分别占用排名。',
  sample: '6\n9 2 7 3 3 8 5 5 1',
  presets: [
    { label: '找最小值', data: '1\n5 4 7 3 -6 2' },
    { label: '找最大值', data: '6\n-1 0 8 3 2 6' },
    { label: '全部相等', data: '3\n4 4 4 4 4' },
    { label: '奇数项中位数', data: '4\n8 3 2 9 5 7 1' },
  ],
  random: () => randomInt(1, 9) + '\n' + sampleArray(9),
  parse({ data }) {
    const lines = data.trim().split(/\r?\n/)
    if (lines.length !== 2) throw new Error('请用两行输入，第一行写 k，第二行写序列。')
    const values = parseArray(lines[1])
    return { values, k: integer(lines[0].trim(), 1, values.length, '排名 k') }
  },
}

const quickselect = defineAlgorithm(
  {
    id: 'quickselect',
    category: 'divide',
    title: '第 k 小元素',
    english: 'Quickselect',
    difficulty: '进阶',
    keywords: ['算法导论', 'CLRS', '快速选择', '顺序统计量', '第k小', '中位数', '三向划分', '分治'],
    time: '最坏 O(n²)',
    space: 'O(n)',
    summary:
      '寻找从小到大排在第 k 位的数，每个重复值都单独占一个位置。选当前序列的中间项作枢轴，偶数项时取中间偏右的一项。按照小于、等于、大于枢轴分组，只继续处理目标所在的一组。',
    insight:
      '若小于枢轴的有 a 项，等于枢轴的有 b 项，第 a+1 至第 a+b 小的值就是枢轴。去右组时要从排名减去 a+b。每轮按原序分组，使用线性额外空间。划分均衡时总工作量为线性，若每次只排除一项，最坏为平方级。',
    experiment:
      '用默认示例找到第 6 小，再把第一行改为 4。比较两次搜索的轮数。试试“全部相等”，想想为何不管目标排名是多少，一轮就能结束。',
    quiz: {
      question: '要找第 7 小。小于枢轴的有 3 项，等于它的有 2 项。下一步应该找什么？',
      choices: ['右组第 2 小', '右组第 4 小', '左组第 2 小'],
      correct: 0,
      why: '前 5 个排名已被小于组和等于组占用。目标在右组的新排名是 7 − 3 − 2 = 2。',
    },
    code: `A, r = input, k
while true:
    p = A[floor(size(A) / 2)]
    L, E, G = [], [], []
    for x in A:
        if x < p: L.push(x)
        elif x == p: E.push(x)
        else: G.push(x)
    a, b = size(L), size(E)
    if r ≤ a: A = L
    elif r ≤ a + b: return p
    else: A, r = G, r - a - b`,
  },
  selectionSpec,
  ({ values, k }) => {
    const steps: Step[] = []
    let active = indices(values.length),
      rank = k,
      round = 0
    for (;;) {
      round++
      const pivot = active[Math.floor(active.length / 2)],
        p = values[pivot]
      const groups: SelectionScene['groups'] = [[], [], []]
      function record(line: number, title: string, note: string, examining?: number, keep?: number) {
        const [L, E, G] = groups
        const scene: SelectionScene = {
          kind: 'selection',
          values,
          k,
          rank,
          round,
          active,
          pivot,
          groups: [[...L], [...E], [...G]],
          examining,
          keep,
        }
        steps.push({
          line,
          title,
          note,
          scene,
          table: [
            ['当前排名', '枢轴', '小于', '等于', '大于'],
            [rank, p, L.length, E.length, G.length],
          ],
        })
      }
      record(
        3,
        `第 ${round} 轮选择枢轴`,
        `在 ${active.length} 项中找第 【${rank}】 小。取第 ${Math.floor(active.length / 2) + 1} 项 【${p}】 作枢轴，再把每个数放进对应组。`,
      )
      for (const id of active) {
        const value = values[id]
        const group = value < p ? 0 : value === p ? 1 : 2
        groups[group].push(id)
        record(
          6 + group,
          `放入${['小于', '等于', '大于'][group]}组`,
          `${value} ${['<', '=', '>'][group]} ${p}。这一组已有 【${groups[group].length}】 项。${group === 1 ? '每个相等的数都要占一个排名。' : ''}`,
          id,
        )
      }
      const a = groups[0].length,
        b = groups[1].length
      const interval = b === 1 ? `第 ${a + 1} 位` : `第 ${a + 1} 至 ${a + b} 位`
      if (rank <= a) {
        record(
          10,
          '保留小于组',
          `小于组占据前 ${a} 位。目标第 【${rank}】 小落在其中，下一轮排名保持不变。`,
          undefined,
          0,
        )
        active = groups[0]
      } else if (rank <= a + b) {
        record(
          11,
          `第 ${k} 小的数是 ${p}`,
          `等于组占据当前的 ${interval}，包含第 ${rank} 位。原序列第 ${k} 小的数就是 【${p}】。`,
          undefined,
          1,
        )
        return { steps, answer: p }
      } else {
        record(
          12,
          '保留大于组并换算排名',
          `跳过小于组和等于组。下一轮找第 【${rank} − ${a} − ${b} = ${rank - a - b}】 小。`,
          undefined,
          2,
        )
        active = groups[2]
        rank -= a + b
      }
    }
  },
)

export default [inversions, quickselect]
