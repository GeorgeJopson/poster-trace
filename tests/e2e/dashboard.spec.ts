import type { Locator } from "@playwright/test";

import { expect, test } from "./fixtures";

import { createCampaign, signUp } from "./helpers";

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

test("tilts each sticker its own way, 1° to 3.5° either way", async ({
  page,
}) => {
  const stickers = [
    page.getByRole("heading", { level: 2, name: "How it works" }),
    page.getByRole("heading", { level: 2, name: "I'm putting posters up" }),
    page.getByText("Got helpers?", { exact: true }),
  ];
  const loadTilts = async () => {
    await page.goto("/dashboard");
    const tilts: number[] = [];
    for (const sticker of stickers) {
      const rotate = await sticker.evaluate(
        (el) => getComputedStyle(el).rotate,
      );
      tilts.push(parseFloat(rotate));
    }
    return tilts;
  };

  const first = await loadTilts();
  const second = await loadTilts();

  for (const tilt of [...first, ...second]) {
    expect(Math.abs(tilt)).toBeGreaterThanOrEqual(1);
    expect(Math.abs(tilt)).toBeLessThanOrEqual(3.5);
  }
  // Each sticker gets its own tilt, and a new one on every load.
  expect(new Set(first).size).toBe(stickers.length);
  for (const [i, tilt] of first.entries()) {
    expect(second[i]).not.toBe(tilt);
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

test("lifts the dashed buttons while hovered", async ({ page }) => {
  await page.goto("/dashboard");
  const panel = page.getByRole("region", { name: "I'm putting posters up" });
  const buttons = [
    panel.getByRole("link", { name: "Register a poster" }),
    panel.getByRole("button", { name: "Share with helpers" }),
    page
      .getByRole("region", { name: "Your campaigns" })
      .getByRole("button", { name: "New poster campaign" }),
  ];
  const rise = (button: Locator) =>
    button.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).f);

  for (const button of buttons) {
    await button.hover();
    await expect.poll(() => rise(button)).toBeLessThan(0);
    await page.mouse.move(0, 0);
    await expect.poll(() => rise(button)).toBe(0);
  }
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("stacks a campaign card: name, target, posters, then actions", async ({
    page,
  }) => {
    const name = "Stacked campaign";
    const target = "https://example.com/stacked";
    await createCampaign(page, { name, target });

    await page.goto("/dashboard");
    const campaigns = page.getByRole("region", { name: "Your campaigns" });
    const top = async (locator: Locator) => (await locator.boundingBox())!.y;

    const nameTop = await top(
      campaigns.getByRole("link", { name, exact: true }),
    );
    const targetTop = await top(campaigns.getByText(target));
    const postersTop = await top(
      campaigns.getByRole("link", { name: `Add a poster design to ${name}` }),
    );
    const actionsTop = await top(
      campaigns.getByRole("navigation", { name: `${name} actions` }),
    );
    expect(targetTop).toBeGreaterThan(nameTop);
    expect(postersTop).toBeGreaterThan(targetTop);
    expect(actionsTop).toBeGreaterThan(postersTop);
  });

  test("puts the campaigns before the panel for putting posters up", async ({
    page,
  }) => {
    await page.goto("/dashboard");

    const campaigns = await page
      .getByRole("region", { name: "Your campaigns" })
      .boundingBox();
    const panel = await page
      .getByRole("region", { name: "I'm putting posters up" })
      .boundingBox();
    expect(panel!.y).toBeGreaterThan(campaigns!.y + campaigns!.height - 1);
  });

  test("keeps a long campaign name from hiding its gear", async ({ page }) => {
    const name =
      "Supercalifragilisticexpialidocious-posters-all-over-town campaign";
    await createCampaign(page, { name, target: "https://example.com/" });

    await page.goto("/dashboard");
    const campaigns = page.getByRole("region", { name: "Your campaigns" });
    await expect(
      campaigns.getByRole("link", { name, exact: true }),
    ).toHaveAttribute("title", name);

    const gear = campaigns.getByRole("button", { name: "Edit campaign" });
    await gear.scrollIntoViewIfNeeded();
    await expect(gear).toBeInViewport({ ratio: 1 });
    await gear.click();
    await expect(
      page
        .getByRole("dialog", { name: "Edit campaign" })
        .getByLabel("Campaign Name"),
    ).toHaveValue(name);
  });
});
