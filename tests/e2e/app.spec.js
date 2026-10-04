import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createInitialState } from "../../src/savings.js";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("rove-demo-session", "open"),
  );
});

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

test("corrupted browser data safely returns to sample account", async ({
  page,
}) => {
  const state = createInitialState();
  delete state.consent;
  await page.addInitScript(
    (s) => localStorage.setItem("saanjh-demo-v1", JSON.stringify(s)),
    state,
  );
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A little closer, Aarav." }),
  ).toBeVisible();
  await expect(page.locator(".hero-amount")).toContainText("2,840");
});
const profile = async (page) => {
  if (test.info().project.name === "mobile")
    await page
      .getByRole("button", { name: "Your profile", exact: true })
      .click();
  else
    await page
      .getByRole("button", { name: /Aarav Your little corner/ })
      .click();
};

test("home renders, all tabs work, and viewport has no overflow", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A little closer, Aarav." }),
  ).toBeVisible();
  await expect(page.locator(".hero-amount")).toContainText("2,840");
  for (const [label, heading] of [
    ["Goals", "Your kind of tomorrow."],
    ["Activity", "A clear little paper trail."],
    ["Insights", "Look how little adds up."],
    ["Home", "A little closer, Aarav."],
  ]) {
    await nav(page, label).click();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
  await page.screenshot({
    path: `test-results/${test.info().project.name}-home.png`,
    fullPage: true,
  });
});

test("rules, purchase calculation, ledger and reversal stay consistent", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Your rules", exact: true }).click();
  await page.getByRole("button", { name: "Ambitious", exact: true }).click();
  await page.getByRole("button", { name: "Save my rules" }).click();
  await page.getByRole("button", { name: "Try a demo purchase" }).click();
  await expect(page.locator(".calculation-total")).toContainText("153");
  await page.getByLabel("Merchant", { exact: true }).fill("Test purchase");
  await page
    .getByRole("button", { name: "Simulate purchase & saving" })
    .click();
  await expect(page.locator(".hero-amount")).toContainText("2,993");
  await nav(page, "Activity").click();
  await page.getByRole("button", { name: /Test purchase/ }).click();
  await expect(page.locator(".transaction-detail-value")).toContainText("153");
  await page.getByRole("button", { name: "Simulate saving reversal" }).click();
  await page.getByRole("button", { name: "Reversed", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Test purchase/ }),
  ).toContainText("Reversed");
  await nav(page, "Home").click();
  await expect(page.locator(".hero-amount")).toContainText("2,840");
});

test("pause prevents saving and transfer requires review", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Demo saving active" }).click();
  await page.getByRole("button", { name: "Pause saving", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Saving paused" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try a demo purchase" }).click();
  await expect(page.locator(".calculation")).toContainText("Saving is paused");
  await page
    .getByRole("button", { name: "Simulate purchase & saving" })
    .click();
  await expect(page.locator(".hero-amount")).toContainText("2,840");
  await page.getByRole("button", { name: "Move savings", exact: true }).click();
  await page.getByLabel("Amount (rupees)", { exact: true }).fill("500");
  await page.getByRole("button", { name: "Review transfer" }).click();
  await expect(
    page.getByRole("heading", { name: "Check before you move it." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirm demo transfer" }).click();
  await expect(page.locator(".primary-goal-info")).toContainText("12,340");
  await expect(page.locator(".hero-amount")).toContainText("2,840");
});

test("goals support creation, editing, and funding destination", async ({
  page,
}) => {
  await page.goto("/");
  await nav(page, "Goals").click();
  await page.getByRole("button", { name: "New goal", exact: true }).click();
  await page.getByLabel("Goal name", { exact: true }).fill("My education fund");
  await page.getByRole("button", { name: "Education", exact: true }).click();
  await page.getByLabel("Target (rupees)", { exact: true }).fill("25000");
  await page.getByRole("button", { name: "Create my goal" }).click();
  await page.getByRole("button", { name: /My education fund/ }).click();
  await expect(
    page.getByText("The first little step is waiting."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save toward this goal" }).click();
  await page.getByRole("button", { name: "Edit goal", exact: true }).click();
  await page.getByLabel("Goal name", { exact: true }).fill("A new chapter");
  await page.getByRole("button", { name: "Update goal" }).click();
  await nav(page, "Home").click();
  await expect(page.locator(".primary-goal-info")).toContainText(
    "A new chapter",
  );
});

test("coach is transparent, handles limits and refuses investment recommendations", async ({
  page,
}) => {
  await page.goto("/");
  await nav(page, "Insights").click();
  await page.getByRole("button", { name: "Ask a question" }).click();
  await expect(page.getByText(/Scripted explanations/)).toBeVisible();
  await page.getByRole("button", { name: "Explain my limit" }).click();
  await expect(page.getByRole("status")).toContainText("Looking at");
  await expect(page.getByRole("log")).toContainText("160");
  await page
    .getByRole("textbox", { name: "Ask the money coach" })
    .fill("Which stock should I invest in?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("log")).toContainText(
    "not recommend investments",
  );
});

test("core pages and rules meet automated accessibility checks", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/");
  for (const label of ["Home", "Goals", "Activity", "Insights"]) {
    await nav(page, label).click();
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished)),
    );
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          reason: n.failureSummary,
        })),
      })),
      label,
    ).toEqual([]);
  }
  await nav(page, "Home").click();
  await page.getByRole("button", { name: "Your rules", exact: true }).click();
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished)),
  );
  const result = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
});

