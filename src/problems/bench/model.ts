/** Every method receives the very same serialized lesson input for a trial. */
export interface Study {
  id: string
  short: string
  title: string
  context: string
  sizes: number[]
  groups: { id: string; label: string; hint: string }[]
  methods: { id: string; name: string; replay?: boolean }[]
  metrics: { label: string; description: string }[]
  sample: (size: number, group: string, seed: number) => string
  /** Rows follow methods, columns follow metrics. Counts, never elapsed time. */
  measure: (data: string) => { result: string; costs: number[][] }
  discuss: (group: string) => string
}
