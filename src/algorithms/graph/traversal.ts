import { defineAlgorithm, letter, type Step } from '../../core/model'
import { adjacency, graphSpec } from '../../core/graph'

const traversal = (bfs: boolean) =>
  defineAlgorithm(
    {
      id: bfs ? 'bfs' : 'dfs',
      category: 'graph',
      title: bfs ? '广度优先搜索' : '深度优先搜索',
      english: bfs ? 'Breadth-First Search · BFS' : 'Depth-First Search · DFS',
      difficulty: '入门',
      time: 'O(V + E)',
      space: 'O(V + E)',
      summary: bfs
        ? '从起点开始，先访问一跳之内的邻居，再访问两跳之内的顶点。这里忽略边权，只考虑边数。'
        : '沿着一条路尽可能向前走，遇到末端就退回上一个岔路口。这次搜索只遍历起点所在的连通分量。',
      insight: bfs
        ? '队列保持先来先服务的顺序。第 k 层顶点都在第 k + 1 层之前出队，因此第一次发现一个顶点时，到达它的边数最少。'
        : '递归调用栈会保留沿途的每个岔路口。返回上一层时，从还没检查过的邻居继续搜索，就能避免遗漏。',
      experiment: bfs
        ? '将 A–B 的权重改成 99，观察访问次序。再换到 Dijkstra 算法，用同一组边比较结果。'
        : '加入一条 A–G 的边。为什么 G 仍然可能很晚才被发现？这里按字母顺序选择邻居。',
      quiz: bfs
        ? {
            question: '想让第一次发现的路径总是拥有最少的边，应该用哪种结构？',
            choices: ['先进先出的队列', '后进先出的栈', '按字母排序的集合'],
            correct: 0,
            why: '队列保证先发现的一层全部被处理后，才轮到下一层。这保证了边数最少，但带权距离可能更大。',
          }
        : {
            question: '在递归前给顶点做访问标记，能避免什么问题？',
            choices: ['搜索不相连的顶点', '沿环不断回到同一顶点', '遍历顺序受到起点影响'],
            correct: 1,
            why: '图中可能存在环。遇到已经标记的顶点就跳过，保证每个顶点至多被递归访问一次。',
          },
      code: bfs
        ? `queue = [start]
seen = {start}
while queue:
    u = queue.pop_front()
    visit(u)
    for v in neighbors(u):
        if v not in seen:
            seen.add(v)
            queue.push_back(v)
return order`
        : `def dfs(u):
    seen.add(u)
    visit(u)
    for v in neighbors(u):
        if v not in seen:
            dfs(v)
    return

dfs(start)
return order`,
    },
    graphSpec,
    (g) => {
      const adj = adjacency(g),
        steps: Step[] = [],
        order: number[] = [],
        list: number[] = [],
        links: number[] = []
      const seen = new Set<number>()
      function add(line: number, title: string, note: string, current?: number, focus?: number) {
        steps.push({
          title,
          note,
          line,
          scene: {
            ...g,
            kind: 'graph',
            mode: 'traversal',
            current,
            settled: [...order],
            links: [...links],
            focus,
            frontier: [...list],
          },
          table: [
            [bfs ? '队列' : '调用栈', ...(list.length ? list.map(letter) : ['空'])],
            ['访问序列', ...(order.length ? order.map(letter) : ['–'])],
          ],
        })
      }
      if (bfs) {
        seen.add(g.start)
        list.push(g.start)
        add(
          2,
          '起点入队',
          `将 【${letter(g.start)}】 标记为已发现，放入队尾。此处按字母顺序检查邻居，忽略边权。`,
        )
        while (list.length) {
          const u = list.shift()!
          order.push(u)
          add(
            5,
            `访问顶点 ${letter(u)}`,
            '取出队首顶点。现在依次检查它的邻居，把新发现的顶点放到队尾。',
            u,
          )
          for (const [v, , id] of adj[u])
            if (!seen.has(v)) {
              seen.add(v)
              list.push(v)
              links.push(id)
              add(
                9,
                `${letter(v)} 加入队尾`,
                `沿边 ${letter(u)}–${letter(v)} 首次发现 【${letter(v)}】。入队时就做标记，避免重复加入。`,
                u,
                id,
              )
            }
        }
      } else {
        function dfs(u: number, edge?: number) {
          seen.add(u)
          list.push(u)
          order.push(u)
          add(
            3,
            `深入顶点 ${letter(u)}`,
            `访问 【${letter(u)}】 并记录它。向下寻找第一个还没访问过的邻居。`,
            u,
            edge,
          )
          for (const [v, , id] of adj[u])
            if (!seen.has(v)) {
              links.push(id)
              dfs(v, id)
            }
          list.pop()
          add(
            7,
            '回溯',
            `【${letter(u)}】 的邻居都已访问，${list.length ? '回到 ' + letter(list.at(-1)!) + ' 继续检查。' : '递归栈已清空。'}`,
            list.at(-1),
          )
        }
        add(9, '从起点出发', `从 【${letter(g.start)}】 开始深度优先搜索，按字母顺序选择邻居。`)
        dfs(g.start)
      }
      add(
        10,
        '遍历完成',
        `从起点共能到达 【${seen.size}】 个顶点，访问顺序为 ${order.map(letter).join(' → ')}。`,
      )
      return { steps, answer: order }
    },
  )
export default [traversal(true), traversal(false)]
