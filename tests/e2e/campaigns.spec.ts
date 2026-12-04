import { expect, test } from "./fixtures";

import {
  addPosterDesign,
  createCampaign,
  generatePosters,
  mainNav,
  signUp,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await signUp(page);
});

test("creates campaigns, listed on the dashboard in creation order", async ({
  page,
}) => {
  const names = ["First campaign", "Second campaign", "Third campaign"];
  for (const name of names) {
    await createCampaign(page, { name, target: "https://example.com/" });
  }

  await page.goto("/dashboard");
  await expect(
    page
      .getByRole("region", { name: "Your campaigns" })
      .getByRole("heading", { level: 3 }),
  ).toHaveText(names);

  await page
    .getByRole("link", { name: "Second campaign", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Second campaign" }),
  ).toBeVisible();
});

test("edits a campaign's name and target", async ({ page }) => {
  await createCampaign(page, {
    name: "Original name",
    target: "https://example.com/original",
  });

  await page.getByRole("button", { name: "Edit campaign" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit campaign" });
  await dialog.getByLabel("Campaign Name").fill("Renamed campaign");
  await dialog.getByLabel("Target URL").fill("https://example.com/renamed");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();

  await expect(
    page.getByRole("heading", { level: 1, name: "Renamed campaign" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: "https://example.com/renamed" }),
  ).toBeVisible();

  // Still saved after a reload.
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: "Renamed campaign" }),
  ).toBeVisible();
});

