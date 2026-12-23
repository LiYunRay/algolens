import { defineAlgorithm, type Step } from '../../core/model'
import { sequence, interval, better, type Branch, type Result } from '../../core/subarray'

export default defineAlgorithm(
  {
    id: 'max-subarray',
    category: 'divide',
    title: '最大子数组 · 分治',
    english: 'Maximum Subarray · Divide and Conquer',
    alternative: { id: 'kadane', label: '切到动态规划' },
    keywords: ['最大连续子段和', '连续子数组最大和', '最大子数组和', '算法导论', 'CLRS'],
    difficulty: '进阶',
    time: 'O(n log n)',
    space: 'O(log n)',
    summary:
      '在一串盈亏中选择连续非空区间，使总和最大。把数组分成两半，两边各自的最优解之外，还要考虑跨过中点的区间。下标从 0 开始，总和并列先取起点早、再取终点早的区间。',
    insight:
      '跨界区间一定由左半段的一个后缀和右半段的一个前缀组成，两边都要非空。分别从中间向外扫描即可找到最大组合。每层合并总共扫描 n 项，递归深度为对数级。',
    experiment:
      '选择“跨过中点”。先只比较根节点的两个子问题，再看跨界区间。点击已经返回的节点可回看该子问题，用相同数据切换到动态规划还能省掉哪部分工作？',
    quiz: {
      question: '求跨越分界线的最优解时，应该把哪两段相加？',
      choices: ['左边最大前缀和右边最大后缀', '左右两边任意最优区间', '左边最大后缀和右边最大前缀'],
      correct: 2,
      why: '两段都要紧贴分界线。这样合起来才保证连续，并且确实从左半段跨到了右半段。',
    },
    code: `solve(lo, hi):
    if lo == hi: return single(lo)
    m = floor((lo + hi) / 2)
    L = solve(lo, m)
    R = solve(m + 1, hi)
    S = max_suffix(lo, m)
    P = max_prefix(m + 1, hi)
    C = join(S, P)
    return best_of(L, R, C)`,
  },
  sequence,
  (values) => {
    const tree: Branch[] = [],
      steps: Step[] = []
    // Reserve the whole recursion tree once so nodes never move when scrubbing.
    function build(lo: number, hi: number, depth: number, parent?: number): number {
      const id = tree.length
      tree.push({ lo, hi, depth, parent })
      if (lo === hi) return id
      const mid = (lo + hi) >> 1
      const left = build(lo, mid, depth + 1, id),
        right = build(mid + 1, hi, depth + 1, id)
      children.set(id, [left, right])
      return id
    }
    const children = new Map<number, [number, number]>()
    function solve(active: number): Result {
      const node = tree[active],
        { lo, hi } = node,
        mid = (lo + hi) >> 1
      let left: Result | undefined, right: Result | undefined, cross: Result | undefined
      node.openedAt = steps.length
      function record(line: number, title: string, note: string, current?: Result, cursor?: number) {
        const best = node.answer
        steps.push({
          line,
          title,
          note,
          scene: {
            kind: 'subarray',
            method: 'divide',
            values,
            tree: tree.map((b) => ({ ...b })),
            active,
            mid: hi > lo ? mid : undefined,
            current,
            cursor,
            best,
            complete: active === 0 && !!best,
          },
          table: [
            ['子问题', '左侧', '右侧', '跨界'],
            [interval(node), left?.sum ?? '–', right?.sum ?? '–', cross?.sum ?? '–'],
          ],
        })
      }
      if (lo === hi) {
        const result = { lo, hi, sum: values[lo] }
        if (!active) record(1, '只有一个元素', '非空区间中只有这一项可以选。')
        node.answer = result
        node.returnedAt = steps.length
        record(
          2,
          active ? '单个元素直接返回' : '找到最大子数组',
          `位置 ${lo} 的值为 【${values[lo]}】。区间不能为空，即使是负数也要保留。`,
          result,
          lo,
        )
        return result
      }
      record(
        3,
        `拆分 ${interval(node)}`,
        `以 ${mid} 为左侧末尾。先求 [${lo}, ${mid}]，再求 [${mid + 1}, ${hi}]，最后比较跨界答案。节点先显示区间，求解后显示最大和。`,
      )
      const [l, r] = children.get(active)!
      left = solve(l)
      record(
        4,
        '左侧已返回',
        `左侧的最优区间 【${interval(left)}】 的和为 ${left.sum}。继续求解右半段。`,
        left,
      )
      right = solve(r)
      record(
        5,
        '右侧已返回',
        `右侧最优区间 【${interval(right)}】 的和为 ${right.sum}。还有可能跨过分界线。`,
        right,
      )
      function scan(from: number, to: number, step: 1 | -1) {
        let winner: Result | undefined,
          sum = 0
        for (let i = from; step > 0 ? i <= to : i >= to; i += step) {
          sum += values[i]
          const test = { lo: Math.min(i, from), hi: Math.max(i, from), sum }
          winner = winner ? better(winner, test) : test
          record(
            step < 0 ? 6 : 7,
            step < 0 ? '向左找最大后缀' : '向右找最大前缀',
            `扫描到 ${i}，紧贴分界线的区间 ${interval(test)} 和为 ${sum}。这一侧目前最好的是 【${interval(winner)}】，和为 ${winner.sum}。`,
            winner,
            i,
          )
        }
        return winner!
      }
      const suffix = scan(mid, lo, -1),
        prefix = scan(mid + 1, hi, 1)
      cross = { lo: suffix.lo, hi: prefix.hi, sum: suffix.sum + prefix.sum }
      record(
        8,
        '拼接跨界区间',
        `左后缀与右前缀紧挨着，${suffix.sum} + (${prefix.sum}) = 【${cross.sum}】。比较三个候选，哪一个最大？`,
        cross,
      )
      const chosen = better(better(left, right), cross)
      node.answer = chosen
      node.returnedAt = steps.length
      const label = chosen === left ? '左侧' : chosen === right ? '右侧' : '跨界'
      record(
        9,
        active ? '合并并返回' : '找到最大子数组',
        `三者中选${label}区间 【${interval(chosen)}】，最大和为 【${chosen.sum}】。${active ? '把结果传给上一层。' : '点击树中的节点可以回看该子问题。'}`,
        chosen,
      )
      return chosen
    }
    const answer = solve(build(0, values.length - 1, 0))
    return { steps, answer }
  },
)
