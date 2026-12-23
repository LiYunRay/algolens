// One-based lengths and matrix indices match the labels in the two lessons.
export type RodScene = {
  kind: 'rod'
  prices: number[]
  best: (number | null)[]
  first: (number | null)[]
  length: number
  candidate?: number
  pieces: number[]
  stage: 'start' | 'compare' | 'settled' | 'trace' | 'result'
}

export type MatrixScene = {
  kind: 'matrix'
  dimensions: number[]
  costs: (number | null)[][]
  i: number
  j: number
  k?: number
  split?: number
  order: string
  stage: 'start' | 'compare' | 'settled' | 'trace' | 'result'
}

export type CuttingScene = RodScene | MatrixScene
