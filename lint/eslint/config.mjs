import eslintComments from "@eslint-community/eslint-plugin-eslint-comments";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";
import componentLayout from "./component-layout.mjs";

// Layer dependency rules (see docs/adr/0001-four-layer-ddd-architecture.md):
//
//   presentation (src/) ──► application ──► domain ◄── infrastructure
//            │                    │                       ▲
//            │                    ▼                       │
//            └──────────► clientApplication ──────────────┘
//
// clientApplication is the browser's application layer. It only imports the
// browser-safe infrastructure in CLIENT_INFRASTRUCTURE. application may import
// clientApplication's pure helpers (e.g. ClientScanUrlService), so code that
// the server and the browser share lives in one place.
// di/, scripts/ and tests/ have no import restrictions.

/**
 * A pattern of @typescript-eslint/no-restricted-imports.
 *
 * @typedef {{
 *   group?: string[],
 *   regex?: string,
 *   message: string,
 *   allowTypeImports?: boolean,
 * }} ImportPattern
 */

const frameworks = {
  group: [
    "next",
    "next/**",
    "react",
    "react/**",
    "react-dom",
    "react-dom/**",
    "better-auth",
    "better-auth/**",
    "drizzle-orm",
    "drizzle-orm/**",
    "@netlify/**",
    "pg",
    "resend",
  ],
  message: "This layer can't depend on frameworks.",
};

const presentation = { group: ["@/**"], message: "Only src/ imports src/." };
const di = {
  group: ["@di/**"],
  message: "Only presentation gets services from di.",
};
const infrastructure = {
  group: ["@infrastructure/**"],
  message: "Only di wires in infrastructure.",
};

/**
 * Infrastructure that `allowed` doesn't list, with `message`.
 *
 * @param {string[]} allowed
 * @param {string} message
 * @returns {ImportPattern}
 */
function infrastructureExcept(allowed, message) {
  return allowed.length === 0
    ? { group: ["@infrastructure/**"], message }
    : { regex: `^@infrastructure/(?!(${allowed.join("|")})$)`, message };
}

// Where components live (see CODING_STANDARDS.md): a route's or component's
// own components in its _components/, shared ones in src/components/<Name>/.
const componentPlacementPatterns = [
  {
    // Any path into a _components/ folder but the importer's own
    // (./_components/...), whether it goes up, down or through an alias.
    regex: String.raw`^(?!\./_components/)(.*/)?_components(/|$)`,
    message:
      "Import only your own ./_components/. A component used elsewhere moves to src/components/<Name>/ and is imported as @/components/<Name>.",
  },
  {
    regex: String.raw`^(?!\./[^/]+\.module\.css$).*\.module\.css$`,
    message:
      "A component imports only its own CSS module, as ./<Name>.module.css. Repeat the rules it needs instead.",
  },
  {
    group: ["@/components/*/**"],
    message:
      "Import a shared component through its index.ts, as @/components/<Name>.",
  },
];

/**
 * The presentation rules, allowing the infrastructure modules in
 * `allowedInfrastructure` and the Better Auth modules in `allowedBetterAuth`.
 *
 * @param {string[]} allowedInfrastructure
 * @param {string[]} allowedBetterAuth
 * @returns {ImportPattern[]}
 */
function presentationPatterns(
  allowedInfrastructure = [],
  allowedBetterAuth = [],
) {
  return [
    infrastructureExcept(
      allowedInfrastructure,
      "Presentation goes through @clientApplication (in the browser) or @di/container (on the server).",
    ),
    {
      group: [
        "@application/services/**",
        "@application/ports/**",
        "@application/mappers/**",
        "@application/auth/**",
      ],
      message: "Get services from @di/container instead.",
    },
    {
      group: ["@application/dto/**"],
      allowTypeImports: true,
      message: "DTOs are types: use `import type`.",
    },
    {
      regex: `^better-auth(?!/(${allowedBetterAuth.join("|")})$)`,
      message: "Presentation goes through the application layer.",
    },
    {
      group: ["drizzle-orm", "drizzle-orm/**", "@netlify/**", "server-only"],
      message: "Presentation goes through the application layer.",
    },
    ...componentPlacementPatterns,
  ];
}

// The infrastructure that's safe to bundle for the browser.
const CLIENT_INFRASTRUCTURE = ["auth/authClient", "auth/passwordRules"];

const COLOUR_LITERAL =
  "/(^|[^\\w&])#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\\w-])|\\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\(/i";
const COLOUR_PROPERTY = "/(colou?r|^fill|^stroke|^background)$/i";
const NOT_A_COLOUR =
  "/^(var\\(|currentcolor$|transparent$|inherit$|initial$|unset$|none$)/i";
