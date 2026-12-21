import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

const eslint = new ESLint();

// The first lint loads the config, which takes several seconds when other
// test runs share the machine (parallel pre-commits), so the first test
// would time out. Load it here, with time to spare.
beforeAll(() => eslint.lintText("", { filePath: "src/warmUp.ts" }), 30_000);

/**
 * The component layout messages for `code`, linted with the repo's config as
 * if it were the file at `file`.
 */
async function layoutProblems(file: string, code = "export {};\n") {
  const [result] = await eslint.lintText(code, { filePath: file });
  return result.messages
    .filter(({ ruleId }) => ruleId === "local/component-layout")
    .map(({ message }) => message);
}

// A real component, which follows the layout.
const BUTTON = "src/components/Button/Button.tsx";

describe("eslint: a component file is <Name>/<Name>.tsx", () => {
  it("rejects a file named differently from its folder", async () => {
    expect(await layoutProblems("src/components/Button/Extra.tsx")).toEqual([
      expect.stringMatching(/Button\/Button\.tsx/),
    ]);
  });

  it("allows a component named after its folder", async () => {
    expect(await layoutProblems(BUTTON)).toEqual([]);
  });
});

describe("eslint: a component folder sits in src/components/ or a _components/", () => {
  it.each([
    ["beside a route's files", "src/app/(app)/dashboard/Widget/Widget.tsx"],
    ["inside another component", "src/components/Button/Ripple/Ripple.tsx"],
    ["a level below _components/", "src/app/_components/Group/Card/Card.tsx"],
  ])("rejects a component %s", async (_, file) => {
    expect(await layoutProblems(file)).toContainEqual(
      expect.stringMatching(/src\/components\/ or a _components\//),
    );
  });

  it("allows a sub-component in its parent's _components/", async () => {
    expect(
      await layoutProblems(
        "src/components/PublicNavigation/_components/PublicNavBar/PublicNavBar.tsx",
      ),
    ).toEqual([]);
  });
});

describe("eslint: a component folder has an index.ts", () => {
  it("rejects a component folder without one", async () => {
    expect(await layoutProblems("src/components/Missing/Missing.tsx")).toEqual([
      expect.stringMatching(/index\.ts/),
    ]);
  });

  it("rejects an index.tsx", async () => {
    expect(await layoutProblems("src/components/Button/index.tsx")).toEqual([
      expect.stringMatching(/Button\/Button\.tsx/),
    ]);
  });
});

describe("eslint: a component imports its CSS module by its own name", () => {
  it("rejects a CSS module named after something else", async () => {
    expect(
      await layoutProblems(
        BUTTON,
        `import styles from "./Other.module.css";\nstyles;\n`,
      ),
    ).toEqual([expect.stringMatching(/\.\/Button\.module\.css/)]);
  });

  it("allows the component's own CSS module", async () => {
    expect(
      await layoutProblems(
        BUTTON,
        `import styles from "./Button.module.css";\nstyles;\n`,
      ),
    ).toEqual([]);
  });

  it("leaves a route file's CSS module alone", async () => {
    expect(
      await layoutProblems(
        "src/app/(app)/dashboard/page.tsx",
        `import styles from "./Dashboard.module.css";\nstyles;\n`,
      ),
    ).toEqual([]);
  });
});

describe("eslint: Next.js route files keep their own names", () => {
  it.each([
    "page",
    "layout",
    "template",
    "loading",
    "error",
    "global-error",
    "not-found",
    "global-not-found",
    "forbidden",
    "unauthorized",
    "default",
  ])("allows %s.tsx under src/app", async (name) => {
    expect(await layoutProblems(`src/app/(app)/dashboard/${name}.tsx`)).toEqual(
      [],
    );
  });

  it("rejects a route file's name outside src/app", async () => {
    expect(await layoutProblems("src/components/Button/page.tsx")).toEqual([
      expect.stringMatching(/Button\/Button\.tsx/),
    ]);
  });
});
