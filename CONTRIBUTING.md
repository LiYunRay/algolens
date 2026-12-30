# 给 AlgoLens 贡献代码

欢迎补充反例、修正讲解、改进交互或者添加新算法。反馈问题时请附上算法名称、可公开的输入、发生问题的步号、期望结果与实际结果。使用「分享」可以复制可复现的链接。

## 先运行一个新模块

使用 Node.js 24 安装依赖。将 [examples/running-max.ts](examples/running-max.ts) 复制到 `src/algorithms/sort/running-max.ts`，把第一条 import 中的 `../src/core/model` 改成 `../../core/model`。执行 `npm run dev`，在排序算法中选择「扫描最大值」。源示例由 [测试](tests/example.test.ts) 持续验证。

试着把比较符号从 `>` 改成 `>=`，输入 `5 1 5`。最大值仍为 5，但最后一个候选的位置变了。一个有启发性的演示应当能帮助读者解释这种差异。

## 数据怎样变成画面

| 文件 | 负责的工作 |
| --- | --- |
| [core/model.ts](src/core/model.ts) | 定义 Lesson、InputSpec、Step、Scene 和 defineAlgorithm |
| [core/catalog.ts](src/core/catalog.ts) | 自动发现模块，安排学习路径的显示次序，生成源码链接 |
| [core/subarray.ts](src/core/subarray.ts) | 为两种最大子数组解法提供同一份输入和并列时的选择规则 |
| [ui/SubarrayView.tsx](src/ui/SubarrayView.tsx) | 画出两种解法的状态，让读者从表格和递归树回到对应步骤 |
| [core/directed.ts](src/core/directed.ts) | 解析有向边，分别限制最短路权重和网络容量 |
| [core/geometry.ts](src/core/geometry.ts) | 复用方向判定、闭区间检查与线段求交 |
| [core/session.ts](src/core/session.ts) | 校验分享参数，恢复可回放的步骤 |
| [ui/useLab.ts](src/ui/useLab.ts) | 统一处理切换、播放、暂停、步进、恢复与定时器清理 |
| [ui/Scenes.tsx](src/ui/Scenes.tsx) | 渲染柱形、二维表、频谱、蝶形网络、图、平面点集 |
| [ui/DirectedEdges.tsx](src/ui/DirectedEdges.tsx) | 依据原边编号和方向绘制流量或残量，区分反向边和撤回操作 |
| [ui/PredicateView.tsx](src/ui/PredicateView.tsx) | 在固定坐标系中拖动点，支持键盘微调 |
| [ui/Panel.tsx](src/ui/Panel.tsx) | 显示当前步骤、伪代码、原理和测验 |
| [tests](tests) | 验证数学结果、分享链接与真实渲染后的控件状态 |

模块路径为 `src/algorithms/<category>/<file>.ts`，分类可取 `sort`、`dp`、`divide`、`fourier`、`graph` 或 `geometry`。该目录下的每个 .ts 文件都应默认导出一个 Algorithm 或数组。通用工具放到 `src/core/`，避免被目录扫描器当成算法。新增算法会排在当前分类的末尾，可在 catalog.ts 调整 order。用 Lesson 的 `keywords` 收录同义词或缩写，例如「网络流」和「EK」。

1. **讲清楚问题。** 指定唯一稳定的小写 id、名称、难度、复杂度、推导和一个能改变关键步骤的实验。测验的 correct 从 0 开始，并需解释理由。伪代码行号从 1 开始。
2. **约束输入。** InputSpec 提供示例、随机生成器、输入提示和解析函数。解析前限制规模，用清晰的中文错误消息拒绝不合法数据。复用同一份输入对象的算法可在切换时保留数据。用 `presets` 增加命名示例，每项提供 `label` 和 `data`。载入图示例使用默认起终点。
3. **记录步骤。** 运行函数接收已校验的值，返回 `{ steps, answer }`。每个步骤写明 title、note、line、scene 和 table。用【】突出关键数字。先记录初始状态，再记录每个值得解释的判断或更新，最后写明结论。
4. **确保能回退。** 每帧复制仍要修改的数组。矩阵需要逐行复制。可以共享只读数据。计算逻辑中不使用 DOM、动画定时器或随机数，随机性只在生成输入时引入。
5. **添加测试。** 已有输入应给出已知答案。覆盖极端值、相等值或不可达等边界情况，并确认回放到前一帧不会读取已被修改的数据。若新增绘图类型，在 Scene 联合类型、SceneView 和 Legend 中一同补齐渲染及图例。

