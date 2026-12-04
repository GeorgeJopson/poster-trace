import { expect, test } from "./fixtures";

import { signUp } from "./helpers";

test.beforeEach(async ({ page }) => {
  await signUp(page);
});

test("shows how it works, with the four steps in order", async ({ page }) => {
  await page.goto("/dashboard");

  const howItWorks = page.getByRole("region", { name: "How it works" });
  await expect(
    howItWorks.getByRole("heading", { level: 2, name: "How it works" }),
  ).toBeVisible();
  await expect(howItWorks.getByRole("listitem")).toHaveCount(4);
  const steps = howItWorks.getByRole("listitem");
  const titles = [
    "Create a campaign",
    "Make posters",
    "Put them up",
    "Watch the scans",
  ];
  for (const [i, title] of titles.entries()) {
    await expect(steps.nth(i)).toContainText(title);
  }
});

test("offers registering posters, with a QR code for helpers", async ({
  page,
}) => {
  await page.goto("/dashboard");

  const panel = page.getByRole("region", { name: "I'm putting posters up" });
  await expect(
    panel.getByRole("heading", { level: 2, name: "I'm putting posters up" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("img", { name: "QR code for the register page" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("button", { name: "Share with helpers" }),
  ).toBeVisible();

  await panel.getByRole("link", { name: "Register a poster" }).click();
  await expect(page).toHaveURL("/register");
});
