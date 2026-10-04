import { test, expect } from "@playwright/test";

for (const [width, height] of [
  [320, 568],
  [360, 800],
  [390, 844],
  [430, 932],
]) {
  test(`phone layout ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "Explore sample account" }).click();
    const nav = page.getByRole("navigation", { name: "Mobile navigation" });
    for (const label of ["Home", "Goals", "Activity", "Insights"]) {
      await nav.getByRole("button", { name: label, exact: true }).click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const bounds = await nav.boundingBox();
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(height + 1);
    }
    await nav.getByRole("button", { name: "Home", exact: true }).click();
    await page.getByRole("button", { name: "Your rules", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    const bounds = await dialog.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.width).toBeLessThanOrEqual(width);
    await page.getByRole("button", { name: "Save my rules" }).click();
    await page.getByRole("button", { name: "Try a demo purchase" }).click();
    await page.getByLabel("Purchase amount (rupees)").fill("1847");
    await page
      .getByRole("button", { name: "Simulate purchase & saving" })
      .click();
    await expect(page.locator(".hero-amount")).toContainText("2,893");
  });
}