const COLOUR_MESSAGE =
  "Define colours in src/app/global.css and use them through var(--color-…).";
/** @type {import("eslint").Linter.RulesRecord} */
const noColourLiterals = {
  "no-restricted-syntax": [
    "error",
    ...[
      `Literal[value=${COLOUR_LITERAL}]`,
      `TemplateElement[value.raw=${COLOUR_LITERAL}]`,
      `Property[key.name=${COLOUR_PROPERTY}] > Literal.value:not([value=${NOT_A_COLOUR}], [value=${COLOUR_LITERAL}])`,
      `Property[key.value=${COLOUR_PROPERTY}] > Literal.value:not([value=${NOT_A_COLOUR}], [value=${COLOUR_LITERAL}])`,
      `JSXAttribute[name.name=${COLOUR_PROPERTY}] > Literal.value:not([value=${NOT_A_COLOUR}], [value=${COLOUR_LITERAL}])`,
    ].map((selector) => ({ selector, message: COLOUR_MESSAGE })),
  ],
};

/**
 * @param {ImportPattern[]} patterns
 * @returns {import("eslint").Linter.RulesRecord}
 */
function layerRule(patterns) {
  /** @type {"error"} */
  const severity = "error";
  return {
    "@typescript-eslint/no-restricted-imports": [severity, { patterns }],
  };
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    // No rule is silenced in place. A rule that doesn't fit a folder is
    // turned off for it below, with the reason.
    plugins: { "@eslint-community/eslint-comments": eslintComments },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      "@eslint-community/eslint-comments/no-use": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-nocheck": true, "ts-expect-error": true },
      ],
    },
  },
  {
    files: ["domain/**"],
    rules: layerRule([
      presentation,
      di,
      infrastructure,
      { group: ["@application/**"], message: "Domain imports no other layer." },
      { ...frameworks, group: [...frameworks.group, "server-only"] },
    ]),
  },
  {
    files: ["application/**"],
    rules: layerRule([presentation, di, infrastructure, frameworks]),
  },
  {
    // Bundled for the browser by the forms.
    files: [
      "application/dto/**",
      "application/validation/**",
      "application/files/**",
    ],
    rules: layerRule([
      presentation,
      di,
      infrastructure,
      { ...frameworks, group: [...frameworks.group, "server-only"] },
    ]),
  },
  {
    files: ["infrastructure/**"],
    rules: layerRule([presentation, di]),
  },
  {
    // Bundled for the browser by the Client Components that use it.
    files: ["clientApplication/**"],
    rules: layerRule([
      presentation,
      di,
      infrastructureExcept(
        CLIENT_INFRASTRUCTURE,
        "clientApplication only imports browser-safe infrastructure.",
      ),
      {
        group: ["@application/services/**", "@application/ports/**"],
        message: "Application services run on the server.",
      },
      { ...frameworks, group: [...frameworks.group, "server-only"] },
    ]),
  },
  {
    files: ["src/**"],
    rules: layerRule(presentationPatterns()),
  },
  {
    // Each .tsx file holds one component. Its subcomponents live in its
    // _components/ (see CODING_STANDARDS.md).
    files: ["src/**/*.tsx"],
    rules: { "react/no-multi-comp": ["error", { ignoreStateless: false }] },
  },
  {
    // Each component is <Name>/<Name>.tsx (see CODING_STANDARDS.md).
    files: ["src/**/*.tsx"],
    plugins: { local: { rules: { "component-layout": componentLayout } } },
    rules: { "local/component-layout": "error" },
  },
  {
    // Better Auth's route handler serves the module-level `auth` (see
    // docs/adr/0003-better-auth-owns-authentication.md).
    files: ["src/app/api/auth/**"],
    rules: layerRule(presentationPatterns(["auth/betterAuth"], ["next-js"])),
  },
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx}"],
    ignores: ["tests/**"],
    rules: noColourLiterals,
  },
  {
    files: [
      "src/components/MapLibreMap/mapColours.ts",
      "infrastructure/email/templates/**",
    ],
    rules: { "no-restricted-syntax": "off" },
  },
  {
    // Playwright fixtures call `use(...)`, which the hooks rule mistakes for
    // React's `use`. The e2e tests contain no React.
    files: ["tests/e2e/**"],
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Claude Code's worktrees, each a copy of the repo with its own checks.
    ".claude/worktrees/**",
    // Playwright output.
    "test-results/**",
    "playwright-report/**",
    // Coverage and Stryker reports.
    "coverage/**",
    "reports/**",
    ".netlify/**",
  ]),
]);

export default eslintConfig;
