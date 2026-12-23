// Each number is identified by its input position, even when values tie.
export type InversionScene = {
  kind: 'inversions'
  values: number[]
  source: number[]
  target: number[]
  phase: 'split' | 'merge' | 'result' | 'single'
  lo: number
  mid: number
  hi: number
  written: number
  picked?: number
  crossed: number[]
  count: number
}

export type SelectionScene = {
  kind: 'selection'
  values: number[]
  k: number
  rank: number
  round: number
  active: number[]
  pivot: number
  groups: [number[], number[], number[]]
  examining?: number
  keep?: number
}
export type OrderScene = InversionScene | SelectionScene
