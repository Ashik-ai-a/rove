import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createInitialState } from "../../src/savings.js";

const nav = (page, label) =>
  page
    .getByRole("navigation", {
      name:
        test.info().project.name === "mobile"
          ? "Mobile navigation"
          : "Main navigation",
    })
    .getByRole("button", { name: label, exact: true });
const close = (page) =>
  page.getByRole("button", { name: "Close dialog" }).click();
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("rove-demo-session", "open"),
  );
});

test("travel conversion is opt-in, private, dated and never changes rupee balances", async ({
  page,
}) => {
  const requests = [];
  await page.route("**/api/currency/**", async (route) => {
    requests.push(route.request());
    await route.fulfill({
      json: {
        from: "INR",
        to: "USD",
        rate: 0.01,
        rateDate: "2026-09-08",
        fetchedAt: "2026-09-09T00:00:00Z",
        source: "Frankfurter / ECB reference data",
        cached: false,
        stale: false,
      },
    });
  });
  await page.goto("/");
  await nav(page, "Goals").click();
  await page.getByRole("button", { name: /A little Goa getaway/ }).click();
  await expect(
    page.getByText(/No currency conversion or API request is needed/),
  ).toBeVisible();
  expect(requests.length).toBe(0);
  await page.getByLabel("Budget currency").selectOption("USD");
  expect(requests.length).toBe(0);
  await page.getByRole("button", { name: "Get reference conversion" }).click();
  await expect(page.locator('.travel-reference [role="status"]')).toContainText(
    "128.40",
  );
  expect(new URL(requests[0].url()).pathname).toBe("/api/currency/INR/USD");
  expect(requests[0].postData()).toBeNull();
  await expect(page.locator(".travel-reference")).toContainText("2026-09-08");
  await page.route("**/api/currency/**", (route) =>
    route.fulfill({
      json: {
        from: "INR",
        to: "USD",
        rate: 0.01,
        rateDate: "2026-09-07",
        source: "Frankfurter / ECB reference data",
        cached: true,
        stale: true,
      },
    }),
  );
  await page.getByRole("button", { name: "Refresh reference" }).click();
  await expect(page.locator(".travel-reference")).toContainText(
    "LAST KNOWN RATE / STALE",
  );
  await page.route("**/api/currency/**", (route) =>
    route.fulfill({ status: 503, json: { error: "unavailable" } }),
  );
  await page.getByRole("button", { name: "Refresh reference" }).click();
  await expect(page.getByRole("alert")).toContainText("unavailable");
  await close(page);
  await nav(page, "Home").click();
  await expect(page.locator(".hero-amount")).toContainText("2,840");
});

test("emergency calculator makes an editable cash goal without advice claims", async ({
  page,
}) => {
  await page.goto("/");
  await nav(page, "Insights").click();
  await page.getByRole("button", { name: /Find your breathing room/ }).click();
  await page.getByRole("button", { name: "Calculate target" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Monthly essentials (INR)").fill("42000");
  await page.getByLabel("Months to cover (1 to 12)").fill("3");
  await page.getByRole("button", { name: "Calculate target" }).click();
  await expect(
    page.getByRole("heading", { name: "Your estimated target: ₹1,26,000" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Use target for a goal" }).click();
  await nav(page, "Goals").click();
  await expect(
    page
      .getByRole("button", { name: /Room to breathe/ })
      .filter({ hasText: "1,26,000" }),
  ).toBeVisible();
});

test("monthly recap hides amounts and exports a local PNG", async ({
  page,
}) => {
  await page.goto("/");
  await nav(page, "Insights").click();
  await page.getByRole("button", { name: "Create monthly recap" }).click();
  await expect(
    page.getByRole("checkbox", { name: /Show amounts/ }),
  ).not.toBeChecked();
  await expect(page.locator(".recap-preview")).toContainText("Hidden");
  await expect(page.locator(".recap-preview")).not.toContainText("2,840");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  expect((await download).suggestedFilename()).toBe("rove-recap-2026-09.png");
  await page.getByRole("checkbox", { name: /Show amounts/ }).check();
  await expect(page.locator(".recap-preview")).toContainText("2,840");
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((a) => a.finished)),
  );
  const audit = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    audit.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.failureSummary),
    })),
  ).toEqual([]);
});

test("bill calendar reflects unpaid entries and weekly habits use actual demo activity", async ({
  page,
}) => {
  const state = createInitialState();
  state.moneyPlan = {
    asOf: "2026-09-09",
    nextIncome: "2026-10-01",
    available: 2000000,
    essentials: 300000,
    cushion: 200000,
    commitments: [
      { id: "rent", name: "Rent", amount: 800000, dueDate: "2026-09-08" },
      { id: "net", name: "Internet", amount: 100000, dueDate: "2026-09-09" },
    ],
  };
  await page.addInitScript(
    (s) => localStorage.setItem("saanjh-demo-v1", JSON.stringify(s)),
    state,
  );
  await page.goto("/");
  await expect(page.locator(".weekly-real")).toBeVisible();
  await nav(page, "Insights").click();
  await page.getByRole("button", { name: /See what is due/ }).click();
  await expect(page.getByText("Rent", { exact: true })).toBeVisible();
  await expect(page.locator(".bill-list")).toContainText("Overdue");
  await expect(page.locator(".bill-list")).toContainText("Today");
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(
    page.getByRole("heading", { name: "October 2026", exact:true }),
  ).toBeVisible();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
});

test("statement category drilldown is scoped to imported debit rows", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Decode your statement/ }).click();
  await page
    .getByLabel("Choose statement CSV")
    .setInputFiles({
      name: "sample.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "date,description,debit,credit\n2026-09-01,Cafe,100,\n2026-09-02,Metro,300,\n2026-09-03,Salary,,1000\n",
      ),
    });
  await page
    .getByRole("group", { name: "Spending category" })
    .getByRole("button", { name: /Food/ })
    .click();
  await expect(page.locator(".category-entries")).toContainText("Cafe");
  await expect(page.locator(".category-entries")).not.toContainText("Metro");
  await expect(page.locator(".category-options")).toContainText("25%");
  await expect(page.locator(".category-options")).not.toContainText("Income");
});
