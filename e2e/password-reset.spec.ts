import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
dotenv.config({ path: "server/.env" });
for (const mobile of [false, true]) {
  test.describe(mobile ? "mobile recovery" : "desktop recovery", () => {
    test.use({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 800 },
    });
    test("save registration code, recover password and enroll an existing account", async ({
      page,
    }) => {
      const db = new PrismaClient();
      const email = `recovery-browser-${Date.now()}@test.example`;
      try {
        await page.goto("/register");
        await page.getByLabel("Your name").fill("Recovery Tester");
        await page.getByLabel("Email address").fill(email);
        await page
          .getByLabel("Password", { exact: true })
          .fill("Original-password-2026");
        await page.getByRole("button", { name: "Create account" }).click();
        const code = await page.getByTestId("recovery-code").innerText();
        expect(code).toMatch(/^[A-F0-9]{5}(-[A-F0-9]{5}){7}$/);
        await expect(
          page.getByRole("button", { name: "Continue", exact: true }),
        ).toBeDisabled();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toBeVisible();
        await page
          .getByLabel("I have saved my recovery code somewhere safe.")
          .check();
        await page
          .getByRole("button", { name: "Continue", exact: true })
          .click();
        if (mobile)
          await page.getByRole("button", { name: "Toggle navigation" }).click();
        await page.getByRole("button", { name: "Log out" }).click();
        await page.getByRole("link", { name: "Forgot password?" }).click();
        await expect(
          page.getByRole("heading", {
            name: "Reset your password",
            exact: true,
          }),
        ).toBeVisible();
        await page.getByLabel("Email address").fill(email);
        await page.getByLabel("Recovery code", { exact: true }).fill(code);
        await page
          .getByLabel("New password", { exact: true })
          .fill("Replacement-password-2026");
        await page
          .getByLabel("Confirm new password")
          .fill("Replacement-password-2026");
        await page
          .getByRole("button", { name: "Reset password", exact: true })
          .click();
        await expect(page.getByRole("status")).toContainText(
          "Your recovery code stays the same",
        );
        await expect(page.getByTestId("recovery-code")).toHaveCount(0);
        expect(
          await page.evaluate(() => JSON.stringify(localStorage)),
        ).not.toContain(code);
        await page.getByRole("link", { name: "Return to sign in" }).click();
        await expect(page).toHaveURL(/\/login$/);
        await page.getByLabel("Email address").fill(email);
        await page
          .getByLabel("Password", { exact: true })
          .fill("Replacement-password-2026");
        await page
          .getByRole("button", { name: "Sign in", exact: true })
          .click();
        await expect(
          page.getByRole("heading", { name: "Hello, Recovery." }),
        ).toBeVisible();
        const user = await db.user.findUniqueOrThrow({ where: { email } });
        await db.recoveryCode.delete({ where: { userId: user.id } });
        await page.reload();
        await page
          .getByRole("link", { name: "Add recovery code", exact: true })
          .click();
        await page
          .getByLabel("Current password")
          .fill("Replacement-password-2026");
        await page
          .getByRole("button", { name: "Generate recovery code" })
          .click();
        await expect(page.getByTestId("recovery-code")).toBeVisible();
        await page
          .getByLabel("I have saved my recovery code somewhere safe.")
          .check();
        await page
          .getByRole("button", { name: "Continue", exact: true })
          .click();
        await expect(
          page.getByRole("heading", { name: "Recovery code is set up" }),
        ).toBeVisible();
      } finally {
        await db.user.deleteMany({ where: { email } });
        await db.$disconnect();
      }
    });
  });
}
