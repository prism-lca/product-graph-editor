import { describe, expect, it } from "vitest"
import { classificationOptions, flowClassification, isFilterActive, matchesInventoryFilter, typeOptions, UNCLASSIFIED, EMPTY_FILTER } from "../../src/lib/inventoryFilters"

describe("flowClassification", () => {
  it("reads pipe-separated compartments from the flow name", () => {
    expect(flowClassification("Carbon dioxide, fossil|air|urban air close to ground", [])).toBe("air › urban air close to ground")
  })

  it("uses contribution-graph categories for a matching flow", () => {
    expect(flowClassification("Methane", [{ flow_name: "Methane", categories: ["air", "low population density"] }])).toBe("air › low population density")
  })

  it("matches categories when the name carries a trailing compartment", () => {
    expect(flowClassification("Carbon dioxide, air", [{ flow_name: "Carbon dioxide", categories: ["air"] }])).toBe("air")
  })

  it("does not strip a qualifier that is not a compartment", () => {
    expect(flowClassification("Carbon dioxide, fossil", [{ flow_name: "Carbon dioxide", categories: ["air"] }])).toBe(UNCLASSIFIED)
  })

  it("falls back to the trailing compartment, then to Unclassified", () => {
    expect(flowClassification("Nitrogen oxides, air", [])).toBe("air")
    expect(flowClassification("Raw fiber material", [])).toBe(UNCLASSIFIED)
  })
})

describe("matchesInventoryFilter", () => {
  const co2 = { name: "Carbon dioxide, fossil", type: "emission", classification: "air › urban air close to ground" }
  const water = { name: "Water", type: "resource", classification: "water › surface water" }

  it("searches name, chemical symbol, type and classification", () => {
    expect(matchesInventoryFilter(co2, { ...EMPTY_FILTER, query: "dioxide" })).toBe(true)
    expect(matchesInventoryFilter(co2, { ...EMPTY_FILTER, query: "CO2" })).toBe(true)
    expect(matchesInventoryFilter(co2, { ...EMPTY_FILTER, query: "urban fossil" })).toBe(true)
    expect(matchesInventoryFilter(water, { ...EMPTY_FILTER, query: "urban" })).toBe(false)
  })

  it("filters by type and by classification including sub-classifications", () => {
    expect(matchesInventoryFilter(co2, { ...EMPTY_FILTER, type: "resource" })).toBe(false)
    expect(matchesInventoryFilter(co2, { ...EMPTY_FILTER, classification: "air" })).toBe(true)
    expect(matchesInventoryFilter(co2, { ...EMPTY_FILTER, classification: "ai" })).toBe(false)
    expect(matchesInventoryFilter(water, { ...EMPTY_FILTER, classification: "water › surface water" })).toBe(true)
  })

  it("reports whether any filter is set", () => {
    expect(isFilterActive(EMPTY_FILTER)).toBe(false)
    expect(isFilterActive({ ...EMPTY_FILTER, query: "  " })).toBe(false)
    expect(isFilterActive({ ...EMPTY_FILTER, type: "emission" })).toBe(true)
  })
})

describe("options", () => {
  it("lists classification paths with their parents and counts, Unclassified last", () => {
    expect(classificationOptions(["air › urban", "air", UNCLASSIFIED, "water"])).toEqual([
      { value: "air", count: 2, depth: 0 },
      { value: "air › urban", count: 1, depth: 1 },
      { value: "water", count: 1, depth: 0 },
      { value: UNCLASSIFIED, count: 1, depth: 0 },
    ])
  })

  it("counts flow types", () => {
    expect(typeOptions([{ name: "a", type: "emission" }, { name: "b", type: "resource" }, { name: "c", type: "emission" }])).toEqual([
      { value: "emission", count: 2 },
      { value: "resource", count: 1 },
    ])
  })
})
