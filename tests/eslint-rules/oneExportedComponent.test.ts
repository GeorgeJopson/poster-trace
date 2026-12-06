import tsParser from "@typescript-eslint/parser";
import { RuleTester } from "eslint";
import { describe, it } from "vitest";

import oneExportedComponent from "../../eslint-rules/one-exported-component.mjs";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

ruleTester.run("one-exported-component", oneExportedComponent, {
  valid: [
    {
      name: "one exported component with private sub-components",
      code: `
        function Header() { return <h1 />; }
        const Footer = () => <footer />;
        export default function Page() { return <><Header /><Footer /></>; }
      `,
    },
    {
      name: "a component beside an exported helper function",
      code: `
        export function formatName(name: string) { return name.trim(); }
        export default function Name() { return <span />; }
      `,
    },
    {
      name: "a component beside exported PascalCase non-component consts",
      code: `
        export const Sizes = { small: 1, large: 2 };
        export const Labels = buildLabels();
        export default function Name() { return <span />; }
      `,
    },
    {
      name: "one component exported by name beside an exported value",
      code: `
        const Limits = { max: 3 };
        function Dialog() { return <div />; }
        export { Dialog, Limits };
      `,
    },
    {
      name: "a component beside exported types",
      code: `
        export interface DialogProps { open: boolean }
        export type Size = "small" | "large";
        export default function Dialog(props: DialogProps) { return <div />; }
      `,
    },
    {
      name: "one component exported under two names",
      code: `
        function Dialog() { return <div />; }
        export { Dialog };
        export default Dialog;
      `,
    },
    {
      name: "one component declared as an export and exported again by name",
      code: `
        export function Dialog() { return <div />; }
        export { Dialog as Modal };
      `,
    },
  ],
  invalid: [
    {
      name: "two exported function components",
      code: `
        export default function Dialog() { return <div />; }
        export function CloseButton() { return <button />; }
      `,
      errors: [{ messageId: "moreThanOne", line: 3 }],
    },
    {
      name: "an exported const holding an arrow function",
      code: `
        export function Dialog() { return <div />; }
        export const CloseButton = () => <button />;
      `,
      errors: [{ messageId: "moreThanOne", line: 3 }],
    },
    {
      name: "exported consts holding forwardRef, memo and animated calls",
      code: `
        export function Dialog() { return <div />; }
        export const Input = forwardRef((props, ref) => <input ref={ref} />);
        export const Row = React.memo(() => <tr />);
        export const AnimatedPath = animated(Path);
      `,
      errors: [
        { messageId: "moreThanOne", line: 3 },
        { messageId: "moreThanOne", line: 4 },
        { messageId: "moreThanOne", line: 5 },
      ],
    },
    {
      name: "components declared first and exported by name",
      code: `
        function Dialog() { return <div />; }
        const CloseButton = () => <button />;
        export default Dialog;
        export { CloseButton as Close };
      `,
      errors: [{ messageId: "moreThanOne", line: 5 }],
    },
    {
      name: "an anonymous default export beside a named component",
      code: `
        export function CloseButton() { return <button />; }
        export default memo(() => <div />);
      `,
      errors: [{ messageId: "moreThanOne", line: 3 }],
    },
    {
      name: "exported consts wrapped in as, satisfies and non-null assertions",
      code: `
        export function Dialog() { return <div />; }
        export const Input = forwardRef((props, ref) => <input />) as typeof Base;
        export const Row = (() => <tr />) satisfies FC;
        export const Cell = memo(Base)!;
      `,
      errors: [
        { messageId: "moreThanOne", line: 3 },
        { messageId: "moreThanOne", line: 4 },
        { messageId: "moreThanOne", line: 5 },
      ],
    },
  ],
});
