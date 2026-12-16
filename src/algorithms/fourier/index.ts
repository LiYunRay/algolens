import {
  defineAlgorithm,
  indices,
  numbers,
  randomInt,
  show,
  type InputSpec,
  type Point,
  type Step,
} from '../../core/model'

type Complex = Point
const add = ([a, b]: Complex, [c, d]: Complex): Complex => [a + c, b + d]
const mul = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c]
const phase = (angle: number): Complex => [Math.cos(angle), Math.sin(angle)]
const mag = (v: Complex) => Math.hypot(...v)
function fmt([x, y]: Complex) {
  const a = show(x),
    b = show(y)
  return b === '0' ? a : a === '0' ? b + 'i' : a + (y > 0 ? '+' : '') + b + 'i'
}
const signal: InputSpec<number[]> = {
  label: '实数信号采样值',
  hint: '输入 2、4 或 8 个整数，取值范围为 −9 至 9。按时间顺序填写，用空格或逗号分隔。',
  sample: '0 2 3 2 0 -2 -3 -2',
  random: () =>
    indices(8)
      .map(() => randomInt(-4, 4))
      .join(' '),
  parse({ data }) {
    const x = numbers(data, 2, 8, -9, 9)
    if (![2, 4, 8].includes(x.length)) throw new Error('基 2 变换需要 2、4 或 8 个采样值。')
    return x
  },
}

const dft = defineAlgorithm(
  {
    id: 'dft',
    title: '离散傅里叶变换',
    english: 'Discrete Fourier Transform · DFT',
    category: 'fourier',
    difficulty: '进阶',
    time: 'O(n²)',
    space: 'O(n)',
    summary:
      '将时域采样转换为一组复数频率系数。对每个频率 k，把第 t 个样本乘以旋转因子 exp(−2πikt/n)，再将所有乘积相加。',
    insight:
      '旋转的方向随频率变化。与信号节奏一致时，多个向量倾向于同向叠加。其余频率的向量可能相互抵消。下图展示未归一化的模长 |X[k]|，完整系数还包含相位。',
    experiment:
      '输入 1 1 1 1 1 1 1 1，观察除了 k = 0 以外的频率分量。再试试 1 −1 交替的序列（输入时用英文减号）。',
    quiz: {
      question: '在未归一化的 DFT 中，X[0] 等于什么？',
      choices: ['第一个样本', '采样值之和', '最大的采样值'],
      correct: 1,
      why: '令 k = 0，每个旋转因子都等于 1，因此所有样本直接相加。',
    },
    code: `for k in 0 ... n-1:
    z = 0
    for t in 0 ... n-1:
        w = exp(-2πi * k * t / n)
        z += x[t] * w
    X[k] = z
return X`,
  },
  signal,
  (x) => {
    const n = x.length,
      steps: Step[] = [],
      answer: Complex[] = [],
      bins: (number | null)[] = x.map(() => null)
    function record(
      line: number,
      title: string,
      note: string,
      k: number,
      z: Complex,
      t?: number,
      w?: Complex,
    ) {
      steps.push({
        line,
        title,
        note,
        scene: {
          kind: 'signal',
          signal: x,
          bins: [...bins],
          index: k,
          sample: t,
          caption: '频域 · |X[k]|',
        },
        table: [
          ['频率 k', '样本 t', '旋转因子', '累加值'],
          [k < 0 ? '–' : k, t ?? '–', w ? fmt(w) : '–', k < 0 ? '–' : fmt(z)],
        ],
      })
    }
    record(
      1,
      '从时域到频域',
      '上方是输入采样，下方逐一计算每个频率分量的模长。为便于观察，复数显示到两位小数。',
      -1,
      [0, 0],
    )
    for (let k = 0; k < n; k++) {
      let z: Complex = [0, 0]
      for (let t = 0; t < n; t++) {
        const w = phase((-2 * Math.PI * k * t) / n)
        z = add(z, mul([x[t], 0], w))
        record(
          5,
          '旋转并累加',
          `频率 【${k}】 上，加入 ${x[t]} × (${fmt(w)})，当前复数和为 【${fmt(z)}】。`,
          k,
          z,
          t,
          w,
        )
      }
      answer.push(z)
      bins[k] = mag(z)
      record(6, `完成频率分量 ${k}`, `X[${k}] = ${fmt(z)}，对应的模长为 【${show(mag(z))}】。`, k, z)
    }
    record(
      7,
      '得到完整频谱',
      `共计算了 ${n * n} 次复数加权。直流分量 X[0] = 【${fmt(answer[0])}】，等于所有输入值的和。`,
      -1,
      [0, 0],
    )
    return { steps, answer }
  },
)

