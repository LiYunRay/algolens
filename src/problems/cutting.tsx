import cutting from '../algorithms/dp/cutting'
import type { Experiment, Problem, Strategy } from './model'

const rod = cutting.find((a) => a.id === 'rod-cutting')!
type Sale = { pieces: number[]; revenue: number }

// Compare fractions exactly. Iterating from short to long breaks ties
// the same way as the first-cut loop in the DP lesson.
export function greedySale(prices: number[]): Sale {
  const pieces: number[] = []
  let revenue = 0
  for (let left = prices.length; left > 0;) {
    let take = 1
    for (let size = 2; size <= left; size++) {
      if (prices[size - 1] * take > prices[take - 1] * size) take = size
    }
    pieces.push(take)
    revenue += prices[take - 1]
    left -= take
  }
  return { pieces, revenue }
}

function unitPrice(price: number, length: number) {
  return (price * 100) % length ? '≈' + (price / length).toFixed(2) : String(price / length)
}

function diagram(prices: number[], sale: Sale | null, method: string, isDP: boolean, quoteOnly = false) {
  const color = isDP ? 'var(--teal)' : 'var(--deep)'
  const fill = isDP ? 'var(--mint)' : 'var(--soft)'
  const pieces = sale?.pieces ?? [prices.length]
  const description = sale
    ? `${method}，依次卖出 ${pieces.join(' 米、')} 米，共 ${sale.revenue} 元`
    : `一根尚未切开的 ${prices.length} 米钢条`
  const quotes = prices
    .map((p, i) => `${i + 1} 米卖 ${p} 元` + (quoteOnly ? '' : `，每米 ${unitPrice(p, i + 1)} 元`))
    .join('。')
  const edge = (length: number) => 32 + length * (576 / prices.length)
  return (
    <svg
      viewBox="0 0 640 284"
      role="img"
      aria-label={description + '。' + quotes}
      fontSize={23}
      fill="var(--ink)"
      textAnchor="middle"
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <g fontWeight={680} fontSize={24}>
        <text x="32" y="32" textAnchor="start" fill={color}>
          {method}
        </text>
        <text x="608" y="32" textAnchor="end">
          {sale
            ? pieces.map((n) => prices[n - 1]).join(' + ') + ' = ' + sale.revenue + ' 元'
            : `全长 ${prices.length} 米`}
        </text>
      </g>
      {pieces.map((length, i) => {
        const start = pieces.slice(0, i).reduce((sum, v) => sum + v, 0)
        const x = edge(start) + (start > 0 ? 5 : 0)
        const width = edge(start + length) - x - (i < pieces.length - 1 ? 5 : 0)
        return (
          <g key={i} transform={`translate(${x},49)`}>
            <rect width={width} height={55} rx={9} fill={fill} stroke={color} strokeWidth={2} />
            {length > 1 && (
              <g fill={color} opacity={0.11}>
                <path d="M12 45L32 1H46L26 45Z M32 45L52 1H58L38 45Z" />
                <path
                  transform={`translate(${width - 70},0)`}
                  d="M12 45L32 1H46L26 45Z M32 45L52 1H58L38 45Z"
                />
              </g>
            )}
            <path d={`M6 48H${width - 6}`} stroke={color} strokeWidth={5} strokeOpacity={0.18} />
            <text x={width / 2} y={35} fontWeight={670} fill={color}>
              {sale ? `${length} 米 · ${prices[length - 1]} 元` : `整根出售得 ${prices[length - 1]} 元`}
            </text>
          </g>
        )
      })}
      <path d="M32 117H608" stroke="var(--wire)" strokeWidth="2" />
      {[0, ...prices].map((_, i) => (
        <g key={i} transform={`translate(${edge(i)},117)`}>
          <path d="M0 -5V6" stroke="var(--muted)" strokeWidth="2" />
          <text y="29" fill="var(--body)" fontSize="20">
            {i}
          </text>
        </g>
      ))}
      <rect
        x="22"
        y="159"
        width="596"
        height="119"
        rx="12"
        fill="var(--panel)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      {quoteOnly ? (
        <g fontSize={26}>
          <path d="M38 217H602" stroke="var(--border)" strokeWidth={2} />
          <g fill="var(--body)" fontWeight={600}>
            <text x={83} y={198}>
              长度
            </text>
            <text x={83} y={257}>
              售价
            </text>
          </g>
          {prices.map((price, i) => (
            <g key={i} transform={`translate(${184 + 96 * i},0)`}>
              <text y={198} fill="var(--body)">
                {i + 1} 米
              </text>
              <text y={257} fontWeight={700} fill="var(--deep)">
                {price} 元
              </text>
            </g>
          ))}
        </g>
      ) : (
        <>
          <g fill="var(--body)" fontSize={21}>
            <text x={91} y={187}>
              长度
            </text>
            <text x={91} y={226}>
              售价
            </text>
            <text x={91} y={265}>
              每米单价
            </text>
          </g>
          {prices.map((price, i) => (
            <g key={i} transform={`translate(${208 + 116 * i},0)`}>
              {i === 2 && (
                <rect x="-54" y="163" width="108" height="111" rx="9" fill="var(--orange-bg)" />
              )}
              <text y={187} fill="var(--body)" fontSize="21">
                {i + 1} 米
              </text>
              <text
                y={226}
                fontSize="25"
                fontWeight={700}
                fill={i === 2 ? 'var(--amber)' : 'var(--ink)'}
              >
                {price} 元
              </text>
              <text y={265} fontSize="21" fill="var(--body)">
                {unitPrice(price, i + 1)} 元
              </text>
            </g>
          ))}
        </>
      )}
    </svg>
  )
}

