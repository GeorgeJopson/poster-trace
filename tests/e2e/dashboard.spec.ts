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
