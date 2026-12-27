import { getAlgorithm } from '../core/catalog'
import type { Result } from '../core/subarray'
import type { Problem } from './model'

const market: Problem = {
  id: 'market',
  short: '市集摆摊',
  title: '中间亏一天，还值得连续出摊吗？',
  context:
    '市集开六天，只能租一个连续档期，至少租一天。图中是每天扣除成本后的净收益。调整第 3 天的亏损，找出总收益最高的档期。',
  explore: '切换到分治。第 3 天亏多少时，前两天和前五天的收益相同？动态规划遇到并列时会保留哪段？',
  parameter: { label: '第 3 天亏损', min: 0, max: 9, initial: 3, unit: '百元' },
  presets: [
    { label: '小雨', value: 3 },
    { label: '降温', value: 5 },
    { label: '大风', value: 8 },
  ],
  run(loss) {
    const a = [2, 4, -loss, 3, 2, -6]
    const values = { data: a.join(' ') }
    const dp = getAlgorithm('kadane').run(values)
    const divide = getAlgorithm('max-subarray').run(values)
    const best = dp.answer as Result
    const root = divide.steps.at(-1)!.scene
    if (root.kind !== 'subarray' || root.method !== 'divide') throw Error('Expected an interval tree')
    const [left, right, cross] = divide.steps.at(-1)!.table[1].slice(1).map(Number)
    const split = Math.max(left, right)
    const correct = cross > split ? 0 : cross === split ? 1 : 2
    const step = dp.steps.at(-1)!.scene
    if (step.kind !== 'subarray' || step.method !== 'dp') throw Error('Expected prefix history')
    const ending = step.history.map((entry) => entry.ending)
    const range = (r: Result) => '第 ' + (r.lo + 1) + '–' + (r.hi + 1) + ' 天'
    const decision = [
      '第 4、5 天合计赚 5 百元，超过第 3 天的损失。',
      '两个档期并列，演示按规则选择结束更早的一段。',
      '后两天赚的 5 百元补不回第 3 天的损失。',
    ][correct]
    return {
      prediction: {
        prompt: '要赚到最多的钱，必须把第 3 天租下来吗？',
        choices: [
          {
            label: '必须租，才能连上两边的收益',
            feedback:
              '连租前五天共赚 ' +
              cross +
              ' 百元。' +
              (correct === 0
                ? '这比单租前两天多 ' + (cross - split) + ' 百元。'
                : '只租前两天也能赚 6 百元。'),
          },
          {
            label: '租或不租，最高收益都一样',
            feedback:
              '比较前两天和前五天，收益相差 ' +
              Math.abs(cross - split) +
              ' 百元。只有后两天刚好补回亏损，才会打平。',
          },
          {
            label: '不能租，最优档期会避开这一天',
            feedback:
              '避开第 3 天最多赚 ' +
              split +
              ' 百元。保持连续还可多赚 5 百元，但需承担 ' +
              loss +
              ' 百元的损失。',
          },
        ],
        correct,
      },
      strategies: [
        {
          name: '动态规划',
          result: best.sum + ' 百元',
          detail: range(best) + ' · 逐日更新 6 次结尾最优值',
          replay: { id: 'kadane', values, index: dp.steps.length - 1 },
        },
        {
          name: '分治',
          result: (divide.answer as Result).sum + ' 百元',
          detail: range(divide.answer as Result) + ' · 递归求解 ' + root.tree.length + ' 个区间',
          replay: { id: 'max-subarray', values, index: divide.steps.length - 2 },
        },
      ],
      insight:
        decision +
        '动态规划只需决定今天要不要接着昨天，分治要额外检查跨界档期。遗漏跨界候选时，会错过亏损小于 5 百元的最优解。',
      diagram: (selected) => {
        const tone = selected === 0 ? 'var(--deep)' : 'var(--teal)'
        const label =
          selected === null
            ? '每日净收益（百元）'
            : selected === 0
              ? '动态规划 · 以当天结尾的最大和'
              : '分治 · 左侧、右侧与跨界最大和'
        return (
          <svg
            viewBox="0 0 640 284"
            role="img"
            aria-label={
              label +
              '。每日净收益 ' +
              a.join('，') +
              ' 百元' +
              (selected === null ? '' : '。最优档期' + range(best))
            }
            fontSize="19"
            textAnchor="middle"
            fill="var(--body)"
          >
            <text x="22" y="27" textAnchor="start" fontWeight="600">
              {label}
            </text>
            <path d="M20 105H620" stroke="var(--wire)" strokeWidth="2" />
            {selected === 1 && (
              <path d="M320 44V234" stroke="var(--amber)" strokeWidth="2" strokeDasharray="6 6" />
            )}
            {a.map((v, i) => {
              const x = 70 + i * 100
              const chosen = selected !== null && i >= best.lo && i <= best.hi
              const h = Math.abs(v) * 8
              return (
                <g key={i}>
                  {chosen && (
                    <rect
                      x={x - 46}
                      y={40}
                      width="92"
                      height="196"
                      rx="10"
                      fill={tone}
                      fillOpacity=".06"
                      stroke={tone}
                      strokeDasharray="4 3"
                    />
                  )}
                  <rect
                    x={x - 29}
                    width={58}
                    y={105 - Math.max(v * 8, 0)}
                    height={Math.max(h, 2)}
                    rx="5"
                    fill={v < 0 ? 'var(--orange)' : 'var(--green)'}
                  />
                  <text
                    x={x}
                    y={v < 0 ? 127 + h : 99 - h}
                    fill={v < 0 ? 'var(--amber)' : 'var(--teal)'}
                    fontWeight="700"
                  >
                    {v > 0 ? '+' + v : v}
                  </text>
                  <text x={x} y={230} fill={chosen ? tone : 'var(--body)'}>
                    第 {i + 1} 天
                  </text>
                  {selected === 0 && (
                    <text x={x} y={268} fontWeight="700" fill={tone}>
                      {ending[i]}
                    </text>
                  )}
                </g>
              )
            })}
            {selected === 1 && (
              <text x={320} y={268} fill={tone} fontWeight="650">
                左侧 {left}　　跨界 {cross}　　右侧 {right}
              </text>
            )}
            {selected === null && (
              <text x={320} y={271} fill="var(--muted)">
                租期内不能跳过某一天
              </text>
            )}
          </svg>
        )
      },
    }
  },
  transfer: {
    diagram: () => (
      <svg
        viewBox="0 0 640 284"
        role="img"
        aria-label="三天收益分别为负 3、负 1、负 4 百元"
        fontSize={23}
        textAnchor="middle"
        fill="var(--body)"
      >
        <text x={320} y={30}>
          每日净收益（百元）
        </text>
        <path d="M36 66H604" stroke="var(--wire)" strokeWidth="2" />
        {[3, 1, 4].map((d, i) => (
          <g key={i} transform={'translate(' + (155 + i * 165) + ' 0)'}>
            <rect x={-48} width={96} rx="8" y={66} height={d * 31} fill="var(--orange)" />
            <text y={94 + d * 31} fill="var(--amber)" fontWeight="700">
              −{d}
            </text>
            <text y={258}>第 {i + 1} 天</text>
          </g>
        ))}
      </svg>
    ),
    prompt: '换到另一场市集，三天分别亏 3、1、4 百元。合同要求至少出摊一天，该怎么租？',
    choices: [
      {
        label: '一天都不租，收益为 0',
        feedback: '合同要求档期非空。把最优值初始化为 0，会选中一个不允许的空档期。',
      },
      {
        label: '只租第 2 天，亏 1 百元',
        feedback: '全是负数时，延长档期只会增加损失。非空区间的最大和就是最大的单个数。',
      },
      {
        label: '连续租三天，亏 8 百元',
        feedback: '连续只限制选中的日期之间不能有空档，单独选一天也符合要求。',
      },
    ],
    correct: 1,
  },
}
export default market
