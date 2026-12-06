/**
 * Colours are defined only in src/app/global.css, as custom properties. Every
 * other stylesheet uses them through `var(--color-…)`, so a colour literal
 * anywhere else is an error.
 *
 * @type {import("stylelint").Config}
 */
const config = {
  // Generated output, which isn't ours to style.
  ignoreFiles: [
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "reports/**",
    "test-results/**",
    "playwright-report/**",
    ".stryker-tmp/**",
    // Claude Code's worktrees, each a copy of the repo.
    ".claude/**",
  ],
  rules: {
    "color-no-hex": true,
    "color-named": "never",
    "function-disallowed-list": [
      "rgb",
      "rgba",
      "hsl",
      "hsla",
      "hwb",
      "lab",
      "lch",
      "oklab",
      "oklch",
      "color",
    ],
  },
  overrides: [
    {
      files: ["src/app/global.css"],
      rules: {
        "color-no-hex": null,
        "color-named": null,
        "function-disallowed-list": null,
      },
    },
  ],
};

export default config;
