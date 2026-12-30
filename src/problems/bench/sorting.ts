import sorts from '../../algorithms/sort'
import { indices } from '../../core/model'
import type { Study } from './model'
import { random } from './random'

function sample(size: number, group: string, seed: number) {
  const next = random(seed)
  const roll = (limit: number) => Math.floor(next() * limit)
  // Draw once without replacement. Change only the arrival order in the first four groups.
  const pool = indices(90).map((i) => i + 10)
  const orders = indices(size).map(() => pool.splice(roll(pool.length), 1)[0])
  const sorted = [...orders].sort((a, b) => a - b)
  switch (group) {
    case 'random':
      return orders.join(' ')
    case 'sorted':
      return sorted.join(' ')
    case 'reversed':
      return sorted.reverse().join(' ')
    case 'nearly': {
      const delay = 1 + roll(3)
      const from = roll(size - delay)
      const [late] = sorted.splice(from, 1)
      sorted.splice(from + delay, 0, late)
      return sorted.join(' ')
    }
    case 'duplicates':
      // Coarsen the original random order by rank, keeping the three tiers balanced.
      return orders.map((v) => [20, 50, 80][Math.floor((3 * sorted.indexOf(v)) / size)]).join(' ')
    default:
      throw new Error('未知的订单分布')
  }
}

const observations: Record<string, string> = {
  random:
    '看快速排序的第一轮，末尾的基准把订单分成了多大的两组？换几个样本，第一轮分得均匀，就能保证总比较次数更少吗？',
  nearly:
    '一张订单晚到几位，插入排序就把它往左挪几次。冒泡排序从左往右扫描，这张订单每轮最多往左挪一位。两者的写入次数相同，比较次数呢？',
  sorted:
    '冒泡一轮就能停，插入只需检查左邻居。快速排序每次取末尾的最大值作基准，连续留下一个空区间。切到写入次数，看看它还吃亏吗？',
  reversed:
    '每对订单都逆序，冒泡和插入需要逐对交换。选择排序每轮至多交换一次。切换指标，看省比较和省写入会不会指向不同算法。',
  duplicates:
    '这里的快速排序把等于基准的订单也划到左侧，重复值会集中到同一边。对比随机乱序，看看它的比较次数如何变化。',
}

export const sorting: Study = {
  id: 'sorting',
  short: '订单排序',
  title: '订单到达顺序变了，选哪种排序？',
  context:
    '仓库按优先级从小到大发货。订单可能已排好，也可能有几张迟到。让五种算法整理同一批订单，看看哪种更省操作。',
  sizes: [8, 12, 16],
  groups: [
    { id: 'random', label: '随机乱序', hint: '优先级各不相同，订单随机到达。' },
    { id: 'nearly', label: '近乎有序', hint: '原本排好的队列中，有一张订单晚到 1 至 3 位。' },
    { id: 'sorted', label: '完全升序', hint: '同一批订单已按发货顺序排好。' },
    { id: 'reversed', label: '完全逆序', hint: '同一批订单按发货顺序倒着到达。' },
    { id: 'duplicates', label: '大量重复', hint: '保持随机到达顺序，把优先级合并成 20、50、80 三档。' },
  ],
  methods: sorts.map(({ id, title }) => ({ id, name: title })),
  metrics: [
    { label: '元素比较', description: '每次比较两个优先级计 1 次，循环条件和下标检查不计。' },
    {
      label: '原数组写入',
      description: '交换不同位置计 2 次，归并写回每个位置计 1 次。跳过自交换，不计辅助数组写入。',
    },
  ],
  sample,
  measure(data) {
    const runs = sorts.map((algorithm) => algorithm.measure(data))
    const output = runs[0].answer.join(' ')
    if (runs.some((run) => run.answer.join(' ') !== output)) throw new Error('排序结果不一致')
    return {
      result: '升序 · ' + output,
      costs: runs.map(({ comparisons, writes }) => [comparisons, writes]),
    }
  },
  discuss: (group) => observations[group],
}
