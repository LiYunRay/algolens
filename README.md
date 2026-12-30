# AlgoLens 算法实验室

[打开网站](https://liyunray.github.io/algolens/) · [贡献指南](CONTRIBUTING.md) · [报告问题](https://github.com/LiYunRay/algolens/issues/new/choose) · [检查与部署](https://github.com/LiYunRay/algolens/actions/workflows/pages.yml)

每一步都对应一张图、一段中文解释、一份变量表和一行高亮伪代码。先预测下一步，再单步验证。修改输入后，可以把同一组数据交给另一种算法，比较它们为什么做出不同的选择。

## 在同一批输入上比较算法

打开[问题实验室](https://liyunray.github.io/algolens/#/problems/bench)，先看每种分布的 10 份样本均值，再点一行查看每份输入和各算法的操作次数。橙点标出能推翻“平均最省就每次都最省”的样本。点「回放」可带着原始输入进入课程。分享实验时，批次、规模、指标、样本和混合比例一起保留。

| 情境 | 改变什么 | 值得验证的问题 |
| --- | --- | --- |
| [订单排序](https://liyunray.github.io/algolens/#/problems/bench?study=sorting&pct=50) | 随机乱序、近乎有序、升序、逆序、重复值 | 乱序任务从 50% 增到 60%，比较最少的算法会变吗？换成写入次数呢？ |
| [最近点对](https://liyunray.github.io/algolens/#/problems/bench?study=points&group=columns) | 散布、聚集、沿街、双列交错 | 同样是 10 个站点，分治合并时需要检查多少对？ |
| [管网供水](https://liyunray.github.io/algolens/#/problems/bench?study=flow&size=4) | 固定拓扑和总容量，重新分配进出水能力 | 从并行直送换成集中供水，Dinic 还能少做几轮搜索？ |

混合实验按两种任务的占比对样本均值加权。所有图表统计实际操作次数，不用于推断机器耗时。点「换一批」可检验同一判断在另一批输入上是否成立。

## 给课堂的四个问题

从「问题实验室」进入「单题练习」。学生先根据图上的条件预测，提交后比较两种策略。改一个参数，观察原结果和新结果的差别，再换到新情境检验自己的判断。教师可以用「分享题目」把当前条件发给全班，链接从预测开始。

| 课堂问题 | 只改变一个条件 | 重点 |
| --- | --- | --- |
| [少走几站，就能更快到达吗？](https://liyunray.github.io/algolens/#/problems/routes?v=9) | 直达用时 | BFS 和 Dijkstra 各自在优化什么 |
| [单价最高的切法，真的最赚钱吗？](https://liyunray.github.io/algolens/#/problems/cutting?v=7) | 3 米段报价 | 贪心何时忽略了余料，动态规划怎样考虑余料 |
| [中间亏一天，还值得连续出摊吗？](https://liyunray.github.io/algolens/#/problems/market?v=3) | 第 3 天的亏损 | 分治与动态规划如何处理连续性和并列最优 |
| [加宽一条管道，流量就会增加吗？](https://liyunray.github.io/algolens/#/problems/pipes?v=3) | 水源一条出边的容量 | 最大流的上界与分层图的作用 |

[课堂活动与参考答案](docs/problem-lab.md) 中提供操作顺序、追问和结论成立的条件。新题答对后会单独记录在当前浏览器，不改变算法小测验的学习进度。

## 从一个问题开始

**经过的边最少，路线就最短吗？** 打开 [Dijkstra](https://liyunray.github.io/algolens/#/dijkstra)，在「自定义数据」中输入下列三条边。保持 A 为起点、C 为终点。

```text
A B 1
B C 1
A C 9
```

按 End 查看结果。Dijkstra 经过 B，总权重为 2。点击图论算法，换成广度优先搜索，同一张图会保留。广度优先搜索第一次发现 C 时走的是 A–C，它只需要一条边。试着把 A–C 的权重改为 1，预测哪一种算法的选择会变化。

## 再做三个实验

- **出过队的顶点还要再入队吗？** 打开 [SPFA](https://liyunray.github.io/algolens/#/spfa)，跟踪 B 两次出队时的距离。在「自定义数据」载入「可达负环」，观察标红的环，再把起点改成 D。
- **撤回流量为什么能让总流量变大？** 打开 [Edmonds-Karp 第 11 步](https://liyunray.github.io/algolens/#/edmonds-karp?step=11)，切换到「残量图」。D → B 最多能退回 2，但整条路的瓶颈是 1。前进两步，确认总流量从 3 增至 4。切换到 Dinic，比较到达相同最大流需要几轮 BFS。
- **四个叉积全是零，线段一定相交吗？** 打开 [线段相交判定](https://liyunray.github.io/algolens/#/segment-intersection)，分别选「共线重叠」和「共线分离」，按 End 查看交集。再拖动端点，试着让它们只接触一个点。

## 从《算法导论》的经典问题入手

- **左右两边的最大和都是 4，合起来能超过 4 吗？** 打开 [最大子数组第 77 步](https://liyunray.github.io/algolens/#/max-subarray?step=77)，检查紧贴中点的左后缀与右前缀。按一次右方向键验证猜想。点击「切到动态规划」，输入会保留。观察同一个区间如何在从左到右的一次扫描中出现。
- **总是先切每单位售价最高的那段，会损失多少？** 在 [钢条切割](https://liyunray.github.io/algolens/#/rod-cutting) 中选「贪心失手」。整根长 4，先切长 3 的一段，再卖掉剩下的 1，只能得到 9。试着在答案揭晓前找出能卖 10 的切法。
- **矩阵次序不变，只移动括号能省多少次乘法？** 在 [矩阵链乘法](https://liyunray.github.io/algolens/#/matrix-chain) 中选「三矩阵对比」。比较先算左侧与先算右侧时中间矩阵的形状，再看两种方案各需多少次标量乘法。

## 算法目录

| 主题 | 可交互的例子 |
| --- | --- |
| 排序算法 | [冒泡](https://liyunray.github.io/algolens/#/bubble-sort)、[选择](https://liyunray.github.io/algolens/#/selection-sort)、[插入](https://liyunray.github.io/algolens/#/insertion-sort)、[归并](https://liyunray.github.io/algolens/#/merge-sort)、[快速排序](https://liyunray.github.io/algolens/#/quick-sort) |
| 动态规划 | [最长递增子序列](https://liyunray.github.io/algolens/#/lis)、[最长公共子序列](https://liyunray.github.io/algolens/#/lcs)、[0/1 背包](https://liyunray.github.io/algolens/#/knapsack)、[最大子数组](https://liyunray.github.io/algolens/#/kadane)、[钢条切割](https://liyunray.github.io/algolens/#/rod-cutting)、[矩阵链乘法](https://liyunray.github.io/algolens/#/matrix-chain)、[编辑距离](https://liyunray.github.io/algolens/#/edit-distance) |
| 分治算法 | [最大子数组](https://liyunray.github.io/algolens/#/max-subarray)、[逆序对计数](https://liyunray.github.io/algolens/#/inversions)、[第 k 小元素](https://liyunray.github.io/algolens/#/quickselect)、[平面最近点对](https://liyunray.github.io/algolens/#/closest-pair) |
| 傅里叶变换 | [DFT](https://liyunray.github.io/algolens/#/dft)、[基 2 FFT](https://liyunray.github.io/algolens/#/fft)、[FFT 多项式乘法](https://liyunray.github.io/algolens/#/convolution) |
| 图论算法 | [BFS](https://liyunray.github.io/algolens/#/bfs)、[DFS](https://liyunray.github.io/algolens/#/dfs)、[Dijkstra](https://liyunray.github.io/algolens/#/dijkstra)、[SPFA](https://liyunray.github.io/algolens/#/spfa)、[Kruskal](https://liyunray.github.io/algolens/#/kruskal) |
| 网络流 | [Edmonds-Karp 最大流](https://liyunray.github.io/algolens/#/edmonds-karp)、[Dinic 最大流](https://liyunray.github.io/algolens/#/dinic) |
| 几何判定 | [三点共线](https://liyunray.github.io/algolens/#/collinear)、[点在线段上](https://liyunray.github.io/algolens/#/point-on-segment)、[线段相交](https://liyunray.github.io/algolens/#/segment-intersection) |
| 凸包 | [Andrew 单调链](https://liyunray.github.io/algolens/#/andrew)、[Jarvis 礼品包装法](https://liyunray.github.io/algolens/#/jarvis) |

## 如何使用

- 点击分类或当前算法标题选择算法。按 `/` 搜索，可用 BFS、LCS、FFT 等缩写。搜索「算法导论」或 CLRS 可以找到上面实验涉及的算法和相关练习。
- 最大子数组支持点击动态规划表中已填完的列、递归树中已返回的节点。编辑距离支持点击表格中已算出的非空前缀组合。也可用 Tab 聚焦后按回车，回看当时的判断。
- 按空格播放或暂停，按左右方向键单步回放。拖动进度条可以定位到任意一步，Home 和 End 分别跳到开头和末尾。
- 拖动图的顶点只会改变布局。画布放大后可滚动查看局部，按 F 进入专注模式，按 Esc 退出。
- 在几何判定中，拖动端点或坐标标签会修改输入，实时显示末步结论。也可以用 Tab 聚焦某个点，用方向键按整数步长微调，按 Esc 取消选中。点重合时可分别拖动各自的标签。按 Home 可重看推导。
- 「算法原理」提供推导、复杂度和可动手验证的问题。「学习路径」记录已答对的小测验。
- 「分享」复制当前算法、输入、图的起终点与步号。例如 [Dijkstra 第 15 步](https://liyunray.github.io/algolens/#/dijkstra?step=15)。分享会带上几何判定的坐标。图论顶点布局、流量图与残量图的切换、缩放比例和主题只影响本地显示。
- 数据在浏览器内计算。自定义数据会出现在地址的 # 片段和分享链接中，请勿输入私人信息。学习记录和主题保存在本浏览器中，清除站点数据会重置它们。

## 本地开发

使用 Node.js 24 和 npm。在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

`npm test` 运行算法与界面测试。`npm run check` 还会做类型检查并生成生产构建。`npm run preview` 可在构建后预览静态站点。首次运行浏览器测试前执行 `npx playwright install chromium`，在生产构建完成后执行 `npm run test:browser`。

项目使用 TypeScript、React 和 SVG。构建产物在 `dist/`，无需服务端、数据库、密钥或第三方在线字体。采用相对资源路径和散列路由，以便部署在子目录下。

## 维护与扩展

从 [可运行的最小示例](examples/running-max.ts) 开始。新模块默认导出算法定义后，会被自动加入算法选择器、搜索和学习路径。详见 [贡献指南](CONTRIBUTING.md)。

[GitHub Actions 工作流](.github/workflows/pages.yml) 会检查发往 main 的 Pull Request。main 更新且检查通过后，自动将静态站点发布到 GitHub Pages。Fork 后可在仓库 Settings → Pages 中选择 GitHub Actions，按需调整站点与源码地址。

算法复杂度指普通实现，不包含保存和显示历史步骤的开销。为了能逐步回退，演示使用小规模输入。编辑器列出各模块的具体范围。

- 图论最多 8 个顶点、16 条边。原有遍历、Dijkstra 和 Kruskal 使用非负权无向简单图。SPFA 使用有向图，允许 −99 到 99 的整数边权，发现起点可达的负环即停止。
- 最大流的每一行表示一条有向边，容量为 0 到 99 的整数。允许双向边，不支持自环或同方向重边。源点与汇点必须不同。
- 三种几何判定使用 −100 到 100 的整数坐标，允许点重合。判定采用整数叉积和区间检查，交点坐标显示至多两位小数。
- 钢条切割最多输入 10 个售价。矩阵链最多含 6 个矩阵。编辑距离每行最多 8 个字符，用 `∅` 表示空串。
- 两种最大子数组、逆序对和第 k 小元素最多输入 12 个整数。数组下标从 0 开始，排名 k 从 1 开始。最近点对支持 2 至 14 个点，允许重合。
- FFT 使用 2、4 或 8 个实数样本。

## 许可

本项目使用 [MIT 许可证](LICENSE)。随站点分发的字体、图标和运行时依赖保留各自的[许可声明](public/third-party-notices.txt)。
