import type { ReactNode } from 'react'
import type { Values } from '../core/model'

export type Choice = { label: string; feedback: string }
export type Question = { prompt: string; choices: Choice[]; correct: number }

export type Strategy = {
  name: string // short name such as 'Dijkstra'
  result: string // prominent number + unit, e.g. '6 分钟'
  detail: string // one short line of evidence
  replay?: { id: string; values: Values; index: number } // actual 0-based player frame
}

export type Experiment = {
  prediction: Question // calculated for current value
  strategies: [Strategy, Strategy]
  insight: string // explain the current result and the boundary, 60-95 Chinese characters
  diagram: (selected: 0 | 1 | null) => ReactNode // responsive SVG, viewBox="0 0 640 284", role=img, aria-label
}

export type Problem = {
  id: string // same as filename
  title: string // main problem question
  short: string // context, 4-6 characters e.g. '通勤选路'
  context: string // specify scenario, objective and constraints. 45-85 Chinese characters
  explore: string // a concrete follow-up experiment
  parameter: { label: string; min: number; max: number; initial: number; unit: string }
  presets: { label: string; value: number }[] // 3 short, non-spoiling labels (including initial)
  run: (value: number) => Experiment
  transfer: Question & { diagram: () => ReactNode } // a different context or data. Independent of slider. 3 choices, one correct
}