function run(price: number): Experiment {
  const prices = [1, 5, price, 9]
  const values = { data: prices.join(' ') }
  const greedy = greedySale(prices)
  const { answer, steps } = rod.run(values)
  const best = answer as Sale
  const index = steps.findIndex(
    ({ scene }) => scene.kind === 'rod' && scene.length === prices.length && scene.stage === 'settled',
  )
  if (index < 0) throw new Error('缺少钢条最高收益的决策步骤')
  const strategies: [Strategy, Strategy] = [
    {
      name: '单价贪心',
      result: greedy.revenue + ' 元',
      detail: '依次卖出 ' + greedy.pieces.join(' 米、') + ' 米',
    },
    {
      name: '动态规划',
      result: best.revenue + ' 元',
      detail: '依次卖出 ' + best.pieces.join(' 米、') + ' 米',
      replay: { id: rod.id, values, index },
    },
  ]
  const twoFirst = greedy.pieces[0] === 2
  const loses = greedy.revenue < best.revenue
  const earnings = `${price} + 1 = ${price + 1} 元`
  const compare = `3 米卖 ${price} 元，平均每米 ${unitPrice(price, 3)} 元，${twoFirst ? '低于' : '高于'} 2 米段的每米 2.5 元。`
  const insight = twoFirst
    ? '每米单价最高的是 2 米段，刚好能把 4 米分完。每米最多卖 2.5 元，整根就最多卖 10 元。把 3 米段的报价调到 8 元，看看涨价后贪心能卖多少钱。'
    : loses
      ? '3 米段从 7 元涨到 8 元，贪心反而少赚 1 元。它改选了 3 米段，剩下的 1 米只值 1 元。动态规划把余料也算进去，发现卖两段 2 米能赚 10 元。'
      : price === 9
        ? '3 米加 1 米和两段 2 米都能卖 10 元。动态规划在总价相同时保留较短的首段，先取 1 米。贪心先取 3 米。切割顺序不同，收入一样。'
        : `3 米段卖 ${price} 元，再卖余下的 1 米就能拿到 ${price + 1} 元，超过两段 2 米的 10 元。动态规划遇到同价方案先取较短的一段，和贪心卖出的顺序相反。`
  return {
    prediction: {
      prompt: '按单价贪心，会先切哪段，最终能卖到最高价吗？',
      choices: [
        {
          label: '先切 2 米，收益最高',
          feedback: compare + (twoFirst ? '两段 2 米都能按最高单价卖出。' : '贪心会选 3 米。'),
        },
        {
          label: '先切 3 米，收益最高',
          feedback: twoFirst
            ? compare + '先切 2 米更划算。'
            : `卖 3 米和 1 米共得 ${earnings}，${loses ? '少于' : '不低于'}两段 2 米的 10 元。`,
        },
        {
          label: '先切 3 米，少赚 1 元',
          feedback: twoFirst
            ? '贪心会先取 2 米，剩余 2 米也能按相同单价卖出。'
            : `贪心收入为 ${earnings}，最高收入是 ${best.revenue} 元，${loses ? '确实少了 1 元。' : '没有少赚。'}`,
        },
      ],
      correct: twoFirst ? 0 : loses ? 2 : 1,
    },
    strategies,
    insight,
    diagram: (selected) =>
      diagram(
        prices,
        selected === null ? null : selected === 0 ? greedy : best,
        selected === null ? '待售钢条' : strategies[selected].name,
        selected === 1,
      ),
  }
}

export default {
  id: 'cutting',
  title: '单价最高的切法，真的最赚钱吗？',
  short: '钢条切割',
  context:
    '你要卖完一根 4 米钢条。只在整米处切割，不收费，同一长度可以重复卖。贪心按每米单价选，单价相同时先选短段。怎样卖得最多？',
  explore: '比较 7、8、9 元三档报价。哪一次涨价反而让贪心少赚了钱？再切换到动态规划，观察余料的价值。',
  parameter: { label: '3 米段售价', min: 5, max: 12, initial: 8, unit: '元' },
  presets: [
    { label: '降价', value: 7 },
    { label: '原价', value: 8 },
    { label: '涨价', value: 9 },
  ],
  run,
  transfer: {
    diagram: () => diagram([1, 5, 8, 11, 12], null, '新钢条报价', false, true),
    prompt: '换成 5 米钢条。长 1 到 5 米的整段售价依次为 1、5、8、11、12 元。怎样卖收入最高？',
    choices: [
      {
        label: '4 米和 1 米',
        feedback: '4 米段单价最高，但加上余下的 1 米只能卖 12 元。试试让两段都至少有 2 米。',
      },
      {
        label: '2 米和 3 米',
        feedback: '5 + 8 = 13 元。这样避开了低价的 1 米余料，也比整根卖多赚 1 元。',
      },
      { label: '整根出售', feedback: '整根能卖 12 元。切割免费，把它分成 2 米和 3 米可以多赚 1 元。' },
    ],
    correct: 1,
  },
} satisfies Problem
