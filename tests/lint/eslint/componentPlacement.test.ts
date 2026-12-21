import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

const eslint = new ESLint();

// The first lint loads the config, which takes several seconds when other
// test runs share the machine (parallel pre-commits), so the first test
// would time out. Load it here, with time to spare.
beforeAll(() => eslint.lintText("", { filePath: "src/warmUp.ts" }), 30_000);

/**
 * The import restriction messages for `code`, linted with the repo's config as
 * if it were the file at `file`.
 */
async function restrictedImports(code: string, file: string) {
  const [result] = await eslint.lintText(code, { filePath: file });
  return result.messages
    .filter(
      ({ ruleId }) => ruleId === "@typescript-eslint/no-restricted-imports",
    )
    .map(({ message }) => message);
}

/** The import restriction messages for importing `path` from `file`. */
function restrictionsOnImporting(path: string, file: string) {
  return restrictedImports(`import X from "${path}";\nX;`, file);
}

const PAGE = "src/app/(app)/dashboard/page.tsx";
const COMPONENT = "src/components/Example/Example.tsx";

// Each rule's message, told apart by a phrase from it.
const OTHERS_COMPONENTS = /Import only your own \.\/_components/;
const OTHERS_CSS_MODULE = /imports only its own CSS module/;
const INSIDE_SHARED_COMPONENT = /through its index\.ts/;

describe("eslint: no reaching into another route's or component's _components", () => {
  it.each([
    ["a sibling route's _components", "../account/_components/Profile"],
    [
      "a deeper route's _components",
      "../../campaign/[campaignId]/_components/Dialog",
    ],
    ["a parent route's _components", "../_components/Panel"],
    ["another route's _components folder itself", "../account/_components"],
    ["a child route's _components", "./campaign/[campaignId]/_components/X"],
    [
      "another route's _components by alias",
      "@/app/(app)/account/_components/Profile",
    ],
    [
      "the route's own _components by alias",
      "@/app/(app)/dashboard/_components/CampaignCard",
    ],
  ])("rejects importing %s", async (_, path) => {
    expect(await restrictionsOnImporting(path, PAGE)).toEqual([
      expect.stringMatching(OTHERS_COMPONENTS),
    ]);
  });

  it.each([
    ["the route's own _components", "./_components/CampaignCard"],
    ["a shared component", "@/components/Button"],
    ["a component beside it", "../CampaignCard"],
  ])("allows importing %s", async (_, path) => {
    expect(await restrictionsOnImporting(path, PAGE)).toEqual([]);
  });
});

describe("eslint: CSS modules only from the component's own folder", () => {
  it.each([
    ["another component's CSS module", "../Button/Button.module.css"],
    ["a CSS module by alias", "@/components/Button/Button.module.css"],
    ["a CSS module from a subfolder", "./parts/Part.module.css"],
  ])("rejects importing %s", async (_, path) => {
    expect(await restrictionsOnImporting(path, COMPONENT)).toContainEqual(
      expect.stringMatching(OTHERS_CSS_MODULE),
    );
  });

  it("allows importing the component's own CSS module", async () => {
    expect(
      await restrictionsOnImporting("./Example.module.css", COMPONENT),
    ).toEqual([]);
  });
});

describe("eslint: shared components through their index.ts", () => {
  it.each([
    ["a file inside a shared component", "@/components/Button/Button"],
    ["a folder inside a shared component", "@/components/Button/effects"],
  ])("rejects importing %s", async (_, path) => {
    expect(await restrictionsOnImporting(path, PAGE)).toEqual([
      expect.stringMatching(INSIDE_SHARED_COMPONENT),
    ]);
  });

  it("rejects re-exporting from inside a shared component", async () => {
    expect(
      await restrictedImports(
        `export { default } from "@/components/Button/Button";`,
        PAGE,
      ),
    ).toEqual([expect.stringMatching(INSIDE_SHARED_COMPONENT)]);
  });

  it("allows importing a shared component by its folder", async () => {
    expect(await restrictionsOnImporting("@/components/Button", PAGE)).toEqual(
      [],
    );
  });
});

describe("eslint: component placement in the auth route handler", () => {
  it("applies there too", async () => {
    expect(
      await restrictionsOnImporting(
        "@/components/Button/Button",
        "src/app/api/auth/[...all]/route.ts",
      ),
    ).toEqual([expect.stringMatching(INSIDE_SHARED_COMPONENT)]);
  });
});
