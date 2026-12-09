import stylelint from "stylelint";
import { describe, expect, it } from "vitest";

/**
 * The component CSS layout messages for a stylesheet linted with the repo's
 * config as if it were the file at `file`.
 */
async function layoutProblems(file: string) {
  const {
    results: [result],
  } = await stylelint.lint({ code: ".root {}\n", codeFilename: file });
  return result.warnings
    .filter(({ rule }) => rule === "local/component-css-layout")
    .map(({ text }) => text);
}

describe("stylelint: a component's CSS module is <Name>/<Name>.module.css", () => {
  it("rejects a CSS module named differently from its folder", async () => {
    expect(
      await layoutProblems("src/components/Button/Extra.module.css"),
    ).toEqual([expect.stringMatching(/Button\/Button\.module\.css/)]);
  });

  it("allows a CSS module named after its folder", async () => {
    expect(
      await layoutProblems("src/components/Button/Button.module.css"),
    ).toEqual([]);
  });
});

describe("stylelint: a component's CSS module sits in src/components/ or a _components/", () => {
  it.each([
    [
      "beside a route's files",
      "src/app/(app)/dashboard/Widget/Widget.module.css",
    ],
    [
      "inside another component",
      "src/components/Button/Ripple/Ripple.module.css",
    ],
  ])("rejects a CSS module %s", async (_, file) => {
    expect(await layoutProblems(file)).toEqual([
      expect.stringMatching(/src\/components\/ or a _components\//),
    ]);
  });

  it("allows a sub-component's CSS module in its parent's _components/", async () => {
    expect(
      await layoutProblems(
        "src/components/PublicNavigation/_components/PublicNavBar/PublicNavBar.module.css",
      ),
    ).toEqual([]);
  });
});

describe("stylelint: route styles keep their own names", () => {
  // These folders really hold the route file: the rule looks for it on disk.
  it.each([
    ["beside a page.tsx", "src/app/(app)/dashboard/Dashboard.module.css"],
    ["beside a layout.tsx", "src/app/(app)/AppLayout.module.css"],
  ])("allows a CSS module %s", async (_, file) => {
    expect(await layoutProblems(file)).toEqual([]);
  });
});

describe("stylelint: plain stylesheets aren't checked", () => {
  it("allows a .css file that isn't a CSS module", async () => {
    expect(await layoutProblems("src/components/Button/theme.css")).toEqual([]);
  });
});
