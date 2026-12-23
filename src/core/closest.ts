import type { Point } from './model'

// Pairs refer to original input IDs. A subproblem is a half-open range
// of the x-sorted IDs; ties in x may legitimately straddle the partition.
export type Candidate = { ids: [number, number]; squared: number }
export type ClosestScene = {
  kind: 'closest'
  points: Point[]
  order: number[]
  lo: number
  hi: number
  mid?: number
  band?: { x: number; radius: number; ids: number[] }
  best?: Candidate
  probe?: Candidate
  pruned?: [number, number]
  comparisons: number
  depth: number
}
