import { chemicalFlowLabel } from "./flowLabels"
import { normalizedFlow } from "./resultFormatting"

export type FilterableFlow = { name: string; type: string }
export type ClassificationSource = { flow_name: string; categories: string[] }

export const UNCLASSIFIED = "Unclassified"
const SEPARATOR = " › "
const COMPARTMENTS = /^(air|water|soil|ground|ocean|sea water|fresh water|surface water|groundwater|natural resource|land|biotic|in ground|in air|in water)\b/i

const baseName = (name: string) => name.split("|")[0].trim()
const subscriptDigits = (value: string) => value.replace(/[₀-₉]/g, (digit) => String(digit.charCodeAt(0) - 0x2080)).replaceAll("ₓ", "x")

/**
 * Work out a flow's classification (its compartment path, such as
 * "air › urban air close to ground"). Pipe-separated names carry it directly;
 * otherwise use the categories the contribution graphs report for the flow,
 * and finally a trailing ", air"-style compartment in the name itself.
 */
export function flowClassification(name: string, sources: ClassificationSource[]) {
  const pipeParts = name.split("|").slice(1).map((part) => part.trim()).filter(Boolean)
  if (pipeParts.length) return pipeParts.join(SEPARATOR)
  const full = normalizedFlow(baseName(name))
  const comma = name.lastIndexOf(",")
  const head = comma > 0 ? normalizedFlow(name.slice(0, comma)) : full
  const tail = comma > 0 ? name.slice(comma + 1).trim() : ""
  const match = sources.find((source) => source.categories.length && normalizedFlow(baseName(source.flow_name)) === full)
    ?? (tail && COMPARTMENTS.test(tail) ? sources.find((source) => source.categories.length && normalizedFlow(baseName(source.flow_name)) === head) : undefined)
  if (match) return match.categories.join(SEPARATOR)
  if (tail && COMPARTMENTS.test(tail)) return tail.toLowerCase()
  return UNCLASSIFIED
}

export type InventoryFilter = { query: string; type: string; classification: string }
export const EMPTY_FILTER: InventoryFilter = { query: "", type: "", classification: "" }
export const isFilterActive = (filter: InventoryFilter) => Boolean(filter.query.trim() || filter.type || filter.classification)

/**
 * A classification filter matches the chosen path and anything beneath it, so
 * picking "air" keeps "air › urban air close to ground" too.
 */
const classificationMatches = (value: string, wanted: string) => !wanted || value === wanted || value.startsWith(`${wanted}${SEPARATOR}`)

export function matchesInventoryFilter(flow: FilterableFlow & { classification: string }, filter: InventoryFilter) {
  if (filter.type && flow.type !== filter.type) return false
  if (!classificationMatches(flow.classification, filter.classification)) return false
  const terms = normalizedFlow(filter.query).split(" ").filter(Boolean)
  if (!terms.length) return true
  const haystack = normalizedFlow([flow.name, subscriptDigits(chemicalFlowLabel(baseName(flow.name))), flow.type, flow.classification].join(" "))
  return terms.every((term) => haystack.includes(term))
}

/** Every classification path and its ancestors, with how many flows fall under each. */
export function classificationOptions(classifications: string[]) {
  const counts = new Map<string, number>()
  classifications.forEach((value) => {
    const parts = value.split(SEPARATOR)
    parts.forEach((_, index) => {
      const path = parts.slice(0, index + 1).join(SEPARATOR)
      counts.set(path, (counts.get(path) ?? 0) + 1)
    })
  })
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count, depth: value.split(SEPARATOR).length - 1 }))
    .sort((left, right) => Number(left.value === UNCLASSIFIED) - Number(right.value === UNCLASSIFIED) || left.value.localeCompare(right.value))
}

export function typeOptions(flows: FilterableFlow[]) {
  const counts = new Map<string, number>()
  flows.forEach((flow) => counts.set(flow.type, (counts.get(flow.type) ?? 0) + 1))
  return [...counts.entries()].map(([value, count]) => ({ value, count })).sort((left, right) => left.value.localeCompare(right.value))
}
