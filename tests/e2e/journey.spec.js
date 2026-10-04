import { test, expect } from "@playwright/test";

// A unique valid Indian mobile number per run, so tests never collide in the shared dev database.
const phone = () => `9${String(Date.now()).slice(-6)}${String(Math.floor(Math.random() * 1000)).padStart(3, "0")}`;

test("a new user signs up, sets up saving and logs a payment that rounds up", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Spend like you do/ })).toBeVisible();

  await page.getByLabel("First name").fill("Meera");
  await page.getByLabel("Mobile number").fill(phone());
  await page.getByLabel("Choose a 6-digit Rove PIN").fill("482913");
  await page.getByLabel("Confirm PIN").fill("482913");
  await page.getByRole("button", { name: /Create my account/ }).click();

  await page.getByRole("button", { name: /Sounds fair/ }).click();
  await page.getByRole("radio", { name: /Working professional/ }).click();
  await page.getByRole("radio", { name: "₹30k–75k" }).click();
  await page.getByRole("radio", { name: /Small spends add up/ }).click();
  await page.getByRole("button", { name: /Build my plan/ }).click();
  await expect(page.getByText("Made for a working professional.")).toBeVisible();
  await expect(page.getByText("+₹3 saved")).toBeVisible(); // ₹347 → next ₹10
  await page.getByRole("button", { name: /Looks good/ }).click();
  await page.getByLabel("Name it").fill("Kotak savings");
  await page.getByLabel("That account's UPI ID").fill("meera.save@kotak");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Start saving/ }).click();

  await expect(page.getByText("Future Pot · ready to move")).toBeVisible();

  await page.getByRole("button", { name: "Log a payment" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Amount in rupees").fill("347");
  await sheet.getByLabel("Paid to").fill("Swiggy");
  await expect(sheet.getByText(/\+₹3 round-up/)).toBeVisible();
  await sheet.getByRole("button", { name: "Save payment" }).click();
  await expect(sheet.getByText("+₹3 set aside")).toBeVisible();
  await sheet.getByRole("button", { name: "Done" }).click();

  await expect(page.locator(".hero-amount")).toHaveText("₹3");
  await expect(page.getByText("Swiggy").first()).toBeVisible();
});

test("the sample account opens and every tab renders", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Explore a sample account/ }).click();
  await expect(page.getByText("Sample account with made-up data.")).toBeVisible();
  for (const [tab, text] of [
    ["Cards", "Keep this untouched in your bank"],
    ["Scan & pay", "Scan any UPI QR"],
    ["Grow", "Your money, growing"],
    ["Rewards", "This week's challenges"],
    ["Home", "Recent activity"],
  ]) {
    await page.getByRole("navigation").getByRole("button", { name: tab }).click();
    await expect(page.getByText(text).first()).toBeVisible();
  }
});

test("a pasted UPI QR prepares a real UPI link and records the result", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Explore a sample account/ }).click();
  await page.getByRole("button", { name: "Scan QR" }).click();
  await page.getByText("Paste QR text instead").click();
  await page.getByLabel("UPI QR text").fill("upi://pay?pa=corner.store@ybl&pn=Corner%20Store&am=89&cu=INR");
  await page.getByRole("button", { name: "Read" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("Amount set by the QR code")).toBeVisible();
  await sheet.getByRole("button", { name: "Pay ₹89" }).click();
  await sheet.getByRole("button", { name: /finished in my UPI app/ }).click();
  await sheet.getByRole("button", { name: /Money was debited, but it failed/ }).click();
  await expect(sheet.getByText("We'll help you get it back")).toBeVisible();
});
