import { expect, test } from "@playwright/test"
import { calculate, mockLcaApi, openAnalysisView, pageMetrics } from "./helpers"

test("inventory keeps names beside horizontally scrolling amounts", async ({ page }, testInfo) => {
  await mockLcaApi(page)
  await page.goto("/")
  await page.getByRole("button", { name: "Explore PRISM" }).click()
  await calculate(page)
  await openAnalysisView(page, "Inventory")
  for (const section of await page.locator(".inventory-view details").all()) {
    const wrapper = section.locator(".inventory-table-wrap")
    const row = wrapper.locator("tbody tr:not(.empty-row)").first()
    if (!await row.count()) continue
    await wrapper.scrollIntoViewIfNeeded()
    const name = row.locator("td").first()
    const amount = row.locator("td").nth(2)
    const before = (await name.boundingBox())!
    if (page.viewportSize()!.width <= 620) expect(before.width).toBeLessThanOrEqual(160)
    await wrapper.evaluate((element) => { element.scrollLeft = element.scrollWidth })
    if (page.viewportSize()!.width <= 620) {
      expect(await wrapper.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
      const after = (await name.boundingBox())!
      const value = (await amount.boundingBox())!
      const frame = (await wrapper.boundingBox())!
      expect(after.x).toBeCloseTo(before.x, 0)
      expect(value.x).toBeGreaterThanOrEqual(after.x + after.width - 1)
      expect(value.x + value.width).toBeLessThanOrEqual(frame.x + frame.width + 1)
      await expect(name).toBeVisible()
      await expect(amount).toBeVisible()
    }
    await page.screenshot({ animations: "disabled", path: testInfo.outputPath(`inventory-${(await section.locator("summary").innerText()).replace(/\s+/g, "-")}-scrolled.png`) })
    await wrapper.evaluate((element) => { element.scrollLeft = 0 })
    expect((await name.boundingBox())!.x).toBeCloseTo(before.x, 0)
  }
  expect((await pageMetrics(page)).documentWidth).toBeLessThanOrEqual(page.viewportSize()!.width)
})

test("inventory flows can be searched and filtered by type and classification", async ({ page }, testInfo) => {
  await mockLcaApi(page)
  await page.goto("/")
  await page.getByRole("button", { name: "Explore PRISM" }).click()
  await calculate(page)
  await openAnalysisView(page, "Inventory")
  const view = page.locator(".inventory-view")
  const outputs = view.locator("details").filter({ has: page.locator("summary", { hasText: "Outputs" }) })
  const rows = outputs.locator("tbody tr:not(.empty-row):not(.inventory-flow-child)")
  const total = await rows.count()
  expect(total).toBeGreaterThan(1)

  const search = view.getByRole("searchbox", { name: "Search flows" })
  await search.fill("methane")
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText("Methane")
  await search.fill("CH4")
  await expect(rows).toHaveCount(1)
  await search.press("Escape")
  await expect(search).toHaveValue("")
  await expect(rows).toHaveCount(total)

  await view.getByRole("combobox", { name: "Classification" }).click()
  const picker = page.locator(".inventory-filter-popover")
  await expect(picker).toBeVisible()
  const box = (await picker.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  await picker.getByPlaceholder("Search classifications…").fill("air")
  await page.screenshot({ animations: "disabled", path: testInfo.outputPath("inventory-classification-picker.png") })
  await picker.getByRole("option", { name: /^air/ }).first().click()
  await expect(picker).toBeHidden()
  await expect(view.getByRole("combobox", { name: "Classification" })).toContainText("air")
  for (const row of await rows.all()) await expect(row).toContainText("air")
  await view.getByRole("button", { name: "Clear filters" }).click()

  await view.getByRole("combobox", { name: "Flow type" }).click()
  await page.getByRole("option", { name: /^Resource input/ }).click()
  await expect(rows).toHaveCount(0)
  await expect(outputs.locator(".empty-row")).toContainText("No flows match")
  await expect(view.locator("details").first().locator("tbody tr:not(.empty-row)")).toHaveCount(1)
  await view.getByRole("button", { name: "Clear filters" }).click()
  await expect(rows).toHaveCount(total)
  await page.screenshot({ animations: "disabled", path: testInfo.outputPath("inventory-filter-bar.png") })
  expect((await pageMetrics(page)).documentWidth).toBeLessThanOrEqual(page.viewportSize()!.width)
})
