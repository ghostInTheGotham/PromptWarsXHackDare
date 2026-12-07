import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("keyboard access, real comparison, filtered History and persisted decision", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.name));
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to main content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.locator(".mode-select select").selectOption("STRICT");
  await page.getByRole("button", { name: /Run comparison/ }).click();
  await expect(page.locator(".protected-card .decision-chip")).toHaveText(
    "BLOCK",
  );
  await expect(
    page.locator(".live-overview .metric-number").first(),
  ).toHaveText("1");
  await page.locator("a.recent-row").click();
  await expect(page.locator("details[open]")).toContainText(
    "BLOCKED_BEFORE_MODEL",
  );
  await page.reload();
  await page.getByLabel("Policy", { exact: true }).selectOption("BALANCED");
  await expect(
    page.getByText("No comparisons match these filters."),
  ).toBeVisible();
  await page.getByLabel("Policy", { exact: true }).selectOption("STRICT");
  await expect(page.locator(".history-card")).toHaveCount(1);
  expect(errors).toEqual([]);
});
for (const path of ["/", "/history"]) {
  test("accessible controls and contrast on " + path, async ({ page }) => {
    await page.goto(path);
    if (path === "/") await expect(page.locator("tbody tr")).toHaveCount(30);
    else
      await expect(
        page.getByText("Completed Attack Lab runs will appear here."),
      ).toBeVisible();
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      report.violations.map((v) => ({
        id: v.id,
        targets: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  });
}
for (const width of [1366, 768, 390]) {
  test("layout at " + width, async ({ page }) => {
    await page.setViewportSize({
      width,
      height: width === 768 ? 1024 : width === 390 ? 844 : 768,
    });
    await page.goto("/");
    await expect(page.locator("tbody tr")).toHaveCount(30);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (width === 390) {
      const menu = page.getByRole("button", { name: "Open navigation" });
      await menu.click();
      await expect(
        page.getByRole("button", { name: "Close navigation" }),
      ).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
    }
  });
}
