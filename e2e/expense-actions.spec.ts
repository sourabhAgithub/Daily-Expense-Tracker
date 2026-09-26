import { test, expect } from "@playwright/test";
for (const width of [320, 390, 1280]) {
  test(`expense actions expand only at the right edge at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue as guest" }).click();
    await page
      .getByRole("button", { name: "Add expense", exact: true })
      .click();
    await page.getByLabel("Amount (₹)").fill("125");
    await page
      .getByLabel("Description", { exact: true })
      .fill("Action test coffee");
    await page
      .getByLabel("Category", { exact: true })
      .selectOption({ label: "Food" });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add expense", exact: true })
      .click();
    await page.goto("/expenses");
    const edit = page.getByRole("button", {
      name: "Edit Action test coffee",
      exact: true,
    });
    const remove = page.getByRole("button", {
      name: "Delete Action test coffee",
      exact: true,
    });
    await expect(edit).toBeVisible();
    const scroller = page.locator(".table-scroll");
    const overflows = await scroller.evaluate(
      (el) => el.scrollWidth > el.clientWidth + 2,
    );
    if (overflows) {
      await expect(edit.locator("span")).toBeHidden();
      await expect(remove.locator("span")).toBeHidden();
    }
    const before = await scroller.evaluate((el) => el.scrollWidth);
    await page.screenshot({
      path: `test-results/actions-compact-${width}.png`,
    });
    await scroller.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
    });
    await expect(edit.locator("span")).toBeVisible();
    await expect(remove.locator("span")).toBeVisible();
    expect(await scroller.evaluate((el) => el.scrollWidth)).toBe(before);
    const a = (await edit.boundingBox())!,
      b = (await remove.boundingBox())!;
    expect(a.height).toBe(44);
    expect(b.height).toBe(44);
    expect(Math.abs(a.width - b.width)).toBeLessThan(1);
    await page.screenshot({
      path: `test-results/actions-expanded-${width}.png`,
    });
    if (overflows) {
      await scroller.evaluate((el) => {
        el.scrollLeft = 0;
      });
      await expect(edit.locator("span")).toBeHidden();
    }
    await edit.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await remove.click();
    await page
      .getByRole("button", { name: "Delete expense", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Your expense story starts here" }),
    ).toBeVisible();
  });
}
