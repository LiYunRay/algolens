// To try this lesson, copy this file to src/algorithms/sort/running-max.ts
// and change the import path from ../src/core/model to ../../core/model.
import { arraySpec, defineAlgorithm, indices, type Step } from '../src/core/model'

export default defineAlgorithm(
  {
    id: 'running-max',
    category: 'sort',
    title: '扫描最大值',
    english: 'Running Maximum',
    difficulty: '入门',
    time: 'O(n)',
    space: 'O(1)',
    summary: '把已经见过的最大值留在手中，每次只和下一个元素比较。',
    insight: '每次比较结束，候选值就是当前前缀的最大值。遇到相同的最大值时保留更早出现的那个。',
    experiment: '试着把最大的数放在第一位，观察候选位置还会不会变化。',
    quiz: {
      question: '处理 n 个元素需要几次比较？',
      choices: ['n − 1 次', 'n 次', 'n² 次'],
      correct: 0,
      why: '首个元素直接作为初始候选，其余每个元素恰好比较一次。',
    },
    code: `best = 0
for i in 1 ... n-1:
    if a[i] > a[best]:
        best = i
return a[best]`,
  },
  arraySpec,
  (a) => {
    const steps: Step[] = []
    let best = 0
    function record(i: number, line: number, title: string) {
      steps.push({
        line,
        title,
        note: `已查看前 ${i + 1} 项，最大值是 【${a[best]}】。`,
        scene: {
          kind: 'bars',
          values: a,
          scale: [Math.min(0, ...a), Math.max(0, ...a)],
          colors: indices(a.length).map((j) => (j === best ? 'mark' : i === j ? 'hot' : 'base')),
        },
        table: [
          ['已检查', '最大值'],
          [i + 1, a[best]],
        ],
      })
    }
    record(0, 1, '从首个元素开始')
    for (let i = 1; i < a.length; i++) {
      if (a[i] > a[best]) {
        best = i
        record(i, 4, '更新候选')
      } else record(i, 3, '保留候选')
    }
    record(a.length - 1, 5, '找到最大值')
    return { steps, answer: a[best] }
  },
)
