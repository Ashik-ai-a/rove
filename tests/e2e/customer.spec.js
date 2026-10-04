import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const enter = async (page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample account" }).click();
};
const nav = (page, label) =>
  page
    .getByRole("navigation", {
      name:
        test.info().project.name === "mobile"
          ? "Mobile navigation"
          : "Main navigation",
    })
    .getByRole("button", { name: label, exact: true });
const campaign = {
  placement: "insights-footer",
  campaign: {
    id: "rove-house-1",
    sponsor: "Rove",
    paid: false,
    title: "A plan beats a payday panic.",
    body: "Try a simple spending plan before your next income.",
    action: "money-plan",
  },
};

test("first-time customer replaces sample money rather than inheriting it", async ({
  page,
}) => {
  await enter(page);
  await expect(
    page.getByText("Sample account · These balances are not yours."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Start my own demo" }).click();
  await page
    .getByRole("button", { name: "Make room for something good" })
    .click();
  await page.getByLabel("What should we call you?").fill("Mira");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText(/This replaces the sample demo/)).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox", { name: /I understand/ }).check();
  await page.getByRole("checkbox", { name: /Store my demo/ }).check();
  await page.getByRole("button", { name: "Start my demo" }).click();
  await expect(
    page.getByRole("button", { name: "Saving paused" }),
  ).toBeVisible();
  await expect(page.locator(".hero-amount")).toContainText("₹0");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("saanjh-demo-v1")),
  );
  expect(saved.balance).toBe(0);
  expect(saved.goals).toHaveLength(1);
  expect(saved.transactions).toEqual([]);
  expect(saved.connections.bank).toBe(false);
  expect(saved.schedule).toBeUndefined();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "A little closer, Mira." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add fictional test funds" }).click();
  await page.getByRole("button", { name: "Add Rs 10,000 demo funds" }).click();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("saanjh-demo-v1")).balance,
    ),
  ).toBe(1000000);
});

test("public API requires permission and cannot enable a bank connection", async ({
  page,
}) => {
  const requests = [];
  await page.route("**/api/ifsc/*", async (route) => {
    requests.push(route.request().url());
    await route.fulfill({
      json: {
        ifsc: "HDFC0000001",
        bank: "HDFC Bank",
        branch: "Public test branch",
        city: "Mumbai",
        state: "Maharashtra",
        address: "Public directory fixture",
        fetchedAt: "2026-09-09T00:00:00Z",
        cached: false,
      },
    });
  });
  await enter(page);
  await page.getByRole("button", { name: /UPI, with a plan/ }).click();
  await page.getByRole("tab", { name: "Bank & identity" }).click();
  await expect(
    page.getByRole("button", { name: "Look up branch" }),
  ).toBeDisabled();
  await page.getByLabel("Branch IFSC").fill("HDFC0000001");
  await page
    .getByRole("checkbox", { name: /Send only this public IFSC/ })
    .check();
  await page.getByRole("button", { name: "Look up branch" }).click();
  await expect(
    page.getByText("Public test branch", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/Branch found. No account was verified/),
  ).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(new URL(requests[0]).search).toBe("");
  await expect(
    page.getByRole("button", { name: "Connect demo bank", exact: true }),
  ).toBeDisabled();
  await page.route("**/api/ifsc/*", (route) =>
    route.fulfill({ status: 503, json: { error: "Unavailable" } }),
  );
  await page.getByRole("button", { name: "Look up branch" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "directory service is unavailable",
  );
  await expect(
    page.getByText("Public test branch", { exact: true }),
  ).toHaveCount(0);
});

test("one sponsor placement stays below Insights and never sends financial data", async ({
  page,
}) => {
  const requests = [];
  await page.route("**/api/sponsors", async (route) => {
    requests.push({
      url: route.request().url(),
      body: route.request().postData(),
    });
    await route.fulfill({ json: campaign });
  });
  await enter(page);
  expect(requests).toEqual([]);
  await nav(page, "Goals").click();
  expect(requests).toEqual([]);
  await nav(page, "Insights").click();
  await expect(
    page.getByRole("complementary", { name: "Optional sponsor placement" }),
  ).toBeVisible();
  await expect(page.getByText(/No paid advertiser is running/)).toBeVisible();
  expect(
    requests.every((r) => new URL(r.url).search === "" && r.body === null),
  ).toBe(true);
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((a) => a.finished)),
  );
  const audit = await new AxeBuilder({ page })
    .include(".sponsor-slot")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(audit.violations).toEqual([]);
  await page.getByRole("button", { name: "Ask a question" }).click();
  await expect(
    page.getByRole("complementary", { name: "Optional sponsor placement" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Dismiss sponsor message" }).click();
  await nav(page, "Home").click();
  await nav(page, "Insights").click();
  await expect(
    page.getByRole("complementary", { name: "Optional sponsor placement" }),
  ).toHaveCount(0);
});

test("sponsor failures do not interrupt customer tasks", async ({ page }) => {
  await page.route("**/api/sponsors", (route) =>
    route.fulfill({ status: 503, json: { error: "unavailable" } }),
  );
  await enter(page);
  await nav(page, "Insights").click();
  await expect(
    page.getByRole("heading", { name: "Look how little adds up." }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "Optional sponsor placement" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Ask a question" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
