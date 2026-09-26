import { test, expect } from "@playwright/test";
for (const width of [320, 390, 768, 1280]) {
  test(`expense date filters align at ${width}px with and without clear filters`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue as guest" }).click();
    await page.goto("/expenses");
    const from = page.getByLabel("From date"),
      to = page.getByLabel("To date");
    for (const filtered of [false, true]) {
      if (filtered) {
        await from.fill("2026-09-01");
        await to.fill("2026-09-30");
        await expect(
          page.getByRole("button", { name: "Clear filters" }),
        ).toBeVisible();
      }
      await expect(from).toBeVisible();
      await expect(to).toBeVisible();
      const a = (await from.boundingBox())!,
        b = (await to.boundingBox())!;
      expect(Math.abs(a.y - b.y)).toBeLessThan(1);
      expect(Math.abs(a.width - b.width)).toBeLessThan(1);
      expect(a.height).toBe(b.height);
      expect(a.height).toBeGreaterThanOrEqual(44);
      expect(b.x - a.x - a.width).toBeGreaterThanOrEqual(11);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await page.screenshot({ path: `test-results/date-filters-${width}.png` });
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(from).toHaveValue("");
    await expect(to).toHaveValue("");
  });
}
