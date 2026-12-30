import { arraySpec, defineAlgorithm, indices, type Lesson, type Step, type Tone } from '../../core/model'

type SortContext = {
  a: number[]
  done: Set<number>
  step: (
    line: number,
    title: string,
    note: string,
    hot?: number[],
    mark?: number[],
    aux?: (number | null)[],
  ) => void
  compare: (i: number, j: number) => number
  swap: (i: number, j: number) => void
  write: (i: number, v: number) => void
}

function sort(lesson: Omit<Lesson, 'category'>, algorithm: (ctx: SortContext) => void) {
  // Batch experiments execute the same algorithm and counters without storing animation frames.
  function execute(a: number[], record: boolean) {
    const steps: Step[] = [],
      done = new Set<number>()
    let comparisons = 0,
      writes = 0
    const scale: [number, number] = [Math.min(...a, 0), Math.max(...a, 0)]
    function step(
      line: number,
      title: string,
      note: string,
      hot: number[] = [],
      mark: number[] = [],
      aux?: (number | null)[],
    ) {
      if (!record) return
      const colors: Tone[] = indices(a.length).map((i) =>
        hot.includes(i) ? 'hot' : mark.includes(i) ? 'mark' : done.has(i) ? 'done' : 'base',
      )
      steps.push({
        line,
        title,
        note,
        scene: { kind: 'bars', values: [...a], colors, scale, auxiliary: aux?.slice() },
        table: [
          ['数组长度', '比较次数', '写入原数组'],
          [a.length, comparisons, writes],
        ],
      })
    }
    step(1, '观察初始序列', lesson.summary)
    algorithm({
      a,
      step,
      done,
      compare(i, j) {
        comparisons++
        return a[i] - a[j]
      },
      swap(i, j) {
        if (i !== j) {
          ;[a[i], a[j]] = [a[j], a[i]]
          writes += 2
        }
      },
      write(i, v) {
        a[i] = v
        writes++
      },
    })
    indices(a.length).forEach((i) => done.add(i))
    step(
      lesson.code.split('\n').length,
      '排序完成',
      `数组已经按升序排列。共比较了 【${comparisons}】 次，写入原数组 【${writes}】 次。`,
    )
    return { steps, answer: a, comparisons, writes }
  }
  return {
    ...defineAlgorithm({ ...lesson, category: 'sort' }, arraySpec, (a) => {
      const { steps, answer } = execute(a, true)
      return { steps, answer }
    }),
    measure: (data: string) => execute(arraySpec.parse({ data }), false),
  }
}
const bubble = sort(
  {
    id: 'bubble-sort',
    title: '冒泡排序',
    english: 'Bubble Sort',
    difficulty: '入门',
    time: 'O(n²)',
    space: 'O(1)',
    summary: '从左到右比较相邻元素，逆序就交换。一轮结束后，本轮最大的元素到达右端。',
    insight:
      '每做完一次相邻比较，靠右的元素就是刚刚扫描过的前缀中的最大值。下一轮可以少看一个位置。如果一轮里从未交换，整个数组已经有序。',
    experiment: '试着输入 1 2 3 4 5 和 5 4 3 2 1，对比两组数据分别需要几次交换。',
    quiz: {
      question: '从左向右完成第一轮冒泡后，能确定什么？',
      choices: ['最小值在最左端', '所有元素都已归位', '最大值在最右端'],
      correct: 2,
      why: '每次比较都把较大值留在右边。全局最大值碰到的所有右邻居都不大于它。',
    },
    code: `for end in n-1 ... 1:
    changed = false
    for j in 0 ... end-1:
        if a[j] > a[j+1]:
            swap(j, j+1)
            changed = true
    if not changed: break
return a`,
  },
  ({ a, step, done, compare, swap }) => {
    for (let end = a.length - 1; end > 0; end--) {
      let changed = false
      for (let j = 0; j < end; j++) {
        const rev = compare(j, j + 1) > 0
        step(
          4,
          '比较相邻元素',
          `【${a[j]}】 ${rev ? '大于' : '不大于'} 【${a[j + 1]}】，${rev ? '需要交换它们。' : '保持当前顺序。'}`,
          [j, j + 1],
        )
        if (rev) {
          swap(j, j + 1)
          changed = true
          step(5, '交换相邻元素', `较大的值 【${a[j + 1]}】 向右移动了一格。`, [], [j, j + 1])
        }
      }
      done.add(end)
      step(
        7,
        changed ? '本轮最大值归位' : '提前结束',
        changed
          ? `【${a[end]}】 已到达最终位置，下一轮不再检查它。`
          : '本轮没有交换，剩余序列也已经有序。',
      )
      if (!changed) break
    }
  },
)