type Butterfly = (
  level: number,
  a: Complex[],
  i: number,
  j: number,
  w: Complex,
  top: Complex,
  t: Complex,
) => void
// Iterative radix-2 decimation in time. Observer hooks do not affect the transform.
export function transform(
  input: Complex[],
  inverse = false,
  init?: (a: Complex[]) => void,
  emit?: Butterfly,
) {
  const n = input.length,
    bits = Math.log2(n)
  if (!Number.isInteger(bits)) throw new Error('FFT 输入长度必须为 2 的整数次幂。')
  const reverse = (x: number) =>
    parseInt(x.toString(2).padStart(bits, '0').split('').reverse().join(''), 2)
  const a = input.map((_, i) => input[reverse(i)])
  init?.(a)
  for (let m = 2; m <= n; m *= 2) {
    for (let base = 0; base < n; base += m)
      for (let k = 0; k < m / 2; k++) {
        const i = base + k,
          j = i + m / 2,
          w = phase(((inverse ? 2 : -2) * Math.PI * k) / m)
        const top = a[i],
          t = mul(a[j], w)
        a[i] = add(top, t)
        a[j] = [top[0] - t[0], top[1] - t[1]]
        emit?.(Math.log2(m), a, i, j, w, top, t)
      }
  }
  return inverse ? a.map(([r, i]): Complex => [r / n, i / n]) : a
}
const fft = defineAlgorithm(
  {
    id: 'fft',
    title: '快速傅里叶变换',
    english: 'Fast Fourier Transform · FFT',
    category: 'fourier',
    difficulty: '挑战',
    time: 'O(n log n)',
    space: 'O(n)',
    summary:
      '基 2 FFT 用分治法计算离散傅里叶变换。将偶数和奇数下标的两个子问题独立求解，再用蝶形运算合并。图中每个交叉连接代表一对输出。',
    insight:
      '两个输出共享同一个乘积 t = w × v，只需算一次，就能得到 u + t 和 u − t。长度每次翻倍，经过 log₂ n 层，每层只需 n/2 对运算。位逆序让最小子问题在一开始就相邻。',
    experiment: '用相同的采样运行 DFT 与 FFT。在 FFT 最后一列对复数取模，和 DFT 的频谱柱高逐个比较。',
    quiz: {
      question: '8 点基 2 FFT 总共需要几对蝶形运算？',
      choices: ['8 对', '12 对', '64 对'],
      correct: 1,
      why: '共 log₂ 8 = 3 层，每层 8/2 = 4 对，一共 12 对。每对同时给出两个输出。',
    },
    code: `a = bit_reverse(x)
for m in 2, 4, ..., n:
    for base in range(0, n, m):
        for k in 0 ... m/2-1:
            i = base + k
            j = i + m/2
            w = exp(-2πi * k / m)
            u, t = a[i], w * a[j]
            a[i], a[j] = u+t, u-t
return a`,
  },
  signal,
  (x) => {
    const n = x.length,
      bits = Math.log2(n),
      steps: Step[] = []
    const stages: (string | null)[][] = indices(bits + 1).map(() => x.map(() => null))
    function addStep(
      line: number,
      title: string,
      note: string,
      level: number,
      table: Step['table'],
      pair?: Point,
    ) {
      steps.push({
        line,
        title,
        note,
        scene: { kind: 'network', level, stages: stages.map((a) => [...a]), pair, caption: '位逆序' },
        table,
      })
    }
    const answer = transform(
      x.map((v) => [v, 0]),
      false,
      (a) => {
        stages[0] = a.map(fmt)
        addStep(
          1,
          '按二进制位逆序重排',
          `将 ${bits} 位二进制下标反转后读取原数组。首列就是新顺序。接下来按 2 的幂次逐层合并。`,
          0,
          [
            ['输入长度', '层数', '蝶形总数'],
            [n, bits, (bits * n) / 2],
          ],
        )
      },
      (level, a, i, j, w, u, t) => {
        stages[level][i] = fmt(a[i])
        stages[level][j] = fmt(a[j])
        addStep(
          9,
          `第 ${level} 层 · 蝶形合并`,
          `取第 ${i}、${j} 行（从 0 开始）。上路为 u + t = 【${fmt(a[i])}】，下路为 u − t = 【${fmt(a[j])}】。`,
          level,
          [
            ['跨度 m', '旋转因子 w', '上路 u', '乘积 t'],
            [2 ** level, fmt(w), fmt(u), fmt(t)],
          ],
          [i, j],
        )
      },
    )
    addStep(
      10,
      '读取频率系数',
      '最后一列从上到下是各频率的复数系数。表格列出各自的模长，显示值保留至多两位小数。',
      bits,
      [
        ['k', ...indices(n)],
        ['模长', ...answer.map((z) => show(mag(z)))],
      ],
    )
    return { steps, answer }
  },
)
const polys: InputSpec<number[][]> = {
  label: '两个多项式的系数',
  hint: '每行一个多项式，从常数项到高次项写 2 至 4 个系数，每个为 −9 至 9 的整数。缺项写 0。',
  sample: '1 2 3\n3 1 2',
  random: () =>
    indices(2)
      .map(() =>
        indices(3)
          .map(() => randomInt(-3, 4))
          .join(' '),
      )
      .join('\n'),
  parse({ data }) {
    const lines = data.trim().split(/\r?\n/)
    if (lines.length !== 2) throw new Error('请各用一行填写两个多项式。')
    return lines.map((s) => numbers(s, 2, 4, -9, 9))
  },
}
const convolution = defineAlgorithm(
  {
    id: 'convolution',
    title: 'FFT 多项式乘法',
    english: 'Polynomial Convolution',
    category: 'fourier',
    difficulty: '挑战',
    time: 'O(n log n)',
    space: 'O(n)',
    summary:
      '系数的线性卷积等于两个多项式相乘后的系数。转换到相同的频率采样点，做逐点乘法，再用逆变换还原。',
    insight:
      '长度分别为 p、q 的系数相乘后，结果最多有 p + q − 1 项。补零到至少这个长度，才能避免高次项环绕到低次项。这里 n 为补零后的 2 的整数次幂。',
    experiment: '输入两行 1 1，观察输出 1 2 1。试着解释为什么中间项同时收到了两次贡献。',
    quiz: {
      question: '两个长度都是 4 的数组做线性卷积，用基 2 FFT 至少要补到多长？',
      choices: ['4', '8', '16'],
      correct: 1,
      why: '结果长度为 7。第一个不小于 7 的 2 的整数次幂是 8。',
    },
    code: `size = len(a) + len(b) - 1
n = next_power_of_two(size)
A = FFT(pad(a, n))
B = FFT(pad(b, n))
for k in 0 ... n-1:
    C[k] = A[k] * B[k]
c = IFFT(C)
return round(c[:size])`,
  },
  polys,
  ([a, b]) => {
    const size = a.length + b.length - 1,
      n = 2 ** Math.ceil(Math.log2(size)),
      steps: Step[] = []
    const pad = (v: number[]) => indices(n).map((i): Complex => [v[i] ?? 0, 0])
    const A = transform(pad(a)),
      B = transform(pad(b)),
      C: Complex[] = []
    const stages: (string | null)[][] = [
      A.map(fmt),
      B.map(fmt),
      indices(n).map(() => null),
      indices(n).map(() => null),
    ]
    function record(line: number, title: string, note: string, level: number, k?: number) {
      steps.push({
        line,
        title,
        note,
        scene: {
          kind: 'network',
          stages: stages.map((col) => [...col]),
          level,
          caption: '卷积',
          pair: k === undefined ? undefined : [k, k],
        },
        table:
          k === undefined
            ? [
                ['补零长度', '结果长度'],
                [n, size],
              ]
            : [
                ['k', 'A[k]', 'B[k]', 'C[k]'],
                [k, fmt(A[k]), fmt(B[k]), fmt(C[k])],
              ],
      })
    }
    record(
      4,
      '补零并分别变换',
      `将两组系数 [${a}] 和 [${b}] 补到长度 ${n}，分别做 FFT。前两列为频域系数。`,
      1,
    )
    for (let i = 0; i < n; i++) {
      C.push(mul(A[i], B[i]))
      stages[2][i] = fmt(C[i])
      record(
        6,
        '逐点相乘',
        `第 ${i} 个采样点的乘积为 (${fmt(A[i])}) × (${fmt(B[i])}) = 【${fmt(C[i])}】。`,
        2,
        i,
      )
    }
    const raw = transform(C, true)
    stages[3] = raw.map(fmt)
    record(
      7,
      '逆变换回系数域',
      `反转旋转因子的方向并除以 ${n}，得到乘积系数。最后去掉补零带来的多余项。`,
      3,
    )
    const answer = raw.slice(0, size).map(([v]) => Math.round(v) || 0)
    record(
      8,
      '得到乘积',
      `从常数项开始，乘积的系数依次为 【${answer.join('，')}】。四舍五入消除了浮点误差。`,
      3,
    )
    return { steps, answer }
  },
)
export default [dft, fft, convolution]