要给同一问题增加另一种解法，可参考 [动态规划](src/algorithms/dp/kadane.ts) 与 [分治](src/algorithms/divide/subarray.ts)。两者共享 InputSpec，在 `alternative` 中指定对方的 id 和按钮文案，并提供可切换的示例。点击回看时调用播放器的 `jump`。比如在写入返回帧前用 `steps.length` 记录从 0 开始的索引。界面和分享链接的步号从 1 开始。让回看控件也能用回车和空格操作。

[图与几何测试](tests/new-lessons.test.ts) 展示了几种独立核对方法。用 Floyd–Warshall 检查起点可达的负环与最短距离，穷举小图的割验证最大流，并在每一步检查容量和流量守恒。几何判定需覆盖交换端点、共线分离、端点接触和退化线段。若添加新的交互控件，同时扩充 [交互测试](tests/interaction.test.tsx)。

## 添加分布实验

参考[订单排序](src/problems/bench/sorting.ts)，实现 [Study](src/problems/bench/model.ts)。先确定要改变的分布、要固定的条件和可解释的成本单位。每个实验至少需要两种分布和两种方法。

1. 用 `sample(size, group, seed)` 生成课程可解析的输入。使用[共享随机函数](src/problems/bench/random.ts)，同批同号的各组共用种子。保持生成器与分布标识稳定，已有分享链接依赖它们。
2. 让 `measure(data)` 把同一份输入交给各算法并核对结果。按方法、指标顺序返回整数计数矩阵。复用课程逻辑，写清未计入的开销。方法 id 对应回放课程，只有基线没有回放时设置 `replay: false` 并在界面解释基线。
3. 在[实验目录](src/problems/bench/index.ts)登记实验，在[界面](src/ui/DistributionLab.tsx)的 `layouts` 添加图标、规模单位、输入预览。用 `discuss` 引导学生提出可用下一次操作检验的判断。
4. 核对多组种子、边界规模、同输入同答案与回放计数。参考[批次测试](tests/bench-batch.test.ts)、[分享及回放测试](tests/distribution-lab.test.tsx)与[浏览器测试](e2e/distribution.e2e.ts)。

## 扩展单题练习

先写下学生容易相信、但有条件限制的判断，再选一个能验证判断的可调参数。实现一个 [Problem](src/problems/model.ts)，参考 [通勤选路](src/problems/routes.tsx)，注册到 [问题目录](src/problems/catalog.ts)。可以复用已有算法，也可以引入用于对照的朴素策略。

- `run(value)` 对同一个输入计算两种策略。每个选项都要有针对该思路的反馈。未提交预测时 `diagram(null)` 只给条件，选择策略后图解与结果必须相符。
- 有正式演示时，用 `replay` 给出算法 id、输入和从 0 开始的步骤索引。尽量从实际记录的事件中找到关键帧，避免依赖固定的演示步数。教学步数不能充当计算量。
- `explore` 给出可以亲手验证的追问。`transfer` 提供独立的新情境、图、题目和反馈。检查新图的文字说明没有泄露答案。
- 覆盖参数的完整范围、并列或临界值，使用独立的计算验证结论。加入 [整条学习路径的回归测试](tests/problem-lab.test.tsx) 和必要的 [浏览器检查](e2e/lab.e2e.ts)。确认「分享题目」不带作答，切换策略、回放和后退能还原当前条件。

## 提交前检查

```sh
npm run format
npm run check
npx playwright install chromium
npm run test:browser
npm run preview
```

在预览页按以下顺序走一遍，尤其要检查快速连续操作。

- 从首页开始播放，随机生成数据，再切换分类。只能剩一张画布、一条时间轴和一个步骤面板。
- 用方向键、拖动和 Home / End 走到同一步，核对变量、图例、伪代码和讲解。暂停或切换之后，不应再收到上一个算法的计时更新。
- 提交非法输入后应保留编辑框，取消后不改变演示。用合法输入重新提交后从第 1 步开始。
- 复制一个自定义步骤链接，在新标签页打开。切换算法后再使用浏览器后退，核对数据和步号。
- 在增广路上切换流量图与残量图，步号应不变。区分一条反向边的可退容量与整条路径实际增广的量。交换源汇点后，从零流重新开始。
- 拖动几何点到另一条线段上，检查交集、坐标和解释同步更新。后退一次应恢复拖动前的输入。点聚焦时，方向键只移动该点。
- 选择最大子数组的「全是负数」，切换解法后确认保留输入且回到第 1 步。两种解法应得到相同的非空区间。点击已返回的子问题，检查画面、步号和讲解一起回退。
- 检查窄屏、深色主题、放大画布及专注模式。确认缩放、布局恢复与回退不会改变计算结果。

从自己的分支提交 Pull Request，注明教学目标、测试数据和可复现步骤。CI 只会在主分支完成测试和生产构建后部署。
