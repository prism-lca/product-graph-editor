export type SummaryFlow = { name: string; amount: number; unit: string; type: string }

export type SummarySlice = { key: string; label: string; fullName: string; amount: number; share: number; slot: number }

const MAX_SLICES = 5

export const summaryFlowLabel = (name: string) => name.split("|")[0].trim()

/**
 * Pick the unit shared by the most flows (ties prefer kg, then the larger
 * total) so every slice in one pie measures the same quantity.
 */
export function buildFlowSummary(flows: SummaryFlow[]) {
  const positive = flows.filter((flow) => Number.isFinite(flow.amount) && flow.amount > 0)
  const byUnit = new Map<string, SummaryFlow[]>()
  positive.forEach((flow) => byUnit.set(flow.unit, [...(byUnit.get(flow.unit) ?? []), flow]))
  const groups = [...byUnit.entries()].map(([unit, rows]) => ({ unit, rows, total: rows.reduce((sum, row) => sum + row.amount, 0) }))
  groups.sort((left, right) => right.rows.length - left.rows.length
    || Number(right.unit === "kg") - Number(left.unit === "kg")
    || right.total - left.total)
  const primary = groups[0]
  if (!primary) return { unit: "", total: 0, slices: [] as SummarySlice[], excluded: [] as { unit: string; count: number }[] }
  const sorted = [...primary.rows].sort((left, right) => right.amount - left.amount)
  const top = sorted.length > MAX_SLICES ? sorted.slice(0, MAX_SLICES - 1) : sorted
  const rest = sorted.slice(top.length)
  const slices: SummarySlice[] = top.map((flow, index) => ({
    key: flow.name,
    label: summaryFlowLabel(flow.name),
    fullName: flow.name,
    amount: flow.amount,
    share: flow.amount / primary.total,
    slot: index + 1,
  }))
  if (rest.length) {
    const amount = rest.reduce((sum, row) => sum + row.amount, 0)
    slices.push({ key: "__other__", label: `Other (${rest.length})`, fullName: rest.map((row) => summaryFlowLabel(row.name)).join(", "), amount, share: amount / primary.total, slot: 0 })
  }
  return {
    unit: primary.unit,
    total: primary.total,
    slices,
    excluded: groups.slice(1).map((group) => ({ unit: group.unit, count: group.rows.length })),
  }
}
