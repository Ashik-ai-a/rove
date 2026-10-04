import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("phone installation assets, planning and offline status", async ({
  page,
  context,
  request,
}) => {
  await page.goto("/");
  const manifestURL = await page
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  const response = await request.get(manifestURL);
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons)
    expect((await request.get(`/${icon.src}`)).ok()).toBe(true);
  await page.getByRole("button", { name: "Get the phone app" }).click();
  await expect(page.getByText(/iPhone or iPad:/)).toBeVisible();
  await page.getByRole("button", { name: "Close install guide" }).click();
  await page.getByRole("button", { name: "Explore sample account" }).click();
  await page.getByRole("button", { name: "Make a money plan" }).click();
  await page.getByLabel("Next expected income date").fill("2026-09-19");
  await page.getByLabel("Available amount (Rs, entered by you)").fill("15000");
  await page.getByLabel("Everyday essentials until income (Rs)").fill("3000");
  await page.getByLabel("Cushion to leave untouched (Rs)").fill("2000");
  await page.getByRole("button", { name: "Add commitment" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Rent");
  await page.getByLabel("Amount (Rs)", { exact: true }).fill("5000");
  await page.getByLabel("Due date", { exact: true }).fill("2026-09-10");
  await page.getByRole("button", { name: "Save money plan" }).click();
  await expect(page.locator(".daily-plan-estimate")).toContainText("500");
  await expect(page.locator(".hero-amount")).toContainText("2,840");
  await page.getByRole("button", { name: "Review money plan" }).click();
  await page.getByLabel("Available amount (Rs, entered by you)").fill("1000");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator(".daily-plan-estimate")).toContainText("500");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  const cachedURLs = await page.evaluate(async () => {
    const names = await caches.keys();
    return (
      await Promise.all(
        names.map(async (n) =>
          (await (await caches.open(n)).keys()).map((r) => r.url),
        ),
      )
    ).flat();
  });
  expect(cachedURLs.length).toBeGreaterThan(5);
  expect(
    cachedURLs.some((u) => /\/api\/|\/auth\/|statement|demo-data/.test(u)),
  ).toBe(false);
  await context.setOffline(true);
  await expect(page.getByText(/You are offline/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "A little closer, Aarav." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try a demo purchase" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await context.setOffline(false);
});

test("cached app reloads offline without persisting financial inputs", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName === "webkit",
    "Windows Playwright WebKit reports an internal navigation error on offline reload. Real iPhone verification is still required.",
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample account" }).click();
  await page.getByRole("button", { name: "Make a money plan" }).click();
  await page.getByLabel("Next expected income date").fill("2026-09-19");
  await page.getByLabel("Available amount (Rs, entered by you)").fill("15000");
  await page.getByLabel("Everyday essentials until income (Rs)").fill("3000");
  await page.getByLabel("Cushion to leave untouched (Rs)").fill("2000");
  await page.getByRole("button", { name: "Save money plan" }).click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/You are offline/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "A little closer, Aarav." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Make a money plan" }),
  ).toBeVisible();
  await expect(page.locator(".hero-amount")).toContainText("2,840");
  expect(
    await page.evaluate(() => localStorage.getItem("saanjh-demo-v1")),
  ).toBeNull();
});

test("320px phone and tablet keep content and controls within viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Explore sample account" }).click();
  for (const label of ["Home", "Goals", "Activity", "Insights"]) {
    await page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("button", { name: label, exact: true })
      .click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("button", { name: "Home", exact: true })
    .click();
  await page.getByRole("button", { name: "Make a money plan" }).click();
  expect(
    await page
      .locator('[role="dialog"]')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((a) => a.finished)),
  );
  const audit = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    audit.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.failureSummary),
    })),
  ).toEqual([]);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.setViewportSize({ width: 820, height: 1100 });
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("button", { name: "Goals", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
