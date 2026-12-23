import { defineAlgorithm, type Step } from '../../core/model'
import { better, interval, sequence, type Result } from '../../core/subarray'

export default defineAlgorithm(
  {
    id: 'kadane',
    category: 'dp',
    title: '最大子数组 · 动态规划',
    english: 'Maximum Subarray · Kadane',
    alternative: { id: 'max-subarray', label: '切到分治' },
    keywords: ['最大连续子段和', '连续子数组最大和', '最大子数组和', '算法导论', 'CLRS'],
    difficulty: '入门',
    time: 'O(n)',
    space: 'O(1)',
    summary:
      '把每天的盈亏排成一行，找一段连续且非空的日期，使累计收益最大。下标从 0 开始。总和并列时，先选起点更早、再选终点更早的区间。',
    insight:
      '若必须在今天结束，最优区间要么只有今天，要么是昨天结尾的最优区间再加今天。昨天的和为负就重新开始，为零时延续能保留更早的起点。只需保存当前结尾与历史最优两组信息。图中额外列出各步记录，方便回看。',
    experiment:
      '选择“全是负数”。如果把历史最优初始化为 0 会怎样？再切换到分治，找出两种方法选中的相同位置。',
    quiz: {
      question: '昨天结尾的最大和为 −3，今天的数为 5。以今天结尾的最大和是多少？',
      choices: ['2', '5', '8'],
      correct: 1,
      why: '延续只能得到 −3 + 5 = 2。单独选择今天的收益是 5，优于延续。',
    },
    code: `ending = best = single(0)
for i in 1 ... n-1:
    if ending.sum < 0:
        ending = single(i)
    else:
        ending = extend(ending, i)
    best = better(best, ending)
return best`,
  },
  sequence,
  (values) => {
    const steps: Step[] = [],
      history: { ending: number; best: number; at: number }[] = []
    let ending: Result = { lo: 0, hi: 0, sum: values[0] },
      best = ending
    function record(line: number, title: string, note: string, complete = false) {
      steps.push({
        line,
        title,
        note,
        scene: {
          kind: 'subarray',
          method: 'dp',
          values,
          best,
          current: ending,
          cursor: ending.hi,
          complete,
          history: history.slice(),
        },
        table: [
          ['位置 i', '结尾最大和', '历史最大和'],
          [ending.hi, ending.sum, best.sum],
        ],
      })
    }
    function save() {
      history.push({ ending: ending.sum, best: best.sum, at: steps.length })
    }
    save()
    record(
      1,
      '先选第一个数',
      `区间必须非空。用第一项 【${values[0]}】 初始化以 0 结尾的最大和与历史最大和。下标从 0 开始。`,
    )
    for (let i = 1; i < values.length; i++) {
      const previous = ending.sum,
        restart = previous < 0
      ending = restart
        ? { lo: i, hi: i, sum: values[i] }
        : { lo: ending.lo, hi: i, sum: previous + values[i] }
      record(
        restart ? 4 : 6,
        restart ? '从当前位置重新开始' : '延续上一个区间',
        `延续可得 ${previous} + (${values[i]}) = ${previous + values[i]}，单选可得 ${values[i]}。${previous === 0 ? '同分时保留更早的起点。' : ''}以 ${i} 结尾的最大和为 【${ending.sum}】。`,
      )
      const old = best
      best = better(best, ending)
      save()
      record(
        7,
        best !== old ? '刷新最大和' : '保留历史最优',
        `比较结尾最大和 ${ending.sum} 与原纪录 ${old.sum}。${ending.sum === old.sum ? '同分时先看起点，再看终点。' : ''}当前最优为 【${interval(best)}】，和为 ${best.sum}。`,
      )
    }
    record(
      8,
      '找到最大子数组',
      `最优闭区间为 【${interval(best)}】，最大和为 【${best.sum}】。点击下方记录可回到对应位置，或用同一组数切换到分治。`,
      true,
    )
    return { steps, answer: best }
  },
)
