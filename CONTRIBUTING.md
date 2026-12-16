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
| [core/directed.ts](src/core/directed.ts) | 解析有向边，分别限制最短路权重和网络容量 |
| [core/geometry.ts](src/core/geometry.ts) | 复用方向判定、闭区间检查与线段求交 |
| [core/session.ts](src/core/session.ts) | 校验分享参数，恢复可回放的步骤 |
| [ui/useLab.ts](src/ui/useLab.ts) | 统一处理切换、播放、暂停、步进、恢复与定时器清理 |
| [ui/Scenes.tsx](src/ui/Scenes.tsx) | 渲染柱形、二维表、频谱、蝶形网络、图、平面点集 |
| [ui/DirectedEdges.tsx](src/ui/DirectedEdges.tsx) | 依据原边编号和方向绘制流量或残量，区分反向边和撤回操作 |
| [ui/PredicateView.tsx](src/ui/PredicateView.tsx) | 在固定坐标系中拖动点，支持键盘微调 |
| [ui/Panel.tsx](src/ui/Panel.tsx) | 显示当前步骤、伪代码、原理和测验 |
| [tests](tests) | 验证数学结果、分享链接与真实渲染后的控件状态 |

模块路径为 `src/algorithms/<category>/<file>.ts`，分类可取 `sort`、`dp`、`fourier`、`graph` 或 `geometry`。该目录下的每个 .ts 文件都应默认导出一个 Algorithm 或数组。通用工具放到 `src/core/`，避免被目录扫描器当成算法。新增算法会排在当前分类的末尾，可在 catalog.ts 调整 order。用 Lesson 的 `keywords` 收录同义词或缩写，例如「网络流」和「EK」。

1. **讲清楚问题。** 指定唯一稳定的小写 id、名称、难度、复杂度、推导和一个能改变关键步骤的实验。测验的 correct 从 0 开始，并需解释理由。伪代码行号从 1 开始。
2. **约束输入。** InputSpec 提供示例、随机生成器、输入提示和解析函数。解析前限制规模，用清晰的中文错误消息拒绝不合法数据。复用同一份输入对象的算法可在切换时保留数据。用 `presets` 增加命名示例，每项提供 `label` 和 `data`。载入图示例使用默认起终点。
3. **记录步骤。** 运行函数接收已校验的值，返回 `{ steps, answer }`。每个步骤写明 title、note、line、scene 和 table。用【】突出关键数字。先记录初始状态，再记录每个值得解释的判断或更新，最后写明结论。
4. **确保能回退。** 每帧复制仍要修改的数组。矩阵需要逐行复制。可以共享只读数据。计算逻辑中不使用 DOM、动画定时器或随机数，随机性只在生成输入时引入。
5. **添加测试。** 已有输入应给出已知答案。覆盖极端值、相等值或不可达等边界情况，并确认回放到前一帧不会读取已被修改的数据。若新增绘图类型，在 Scene 联合类型、SceneView 和 Legend 中一同补齐渲染及图例。

[图与几何测试](tests/new-lessons.test.ts) 展示了几种独立核对方法。用 Floyd–Warshall 检查起点可达的负环与最短距离，穷举小图的割验证最大流，并在每一步检查容量和流量守恒。几何判定需覆盖交换端点、共线分离、端点接触和退化线段。若添加新的交互控件，同时扩充 [交互测试](tests/interaction.test.tsx)。

## 提交前检查

```sh
npm run format
npm run check
npm run preview
```

在预览页按以下顺序走一遍，尤其要检查快速连续操作。

- 从首页开始播放，随机生成数据，再切换分类。只能剩一张画布、一条时间轴和一个步骤面板。
- 用方向键、拖动和 Home / End 走到同一步，核对变量、图例、伪代码和讲解。暂停或切换之后，不应再收到上一个算法的计时更新。
- 提交非法输入后应保留编辑框，取消后不改变演示。用合法输入重新提交后从第 1 步开始。
- 复制一个自定义步骤链接，在新标签页打开。切换算法后再使用浏览器后退，核对数据和步号。
- 在增广路上切换流量图与残量图，步号应不变。区分一条反向边的可退容量与整条路径实际增广的量。交换源汇点后，从零流重新开始。
- 拖动几何点到另一条线段上，检查交集、坐标和解释同步更新。后退一次应恢复拖动前的输入。点聚焦时，方向键只移动该点。
- 检查窄屏、深色主题、放大画布及专注模式。确认缩放、布局恢复与回退不会改变计算结果。

从自己的分支提交 Pull Request，注明教学目标、测试数据和可复现步骤。CI 只会在主分支完成测试和生产构建后部署。
