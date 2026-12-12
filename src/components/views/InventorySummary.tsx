import { useState } from "react"
import { useDisplaySettings } from "@/lib/displaySettings"
import { buildFlowSummary, type SummaryFlow } from "@/lib/inventorySummary"

const RADIUS = 52
const STROKE = 18
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const GAP = 2

function FlowDonut({ title, flows }: { title: string; flows: SummaryFlow[] }) {
  const { formatNumber } = useDisplaySettings()
  const [active, setActive] = useState<string | null>(null)
  const summary = buildFlowSummary(flows)
  const activeSlice = summary.slices.find((slice) => slice.key === active)
  const percent = (share: number) => `${(share * 100).toFixed(share < 0.001 ? 2 : 1)}%`
  let offset = 0

  return <section className="inventory-summary-card" aria-label={`${title} breakdown`}>
    <header>
      <strong>{title}</strong>
      <span>{flows.length} flow{flows.length === 1 ? "" : "s"}{summary.unit ? ` · largest by ${summary.unit}` : ""}</span>
    </header>
    {summary.slices.length ? <div className="inventory-summary-body">
      <svg className="inventory-donut" viewBox="0 0 140 140" role="img" aria-label={`${title} share by ${summary.unit}: ${summary.slices.map((slice) => `${slice.label} ${percent(slice.share)}`).join(", ")}`}>
        <circle className="inventory-donut-track" cx="70" cy="70" r={RADIUS} strokeWidth={STROKE} />
        {summary.slices.map((slice) => {
          const length = slice.share * CIRCUMFERENCE
          const visible = summary.slices.length > 1 ? Math.max(length - GAP, 0.5) : length
          const segment = <circle
            key={slice.key}
            className={`inventory-donut-slice slot-${slice.slot}${active && active !== slice.key ? " is-dimmed" : ""}`}
            cx="70" cy="70" r={RADIUS} strokeWidth={STROKE}
            strokeDasharray={`${visible} ${CIRCUMFERENCE}`}
            strokeDashoffset={-offset}
            transform="rotate(-90 70 70)"
            onMouseEnter={() => setActive(slice.key)}
            onMouseLeave={() => setActive(null)}
          />
          offset += length
          return segment
        })}
        <text x="70" y="66" textAnchor="middle" className="inventory-donut-value">{activeSlice ? percent(activeSlice.share) : formatNumber(summary.total)}</text>
        <text x="70" y="82" textAnchor="middle" className="inventory-donut-caption">{activeSlice ? formatNumber(activeSlice.amount) + ` ${summary.unit}` : `total ${summary.unit}`}</text>
      </svg>
      <ol className="inventory-summary-legend">
        {summary.slices.map((slice) => <li
          key={slice.key}
          tabIndex={0}
          title={slice.fullName}
          className={active === slice.key ? "is-active" : undefined}
          onMouseEnter={() => setActive(slice.key)}
          onMouseLeave={() => setActive(null)}
          onFocus={() => setActive(slice.key)}
          onBlur={() => setActive(null)}
        >
          <span className={`inventory-summary-swatch slot-${slice.slot}`} aria-hidden="true" />
          <span className="inventory-summary-name">{slice.label}</span>
          <span className="inventory-summary-share">{percent(slice.share)}</span>
          <span className="inventory-summary-amount">{formatNumber(slice.amount)} {summary.unit}</span>
        </li>)}
      </ol>
    </div> : <p className="inventory-summary-empty">No {title.toLowerCase()} with a positive amount were returned.</p>}
    {summary.excluded.length ? <p className="inventory-summary-note">Not charted (different units): {summary.excluded.map((group) => `${group.count} in ${group.unit || "no unit"}`).join(", ")}. See the table below.</p> : null}
  </section>
}

export function InventorySummary({ inputs, outputs }: { inputs: SummaryFlow[]; outputs: SummaryFlow[] }) {
  return <section className="inventory-summary" aria-label="Executive summary">
    <div className="inventory-summary-head"><strong>Executive summary</strong><span>Largest inputs and outputs for the functional unit</span></div>
    <div className="inventory-summary-grid">
      <FlowDonut title="Inputs" flows={inputs} />
      <FlowDonut title="Outputs" flows={outputs} />
    </div>
  </section>
}
