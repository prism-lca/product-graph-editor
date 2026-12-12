# Inventory Executive Summary — Testing Handoff

**Branch:** `faith-3-dec-2026`
**Date:** 2026-12-04
**Status:** Feature complete and works in the running app. The browser suites (visual and responsive) have not been run; they are handed to the testing team.

---

## What changed

The **Inventory** results page (Results → Inventory) now opens with an **Executive summary** section, placed above the existing Inputs, Outputs, and Total requirements tables. The tables themselves are unchanged.

The summary contains two cards, **Inputs** and **Outputs**. Each card has:

- **A donut (pie) chart** of the largest flows. It shows up to 5 slices: the top 4 flows plus an **"Other (n)"** slice when there are more than 5 flows. With 5 or fewer flows, every flow gets its own slice.
- **A legend list** next to the chart showing each flow's name, percentage share, and amount.
- **Hover/focus highlighting.** Hovering a slice or legend row, or tabbing to a legend row, dims the other slices. The chart's center then shows that flow's percentage and amount; otherwise the center shows the total.
- **A unit note.** A pie can only compare like with like, so each chart includes only the flows in the most common unit (for example, kilogram). Flows in other units are left out of the chart and named in a note: *"Not charted (different units): 1 in m3. See the table below."* Those flows still appear in the tables.
- **An empty state.** If no flows have a positive amount, the card shows *"No inputs with a positive amount were returned."* instead of a chart.

Flow names are shortened to the text before any `|`. For example, `Water, river | natural resource` is shown as `Water, river`. Hovering a legend row shows the full name.

## How to see it

1. Start the app (`./start_server.sh`) and sign in.
2. Open a model, such as the **Jacket** template. The LCA calculates automatically; Results → Inventory stays disabled until it finishes.
3. Go to **Results → Inventory**.

> **Note:** The Jacket template has **no resource inputs**, so its Inputs card shows the empty state. To see both charts populated, use a model with resource inputs, such as one of the *(bafu-linked)* templates.

---

## Expected test impact

| Suite | Expected result | Why |
|---|---|---|
| `npm run build` | ✅ Passes | Verified |
| `npm run lint` | ✅ Passes | Verified |
| `npm run test:unit` | ✅ **121 passed** (was 117) | 4 new tests in `tests/unit/inventorySummary.test.ts` |
| `npm run test:visual` | ⚠️ **Likely 2 failures** | `dark-inventory.png` and `light-inventory.png` in `tests/visual/__screenshots__/` now include the summary at the top. Review the diffs visually before updating the reference images. |
| `npm run test:responsive` | Not run; expected to pass | Overflow was checked by hand at all three viewports (below). `inventory.responsive.spec.ts` loops over `.inventory-view details`; the summary is a `<section>`, not a `<details>`, so it isn't caught by that loop. |

### Hand-checked so far

Checked against mock data at 375×812, 768×1024, and 1440×900, in both dark and light themes:

- No page-level horizontal overflow at any width (`documentWidth == viewportWidth`)
- Cards sit side by side on desktop and stack on tablet and phone
- Hover highlighting works

The page was also checked against the **real calculation server** using the Jacket template on desktop.

---

## Suggested test checklist

- [ ] Summary renders above the Inputs table on Results → Inventory
- [ ] Percentages in each legend add up to about 100%
- [ ] More than 5 flows in one unit → 4 named slices plus "Other (n)"
- [ ] Mixed units (e.g., kg and m³) → the chart uses the most common unit; the others are listed in the note and still appear in the table
- [ ] Zero inputs (e.g., Jacket) → Inputs card shows the empty state with no errors
- [ ] Hovering a slice or legend row highlights the right flow and updates the center text
- [ ] Tabbing to a legend row also highlights it (keyboard access)
- [ ] Dark and light themes are both readable
- [ ] 375 / 768 / 1440 widths: cards stack or sit side by side correctly, with no horizontal scrolling
- [ ] Long flow names truncate with "…" and show the full name on hover
- [ ] The summary updates after the model is edited and recalculated

## Known limitations

- **Very small slices:** slices under about 0.5% are almost invisible in the chart. Their exact share is always listed in the legend.
- **Unit tie-break:** when two units have the same number of flows, the code prefers the unit `kg`. The real calculation server returns `kilogram`, so in that case the tie falls back to the larger total. This is harmless but worth knowing.
- **Number format:** amounts follow the user's display-number setting, so they may show 6 decimals (e.g., `4.351040`).
- **No hover-only details on touch screens:** the legend already shows every value, so nothing is lost.

---

## Files

| File | Change |
|---|---|
| `src/components/views/InventorySummary.tsx` | **New**: the summary and donut chart component (plain SVG, no new dependencies) |
| `src/lib/inventorySummary.ts` | **New**: `buildFlowSummary()`, which groups flows by unit, ranks them, and builds the "Other" slice |
| `tests/unit/inventorySummary.test.ts` | **New**: 4 unit tests for `buildFlowSummary()` |
| `src/components/views/InventoryView.tsx` | Renders `<InventorySummary>` above the Inputs table |
| `src/index.css` | `.inventory-summary*` styles, with dark-theme defaults and `html[data-theme="light"]` overrides |

The chart colors come from a colorblind-safe palette (checked with a palette validator against the dark surface). In light mode, the legend's names and values carry the meaning, so the chart is never read by color alone.