test("support surfaces, habit intention and reset have honest outcomes", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Find your next small step" }).click();
  await page.getByRole("button", { name: "Set this intention" }).click();
  await expect(
    page.getByRole("button", { name: "Leave this demo challenge" }),
  ).toBeVisible();
  await close(page);
  await profile(page);
  await page.getByRole("button", { name: "Help & support" }).click();
  await page.getByText("Why does Rs 1,847 not always save Rs 153?").click();
  await expect(page.getByText(/A Rs 10 step saves Rs 3/)).toBeVisible();
  await close(page);
  await page.getByRole("button", { name: "Demo only. No real money" }).click();
  await expect(
    page.getByText(/Nowhere. Every amount is fictional/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Manage local consent" }).click();
  await page.getByRole("button", { name: "Erase and reset demo" }).click();
  await page.getByRole("button", { name: "Erase local demo & reset" }).click();
  await expect(page.locator(".hero-amount")).toContainText("2,840");
  await page.getByRole("button", { name: "Find your next small step" }).click();
  await expect(
    page.getByRole("button", { name: "Set this intention" }),
  ).toBeVisible();
});

test("small screens, large text and reduced motion preserve navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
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
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  await expect(
    page.getByRole("button", { name: "Try a demo purchase" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try a demo purchase" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("preferences, security, empty states, consent and local persistence", async ({
  page,
}) => {
  await page.goto("/");
  await profile(page);
  await page.getByRole("button", { name: "Security & privacy" }).click();
  await expect(page.getByText("Local, not production-secure")).toBeVisible();
  await page.getByRole("button", { name: "Manage my demo data" }).click();
  await page.getByRole("switch", { name: /Remember this demo/ }).check();
  await page.getByRole("switch", { name: /Monthly postcards/ }).uncheck();
  await page.getByRole("switch", { name: /Goal milestones/ }).uncheck();
  await close(page);
  await page
    .getByRole("button", { name: "Notifications", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A quiet little corner." }),
  ).toBeVisible();
  await close(page);
  await page.reload();
  await page
    .getByRole("button", { name: "Notifications", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A quiet little corner." }),
  ).toBeVisible();
  await close(page);
  await nav(page, "Activity").click();
  await page
    .getByRole("textbox", { name: "Search activity" })
    .fill("impossible merchant");
  await expect(
    page.getByRole("heading", { name: "Nothing here. That's okay." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("button", { name: /Blue Tokai/ })).toBeVisible();
});

test("onboarding validates and preserves consent-separated local state", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Make it mine" }).click();
  await page
    .getByRole("button", { name: "Make room for something good" })
    .click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Add your name");
  await page.getByLabel("What should we call you?").fill("Mira");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("Goal name", { exact: true }).fill("My first buffer");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: /Chill Small change/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Start my demo" }),
  ).toBeDisabled();
  await page.getByRole("checkbox", { name: /I understand/ }).check();
  await page.getByRole("checkbox", { name: /Store my demo/ }).check();
  await page.getByRole("button", { name: "Start my demo" }).click();
  await expect(
    page.getByRole("heading", { name: "A little closer, Mira." }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "A little closer, Mira." }),
  ).toBeVisible();
  await expect(page.locator(".primary-goal-info")).toContainText(
    "My first buffer",
  );
});

test("invalid amounts do not mutate balances and keyboard can dismiss dialogs", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try a demo purchase" }).click();
  for (const amount of ["-10", "0", "100000000", "10.123"]) {
    await page.getByLabel("Purchase amount (rupees)").fill(amount);
    await expect(
      page.getByRole("button", { name: "Simulate purchase & saving" }),
    ).toBeDisabled();
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".hero-amount")).toContainText("2,840");
  await expect(
    page.getByRole("button", { name: "Try a demo purchase" }),
  ).toBeFocused();
});
