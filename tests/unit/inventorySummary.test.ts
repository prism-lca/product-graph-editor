import { describe, expect, it } from "vitest"
import { buildFlowSummary } from "../../src/lib/inventorySummary"

const flow = (name: string, amount: number, unit = "kg") => ({ name, amount, unit, type: "emission" })

describe("buildFlowSummary", () => {
  it("charts the most common unit and folds the tail into Other", () => {
    const summary = buildFlowSummary([
      flow("A", 10), flow("B", 6), flow("C", 3), flow("D", 0.5), flow("E", 0.3), flow("F", 0.2),
      flow("Water", 4, "m3"),
    ])
    expect(summary.unit).toBe("kg")
    expect(summary.total).toBeCloseTo(20)
    expect(summary.slices.map((slice) => slice.label)).toEqual(["A", "B", "C", "D", "Other (2)"])
    expect(summary.slices.at(-1)).toMatchObject({ slot: 0, amount: 0.5 })
    expect(summary.slices.reduce((sum, slice) => sum + slice.share, 0)).toBeCloseTo(1)
    expect(summary.excluded).toEqual([{ unit: "m3", count: 1 }])
  })

  it("keeps exactly five flows without an Other slice", () => {
    const summary = buildFlowSummary(["A", "B", "C", "D", "E"].map((name, index) => flow(name, 5 - index)))
    expect(summary.slices).toHaveLength(5)
    expect(summary.slices.some((slice) => slice.slot === 0)).toBe(false)
  })

  it("ignores zero, negative and non-finite amounts and shortens labels", () => {
    const summary = buildFlowSummary([flow("Carbon dioxide | air", 2), flow("Zero", 0), flow("Neg", -1), flow("NaN", Number.NaN)])
    expect(summary.slices).toHaveLength(1)
    expect(summary.slices[0]).toMatchObject({ label: "Carbon dioxide", share: 1 })
  })

  it("returns an empty summary for no flows", () => {
    expect(buildFlowSummary([])).toMatchObject({ unit: "", total: 0, slices: [], excluded: [] })
  })
})
