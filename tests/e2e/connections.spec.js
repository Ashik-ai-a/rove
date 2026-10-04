import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const enter = async (page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sample account" }).click();
};
const close = (page) =>
  page.getByRole("button", { name: "Close dialog" }).click();
const openBank = async (page) => {
  await page.getByRole("button", { name: /UPI, with a plan/ }).click();
  await page.getByRole("tab", { name: "Bank & identity" }).click();
};
const connect = async (page) => {
  await page
    .getByRole("checkbox", { name: /enable this fictional bank fixture/ })
    .check();
  await page
    .getByRole("button", { name: "Connect demo bank", exact: true })
    .click();
  await page.getByRole("checkbox", { name: /separately consent/ }).check();
  await page.getByRole("button", { name: "Complete demo identity" }).click();
};

test("onboarding can finish without device storage and demo session can be left", async ({
  page,
}) => {
  await enter(page);
  await page.getByRole("button", { name: "Make it mine" }).click();
  await page
    .getByRole("button", { name: "Make room for something good" })
    .click();
  await page.getByLabel("What should we call you?").fill("Mira");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox", { name: /I understand/ }).check();
  await expect(
    page.getByRole("checkbox", { name: /Store my demo/ }),
  ).not.toBeChecked();
  await page.getByRole("button", { name: "Start my demo" }).click();
  expect(
    await page.evaluate(() => localStorage.getItem("saanjh-demo-v1")),
  ).toBeNull();
  if (test.info().project.name === "mobile")
    await page
      .getByRole("button", { name: "Your profile", exact: true })
      .click();
  else
    await page.getByRole("button", { name: /Mira Your little corner/ }).click();
  await page
    .getByRole("button", { name: "Leave demo session", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Leave demo session", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Meet your next move." }),
  ).toBeVisible();
});

test("entry screen is responsive, accessible and explicitly not authentication", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Meet your next move." }),
  ).toBeVisible();
  await expect(page.getByText(/This is not authentication/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.failureSummary),
    })),
  ).toEqual([]);
  await page.getByLabel("Fictional display name").fill("River");
  await page.getByRole("button", { name: "Enter Rove", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A little closer, River." }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: /A little closer/ }),
  ).toBeVisible();
});

test("separate identity and bank permissions allow capped duplicate-safe schedules", async ({
  page,
}) => {
  await enter(page);
  await openBank(page);
  await expect(
    page.getByRole("button", { name: "Connect demo bank", exact: true }),
  ).toBeDisabled();
  await connect(page);
  await page.getByRole("tab", { name: "Autopay", exact: true }).click();
  await page.getByLabel("Monthly amount (INR)").fill("500");
  await page.getByLabel("Day of each month", { exact: true }).fill("9");
  await page.getByRole("checkbox", { name: /I reviewed this amount/ }).check();
  await page
    .getByRole("button", { name: "Enable reviewed demo schedule" })
    .click();
  await page.getByRole("button", { name: "Run due demo contribution" }).click();
  await expect(
    page.getByText("Completed demo months:", { exact: false }),
  ).toContainText("2026-09");
  await page.getByRole("button", { name: "Run due demo contribution" }).click();
  await expect(
    page.locator('.connections-panel [role="status"]'),
  ).toContainText("already ran");
  await close(page);
  await expect(page.locator(".hero-amount")).toContainText("3,000");
  await openBank(page);
  await page.getByRole("button", { name: "Disconnect demo bank" }).click();
  await page.getByRole("tab", { name: "Autopay", exact: true }).click();
  await expect(
    page.getByText("Demo schedule disabled", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Run due demo contribution" }),
  ).toBeDisabled();
});

test("CSV preview, confirm and delete never mutate balances", async ({
  page,
}) => {
  await enter(page);
  await page.getByRole("button", { name: /Decode your statement/ }).click();
  await page.getByLabel("Choose statement CSV").setInputFiles({
    name: "demo.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      'date,description,debit,credit\n2026-09-01,"Cafe, lunch",120.50,\n2026-09-02,Metro,40,\n',
    ),
  });
  await expect(
    page.getByRole("heading", { name: "Preview / not confirmed" }),
  ).toBeVisible();
  await expect(page.locator(".connections .calculation")).toContainText(
    "160.50",
  );
  await page.getByRole("button", { name: "Confirm session import" }).click();
  await expect(
    page.getByRole("heading", { name: "Confirmed / session only" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete imported data" }).click();
  await expect(
    page.getByRole("heading", { name: "No statement in this session" }),
  ).toBeVisible();
  await page.getByLabel("Choose statement CSV").setInputFiles({
    name: "bad.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("wrong,columns\n1,2"),
  });
  await expect(page.getByRole("alert")).toContainText("exact header");
  await close(page);
  await expect(page.locator(".hero-amount")).toContainText("2,840");
});

test("UPI review failure does not debit; success applies only once", async ({
  page,
}) => {
  await enter(page);
  await openBank(page);
  await connect(page);
  await page.getByRole("tab", { name: "UPI", exact: true }).click();
  await page
    .getByRole("checkbox", { name: /enable the local UPI simulator/ })
    .check();
  await page.getByRole("button", { name: "Enable demo UPI simulator" }).click();
  await page
    .getByRole("button", { name: "Open UPI payment simulator" })
    .click();
  await page.getByRole("button", { name: "Review UPI demo payment" }).click();
  await page.getByRole("button", { name: "Simulate failure" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "No purchase or saving was recorded",
  );
  await page.getByRole("button", { name: "Review UPI demo payment" }).click();
  await page
    .getByRole("button", { name: "Confirm successful demo payment" })
    .click();
  await expect(page.locator(".hero-amount")).toContainText("2,893");
});

test("emoji selection is persisted with goals", async ({ page }) => {
  await enter(page);
  const navigation = page.getByRole("navigation", {
    name:
      test.info().project.name === "mobile"
        ? "Mobile navigation"
        : "Main navigation",
  });
  await navigation.getByRole("button", { name: "Goals", exact: true }).click();
  await page.getByRole("button", { name: "New goal", exact: true }).click();
  await page.getByLabel("Goal name", { exact: true }).fill("Camera days");
  await page.getByRole("button", { name: "Camera", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Camera", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Create my goal" }).click();
  await expect(
    page.getByRole("button", { name: /Camera days/ }).locator(".goal-emoji"),
  ).toHaveText("📷");
});

test("connection tabs pass automated accessibility checks", async ({
  page,
}) => {
  test.setTimeout(60000);
  await enter(page);
  await openBank(page);
  for (const tab of ["Bank & identity", "Statements", "Autopay", "UPI"]) {
    await page.getByRole("tab", { name: tab, exact: true }).click();
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished)),
    );
    const result = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.failureSummary),
      })),
      tab,
    ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
