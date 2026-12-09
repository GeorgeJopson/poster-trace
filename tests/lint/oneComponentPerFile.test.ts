import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint();

const COMPONENT = "src/components/Example/Example.tsx";

/** The rule ids lint reports for `code`, as the file at `file`. */
async function ruleIds(code: string, file = COMPONENT) {
  const [result] = await eslint.lintText(code, { filePath: file });
  return result.messages.map(({ ruleId }) => ruleId);
}

describe("lint: one component per .tsx file", () => {
  it.each([
    [
      "an unexported sub-component",
      `function Title() { return <h1 />; }
export default function Example() { return <Title />; }
`,
    ],
    [
      "a second exported component",
      `export function Title() { return <h1 />; }
export default function Example() { return <div />; }
`,
    ],
    [
      "an arrow-function sub-component",
      `const Title = () => <h1 />;
export default function Example() { return <Title />; }
`,
    ],
  ])("rejects %s", async (_, code) => {
    expect(await ruleIds(code)).toContain("react/no-multi-comp");
  });

  it.each([
    [
      "one component",
      `export default function Example() { return <div />; }
`,
    ],
    [
      "one component beside a helper and types",
      `export type ExampleProps = { name: string };
export function formatName(name: string) { return name.trim(); }
export default function Example({ name }: ExampleProps) {
  return <div>{formatName(name)}</div>;
}
`,
    ],
  ])("allows %s", async (_, code) => {
    expect(await ruleIds(code)).not.toContain("react/no-multi-comp");
  });
});
