import { test, expect } from "@playwright/test";
for (const width of [320, 390, 768, 1280, 1920]) {
  test(`category color and icons align and persist at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue as guest" }).click();
    await page.goto("/categories");
    await page.getByRole("button", { name: "New category" }).click();
    await page.getByLabel("Category name").fill("Pet care");
    const color = page.getByLabel("Category color");
    const trigger = page.getByRole("button", {
      name: "Category icon General",
      exact: true,
    });
    await color.fill("#a855f7");
    const a = (await color.boundingBox())!,
      b = (await trigger.boundingBox())!;
    expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(3);
    expect(a.height).toBe(b.height);
    expect(a.width).toBeLessThanOrEqual(104);
    expect(b.x).toBeGreaterThan(a.x + a.width);
    await trigger.click();
    await expect(
      page.getByRole("group", { name: "Choose an icon" }).getByRole("button"),
    ).toHaveCount(16);
    await page.screenshot({
      path: `test-results/category-icon-picker-${width}.png`,
    });
    await page.getByRole("button", { name: "Pets icon", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Category icon Pets", exact: true }),
    ).toBeFocused();
    await page
      .getByRole("button", { name: "Create category", exact: true })
      .click();
    await page.reload();
    const card = page.locator(".category-card").filter({
      has: page.getByRole("heading", { name: "Pet care", exact: true }),
    });
    await expect(card.getByRole("img", { name: "Pets icon" })).toBeVisible();
    const stored = await page.evaluate(() =>
      JSON.parse(
        localStorage.getItem("daybook:guest-data:v1")!,
      ).categories.find((c: { name: string }) => c.name === "Pet care"),
    );
    expect(stored.icon).toBe("pets");
    expect(stored.color).toBe("#a855f7");
    const layouts = await page.locator(".category-card").evaluateAll((cards) =>
      cards.map((card) => {
        const bounds = card.getBoundingClientRect();
        const icon = card
          .querySelector(".category-large-icon")!
          .getBoundingClientRect();
        const heading = card.querySelector("h2")!.getBoundingClientRect();
        const badge = card.querySelector(".badge")!.getBoundingClientRect();
        return {
          height: bounds.height,
          iconX: icon.x - bounds.x,
          iconY: icon.y - bounds.y,
          headingX: heading.x - bounds.x,
          headingY: heading.y - bounds.y,
          headingCenterOffset:
            heading.x + heading.width / 2 - (bounds.x + bounds.width / 2),
          badgeX: bounds.right - badge.right,
          badgeY: badge.y - bounds.y,
        };
      }),
    );
    for (const layout of layouts) {
      expect({ ...layout, height: 0 }).toEqual({ ...layouts[0], height: 0 });
      expect(Math.abs(layout.headingCenterOffset)).toBeLessThan(1);
    }
    expect(layouts.length).toBe(10);
    for (const layout of layouts)
      expect(layout.height).toBeCloseTo(layouts[0].height, 0);
    const buttons = await card.getByRole("button").evaluateAll((items) =>
      items.map((item) => {
        const box = item.getBoundingClientRect();
        const parent = item.closest(".category-card")!.getBoundingClientRect();
        return { width: box.width, height: box.height, fits: box.right <= parent.right && box.left >= parent.left, overflows: item.scrollWidth > item.clientWidth };
      }),
    );
    expect(buttons[0].width).toBeCloseTo(buttons[1].width, 0);
    for (const button of buttons) {
      expect(button.height).toBeGreaterThanOrEqual(44);
      expect(button.fits).toBe(true);
      expect(button.overflows).toBe(false);
    }
    const firstCards = await page.locator(".category-card").evaluateAll((items) => items.slice(0, 2).map((item) => ({ y: item.getBoundingClientRect().y, width: item.getBoundingClientRect().width })));
    expect(firstCards[0].y).toBe(firstCards[1].y);
    expect(firstCards[0].width).toBeLessThan(260);
    await page.screenshot({
      path: `test-results/category-cards-${width}.png`,
      fullPage: true,
    });

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const defaultCard = page.locator(".category-card").filter({
      has: page.getByRole("heading", { name: "Food", exact: true }),
    });
    await expect(
      defaultCard.getByText("Default", { exact: true }),
    ).toBeVisible();
    await expect(defaultCard.getByRole("button")).toHaveCount(0);
    await expect(card.getByText("Custom", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Edit Pet care category", exact: true })
      .click();
    await expect(page.getByLabel("Category color")).toHaveValue("#a855f7");
    await expect(
      page.getByRole("button", { name: "Category icon Pets", exact: true }),
    ).toBeVisible();
    await page.getByLabel("Category name").fill("Pet supplies");
    await page.getByLabel("Category color").fill("#123456");
    await page
      .getByRole("button", { name: "Save changes", exact: true })
      .click();
    await page.reload();
    await page
      .getByRole("button", {
        name: "Delete Pet supplies category",
        exact: true,
      })
      .click();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Pet supplies", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: "Delete Pet supplies category",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Delete category", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Pet supplies", exact: true }),
    ).toHaveCount(0);
  });
}