const selection = sort(
  {
    id: 'selection-sort',
    title: '选择排序',
    english: 'Selection Sort',
    difficulty: '入门',
    time: 'O(n²)',
    space: 'O(1)',
    summary: '在未排序部分寻找最小值，和该部分的第一个元素交换。每轮固定一个位置。',
    insight:
      '扫描时只保存目前最小值的位置。即使数据已经有序，仍需要检查余下每个元素，但每轮至多交换一次。',
    experiment: '把数组改为已经排好序的序列，再换成倒序。观察比较次数和写入次数的变化。',
    quiz: {
      question: '标准选择排序最多交换多少次？',
      choices: ['n − 1 次', 'n² 次', '1 次'],
      correct: 0,
      why: '每轮至多交换一次，前 n − 1 个位置确定后，最后一个元素自然归位。',
    },
    code: `for i in 0 ... n-2:
    m = i
    for j in i+1 ... n-1:
        if a[j] < a[m]:
            m = j
    swap(i, m)
return a`,
  },
  ({ a, step, done, compare, swap }) => {
    for (let i = 0; i < a.length - 1; i++) {
      let m = i
      step(2, '设置最小值候选', `从下标 ${i} 开始，暂时选中 【${a[m]}】。`, [], [m])
      for (let j = i + 1; j < a.length; j++) {
        const old = m
        if (compare(j, m) < 0) m = j
        step(
          m === j ? 5 : 4,
          m === j ? '发现更小的值' : '保持原候选',
          `比较 ${a[old]} 和 ${a[j]}。当前最小值为 【${a[m]}】。`,
          [m === j ? old : j],
          [m],
        )
      }
      swap(i, m)
      done.add(i)
      step(6, '最小值归位', `本轮的最小值 【${a[i]}】 已放到下标 ${i}。`)
    }
  },
)

const insertion = sort(
  {
    id: 'insertion-sort',
    title: '插入排序',
    english: 'Insertion Sort',
    difficulty: '入门',
    time: 'O(n²)',
    space: 'O(1)',
    summary: '像整理手牌一样，把新元素逐个插入左侧已有序的部分。这里用相邻交换实现插入。',
    insight:
      '左侧有序区内，比新元素大的值都集中在右端。第一次遇到小于或等于新元素的值就能停下，所以接近有序的输入特别适合插入排序。',
    experiment: '把一个很小的数放在有序数组的最后，观察最后一次插入需要移动多少格。',
    quiz: {
      question: '遇到相等的两个元素时不交换，会保留什么性质？',
      choices: ['常数时间', '稳定性', '自动去重'],
      correct: 1,
      why: '新元素不会越过与它相等的旧元素，原来相等元素的相对顺序得以保留。',
    },
    code: `for i in 1 ... n-1:
    j = i
    while j > 0:
        if a[j-1] <= a[j]: break
        swap(j-1, j)
        j -= 1
return a`,
  },
  ({ a, step, compare, swap }) => {
    for (let i = 1; i < a.length; i++) {
      let j = i
      step(2, '取出下一个元素', `准备把 【${a[j]}】 插入左侧已有序的 ${i} 个元素中。`, [j], indices(i))
      while (j > 0) {
        const stop = compare(j - 1, j) <= 0
        step(
          4,
          '检查左邻居',
          `${a[j - 1]} ${stop ? '≤' : '>'} ${a[j]}，${stop ? '找到插入位置。' : '继续向左移动。'}`,
          [j],
          [j - 1],
        )
        if (stop) break
        swap(j - 1, j)
        j--
        step(5, '向左插入', `【${a[j]}】 向左移动一格，当前下标为 ${j}。`, [j])
      }
      step(
        1,
        '扩展有序区间',
        `前 ${i + 1} 个元素已有序，后续插入仍可能改变它们的位置。`,
        [],
        indices(i + 1),
      )
    }
  },
)

