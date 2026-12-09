import componentCssLayout from "./stylelint-rules/component-css-layout.mjs";

/** @type {import("stylelint").Config} */
const config = {
  extends: ["stylelint-config-standard", "stylelint-config-css-modules"],
  plugins: [componentCssLayout],
  ignoreFiles: [
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "reports/**",
    "test-results/**",
    "playwright-report/**",
    ".stryker-tmp/**",
    ".claude/**",
  ],
  rules: {
    "selector-class-pattern": [
      "^[a-z][a-zA-Z0-9]*$",
      { message: "Expected class to be camelCase" },
    ],
    "keyframes-name-pattern": [
      "^[a-z][a-zA-Z0-9]*$",
      { message: "Expected keyframes to be camelCase" },
    ],
    "value-type-custom-property-required-list": [
      "color",
      { ignoreValues: ["currentcolor", "transparent"] },
    ],
    "declaration-property-unit-allowed-list": {
      "font-size": ["rem", "em", "%", "vw", "vh", "vmin", "vmax", "cqi"],
    },
    "no-unknown-animations": true,
    "declaration-no-important": true,
    "selector-max-id": 0,
    "selector-no-qualifying-type": [true, { ignore: ["attribute"] }],
    "selector-max-compound-selectors": 3,
    "max-nesting-depth": 2,
    "relative-selector-nesting-notation": "explicit",
    "font-weight-notation": "numeric",
    "comment-word-disallowed-list": [
      ["/\\bTODO\\b/i", "/\\bFIXME\\b/i"],
      { message: "Track work to do in GitHub Issues, not in comments" },
    ],
    "function-url-no-scheme-relative": true,
    // Each component's CSS module is <Name>/<Name>.module.css (see
    // CODING_STANDARDS.md).
    "local/component-css-layout": true,
  },
  overrides: [
    {
      files: ["src/app/global.css"],
      rules: {
        "value-type-custom-property-required-list": null,
      },
    },
  ],
};

export default config;
