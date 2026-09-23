import { test, expect } from "@playwright/test";

for (const mobile of [false, true]) {
  test.describe(
    mobile ? "mobile modal scrolling" : "desktop modal scrolling",
    () => {
      test.use({
        viewport: mobile
          ? { width: 390, height: 600 }
          : { width: 1280, height: 720 },
        isMobile: mobile,
        hasTouch: mobile,
      });

      test("Add and Edit lock the background, allow form scrolling, and restore the page", async ({
        page,
        context,
      }) => {
        const category = {
          id: "food",
          name: "Food",
          color: "#27866e",
          isDefault: true,
        };
        const items = Array.from({ length: 10 }, (_, index) => ({
          id: String(index),
          amountCents: 10000,
          categoryId: category.id,
          category,
          description: `Expense ${index}`,
          expenseDate: "2026-09-23",
          paymentMethod: "CASH",
          notes: "",
        }));
        await page.route("**/api/**", async (route) => {
          const path = new URL(route.request().url()).pathname;
          const data =
            path === "/api/auth/me"
              ? {
                  user: { id: "user", name: "Test", email: "test@example.com" },
                }
              : path === "/api/categories"
                ? [category]
                : { items, total: 10, page: 1, limit: 10 };
          await route.fulfill({ json: { data } });
        });
        await page.goto("/expenses");
        await expect(
          page.getByRole("button", { name: "Edit Expense 9", exact: true }),
        ).toBeVisible();
        // Ensure a nonzero starting position so restoration is exercised on both viewports.
        await page.evaluate(() => window.scrollTo(0, 150));
        const initialScroll = await page.evaluate(() => window.scrollY);
        expect(initialScroll).toBeGreaterThan(0);
        const cdp = mobile ? await context.newCDPSession(page) : null;

        for (const label of ["Add expense", "Edit Expense 0"]) {
          // Open at the saved scroll position without Playwright scrolling the trigger into view.
          await page
            .getByRole("button", { name: label, exact: true })
            .evaluate((button: HTMLButtonElement) => button.click());
          const modal = page.getByRole("dialog");
          await expect(modal).toBeVisible();
          const backgroundTop = await page
            .locator(".page-header")
            .evaluate((el) => el.getBoundingClientRect().top);
          const scroll = async (x: number, y: number) => {
            if (cdp) {
              await cdp.send("Input.dispatchTouchEvent", {
                type: "touchStart",
                touchPoints: [{ x, y }],
              });
              for (let delta = 20; delta <= 100; delta += 20) {
                await cdp.send("Input.dispatchTouchEvent", {
                  type: "touchMove",
                  touchPoints: [{ x, y: y - delta }],
                });
              }
              await cdp.send("Input.dispatchTouchEvent", {
                type: "touchEnd",
                touchPoints: [],
              });
            } else {
              await page.mouse.move(x, y);
              await page.mouse.wheel(0, 500);
            }
            await page.waitForTimeout(200); // Allow wheel/touch events to be processed.
          };

          await scroll(3, 250); // Outside the dialog, on the backdrop.
          expect(
            await page
              .locator(".page-header")
              .evaluate((el) => el.getBoundingClientRect().top),
          ).toBe(backgroundTop);
          // Constrain the form to exercise overflow even on a tall desktop screen.
          await modal.evaluate((el) => {
            el.style.maxHeight = "250px";
            el.scrollTop = 0;
          });
          const box = (await modal.boundingBox())!;
          await scroll(box.x + 8, box.y + box.height - 30);
          await expect
            .poll(() => modal.evaluate((el) => el.scrollTop))
            .toBeGreaterThan(0);
          expect(
            await page
              .locator(".page-header")
              .evaluate((el) => el.getBoundingClientRect().top),
          ).toBe(backgroundTop);
          // Exercise both Escape and the close button cleanup paths.
          if (label === "Add expense") await page.keyboard.press("Escape");
          else await page.getByRole("button", { name: "Close dialog" }).click();
          await expect(modal).toHaveCount(0);
          await expect
            .poll(() => page.evaluate(() => window.scrollY))
            .toBe(initialScroll);
          expect(await page.evaluate(() => document.body.style.position)).toBe(
            "",
          );
        }
        await cdp?.detach();
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      });
    },
  );
}