const quick = sort(
  {
    id: 'quick-sort',
    title: '快速排序',
    english: 'Quick Sort',
    difficulty: '进阶',
    time: 'O(n log n) 平均',
    space: 'O(log n) 平均',
    summary: '选最右侧元素为基准，把不大于它的值移到左边，再对两侧分别排序。',
    insight:
      '扫描时用一个边界分开已知的小元素和大元素。一次划分就能确定基准的最终位置。若每次选到极值，递归深度可达 n，时间会退化到 O(n²)。',
    experiment: '输入一个递增序列。每次划分后左右区间各有多长？再把末尾的值改为中位数试试。',
    quiz: {
      question: '总用最后一个元素作基准，哪种输入会使划分严重失衡？',
      choices: ['严格递增的数组', '末尾是中位数的数组', '长度为偶数的数组'],
      correct: 0,
      why: '递增数组的末尾总是最大值。每次只缩短一个位置，处理规模依次为 n、n−1、n−2……',
    },
    code: `def quick(l, r):
    if l >= r: return
    pivot, i = a[r], l
    for j in l ... r-1:
        if a[j] <= pivot:
            swap(i, j)
            i += 1
    swap(i, r)
    quick(l, i-1)
    quick(i+1, r)
quick(0, n-1)
return a`,
  },
  ({ a, step, done, compare, swap }) => {
    function rec(l: number, r: number) {
      if (l >= r) {
        if (l === r) done.add(l)
        return
      }
      let i = l
      step(3, '选择基准', `处理区间 [${l}, ${r}]，选取最右侧的 【${a[r]}】 为基准。`, [], [r])
      for (let j = l; j < r; j++) {
        const small = compare(j, r) <= 0
        step(
          5,
          '与基准比较',
          `【${a[j]}】 ${small ? '不大于' : '大于'}基准 【${a[r]}】，${small ? '将它归入左侧。' : '留在右侧。'}`,
          [j],
          [r],
        )
        if (small) {
          swap(i, j)
          step(6, '移动分界线', `下标 ${l} 到 ${i} 的值都不大于基准。`, [i], [r])
          i++
        }
      }
      swap(i, r)
      done.add(i)
      step(8, '基准归位', `【${a[i]}】 已经位于最终下标 ${i}。接下来分别处理左右两侧。`)
      rec(l, i - 1)
      rec(i + 1, r)
    }
    rec(0, a.length - 1)
  },
)

const merge = sort(
  {
    id: 'merge-sort',
    title: '归并排序',
    english: 'Merge Sort',
    difficulty: '进阶',
    time: 'O(n log n)',
    space: 'O(n)',
    summary: '先把每个元素视为一个有序段，再将相邻段两两合并。每经过一轮，有序段的长度翻倍。',
    insight:
      '两个有序段的最小值必然来自两个段首。每次取走一个段首，剩余两段仍然有序。相等时先取左边，就能保留相等元素的原始顺序。',
    experiment: '输入 7 个元素。最后一个元素在第一轮没有配对，它会在哪一轮参与合并？',
    quiz: {
      question: '合并长度分别为 p、q 的两个非空有序段，最多比较几次？',
      choices: ['p × q 次', 'p + q − 1 次', '1 次'],
      correct: 1,
      why: '每比较一次就能取走一个元素。只剩最后一个元素时一定有一段为空，无需再比较。',
    },
    code: `width = 1
while width < n:
    for l in range(0, n, 2*width):
        m, r = bounds(l, width, n)
        i, j = l, m
        while i < m or j < r:
            take_smaller(i, j, buffer)
        a[l:r] = buffer
    width *= 2
return a`,
  },
  ({ a, step, compare, write }) => {
    for (let w = 1; w < a.length; w *= 2) {
      for (let l = 0; l < a.length; l += 2 * w) {
        const m = Math.min(l + w, a.length),
          r = Math.min(l + 2 * w, a.length)
        if (m === r) continue
        let i = l,
          j = m,
          k = l
        const aux: (number | null)[] = a.map(() => null)
        step(
          5,
          '选定两个有序段',
          `准备合并下标 ${l}–${m - 1} 和 ${m}–${r - 1} 的元素。`,
          indices(m - l).map((x) => x + l),
          indices(r - m).map((x) => x + m),
          aux,
        )
        while (i < m || j < r) {
          const left = j === r || (i < m && compare(i, j) <= 0)
          const pick = left ? i++ : j++
          aux[k++] = a[pick]
          step(
            7,
            '写入辅助数组',
            `从${left ? '左' : '右'}段取出 【${a[pick]}】，放入辅助数组的下一个空位。`,
            [pick],
            [],
            aux,
          )
        }
        for (let z = l; z < r; z++) write(z, aux[z]!)
        step(
          8,
          '复制回原数组',
          `下标 ${l} 到 ${r - 1} 已经有序，新段长度为 ${r - l}。`,
          [],
          indices(r - l).map((x) => x + l),
        )
      }
    }
  },
)
export default [bubble, selection, insertion, quick, merge]