test("sends scans of the campaign's posters to its new target", async ({
  page,
  request,
}) => {
  await createCampaign(page, {
    name: "Retargeted campaign",
    target: "https://example.com/original",
  });
  await addPosterDesign(page);
  const [path] = await generatePosters(page, 1);
  await page.keyboard.press("Escape");
  // `request` shares no cookies with `page`, so the scanner isn't signed in.
  const scan = async () =>
    (await request.get(path, { maxRedirects: 0 })).headers()["location"];
  expect(await scan()).toBe("https://example.com/original");

  await page.getByRole("button", { name: "Edit campaign" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit campaign" });
  await expect(
    dialog.getByText("Scans can take up to a minute to follow a new target."),
  ).toBeVisible();
  await dialog.getByLabel("Target URL").fill("https://example.com/new");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();

  // The local Blobs store is strongly consistent, unlike production's.
  expect(await scan()).toBe("https://example.com/new");
});

test("shows the validation message for an invalid target", async ({ page }) => {
  await createCampaign(page, {
    name: "Validated campaign",
    target: "https://example.com/",
  });

  await page.getByRole("button", { name: "Edit campaign" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit campaign" });
  const target = dialog.getByLabel("Target URL");
  await target.fill("not a url");
  await dialog.getByRole("button", { name: "Save changes" }).click();

  await expect(dialog).toBeVisible();
  expect(
    await target.evaluate((input: HTMLInputElement) => input.validationMessage),
  ).toBe("Please enter a full URL, starting with https://.");

  await target.fill("ftp://example.com/");
  expect(
    await target.evaluate((input: HTMLInputElement) => input.validationMessage),
  ).toBe("The target URL must start with http:// or https://.");
});

test("adds a poster design, whose image loads from the image route", async ({
  page,
}) => {
  await createCampaign(page, {
    name: "Design campaign",
    target: "https://example.com/",
  });

  const imageUrl = await addPosterDesign(page);

  await expect(
    page.getByRole("img", { name: "Poster design 1" }),
  ).toBeVisible();
  await expect(page.getByText("Preview unavailable")).toHaveCount(0);

  const image = await page.request.get(imageUrl);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("application/pdf");

  // Still listed after a reload.
  await page.reload();
  await expect(
    page.getByRole("img", { name: "Poster design 1" }),
  ).toBeVisible();
});

test("links a campaign's dashboard actions once it has a poster design", async ({
  page,
}) => {
  const campaignUrl = await createCampaign(page, {
    name: "Action campaign",
    target: "https://example.com/",
  });
  await addPosterDesign(page);

  await page.goto("/dashboard");
  const actions = page.getByRole("navigation", {
    name: "Action campaign actions",
  });
  const campaignPath = new URL(campaignUrl).pathname;
  await expect(
    actions.getByRole("link", { name: "Add design" }),
  ).toHaveAttribute("href", campaignPath);
  await expect(
    actions.getByRole("link", { name: "Make posters" }),
  ).toHaveAttribute("href", campaignPath);
  await expect(actions.getByRole("link", { name: "Register" })).toHaveAttribute(
    "href",
    "/register",
  );

  await actions.getByRole("link", { name: "Analytics" }).click();
  await expect(page).toHaveURL(`${campaignUrl}/analytics`);
});

test("fans a campaign's poster designs on its dashboard card, then a + poster", async ({
  page,
}) => {
  const campaignUrl = await createCampaign(page, {
    name: "Fan campaign",
    target: "https://example.com/",
  });
  await addPosterDesign(page);

  await page.goto("/dashboard");
  const campaigns = page.getByRole("region", { name: "Your campaigns" });
  await expect(
    campaigns.getByRole("img", { name: "Fan campaign" }),
  ).toBeVisible();

  await campaigns
    .getByRole("link", { name: "Add a poster design to Fan campaign" })
    .click();
  await expect(page).toHaveURL(campaignUrl);
});

test("greys out a campaign's actions until it has a poster design", async ({
  page,
}) => {
  const campaignUrl = await createCampaign(page, {
    name: "Empty campaign",
    target: "https://example.com/",
  });

  await page.goto("/dashboard");
  const actions = page.getByRole("navigation", {
    name: "Empty campaign actions",
  });
  await expect(
    actions.getByRole("link", { name: "Add design" }),
  ).toHaveAttribute("href", new URL(campaignUrl).pathname);
  await expect(actions.getByRole("link")).toHaveCount(1);

  await expect(actions.getByText("Make posters")).toHaveAttribute(
    "title",
    "Add a poster design first",
  );
  await expect(actions.getByText("Register")).toHaveAttribute(
    "title",
    "Make some posters first",
  );
  await expect(actions.getByText("Analytics")).toHaveAttribute(
    "title",
    "No posters to scan yet",
  );

  // No previews, only the "+" poster.
  const campaigns = page.getByRole("region", { name: "Your campaigns" });
  await expect(
    campaigns.getByRole("link", {
      name: "Add a poster design to Empty campaign",
    }),
  ).toHaveAttribute("href", new URL(campaignUrl).pathname);
  await expect(
    campaigns.getByRole("img", { name: "Empty campaign" }),
  ).toHaveCount(0);
});

test("opens the edit dialog from a campaign's gear on the dashboard", async ({
  page,
}) => {
  await createCampaign(page, {
    name: "Gear campaign",
    target: "https://example.com/",
  });

  await page.goto("/dashboard");
  await page
    .getByRole("region", { name: "Your campaigns" })
    .getByRole("button", { name: "Edit campaign" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Edit campaign" });
  await expect(dialog.getByLabel("Campaign Name")).toHaveValue("Gear campaign");
});

test("opens the create dialog from the new campaign card", async ({ page }) => {
  await page.goto("/dashboard");
  await page
    .getByRole("region", { name: "Your campaigns" })
    .getByRole("button", { name: "New poster campaign" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Create new campaign" }),
  ).toBeVisible();
});

test("renders the analytics page and the campaign's navigation", async ({
  page,
}) => {
  const campaignUrl = await createCampaign(page, {
    name: "Analytics campaign",
    target: "https://example.com/",
  });

  await page.goto(`${campaignUrl}/analytics`);
  await expect(
    page.getByRole("main").getByText("Generate posters to see analytics."),
  ).toBeVisible();

  const campaignNav = mainNav(page).getByRole("region", {
    name: "Analytics campaign",
  });
  await expect(
    campaignNav.getByRole("link", { name: "Create", exact: true }),
  ).toBeVisible();
  await campaignNav.getByRole("link", { name: "Create", exact: true }).click();
  await expect(page).toHaveURL(campaignUrl);
  await campaignNav
    .getByRole("link", { name: "Analytics", exact: true })
    .click();
  await expect(page).toHaveURL(`${campaignUrl}/analytics`);
});

test("returns 404 for another user's campaign and design image", async ({
  page,
  browser,
}) => {
  const campaignUrl = await createCampaign(page, {
    name: "Private campaign",
    target: "https://example.com/",
  });
  const imageUrl = await addPosterDesign(page);

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await signUp(otherPage);

  const campaignResponse = await otherPage.goto(campaignUrl);
  expect(campaignResponse?.status()).toBe(404);
  const analyticsResponse = await otherPage.goto(`${campaignUrl}/analytics`);
  expect(analyticsResponse?.status()).toBe(404);

  const imageResponse = await otherPage.request.get(imageUrl);
  expect(imageResponse.status()).toBe(404);

  await otherContext.close();
});
