/** @type {import("stylelint").Config} */
const config = {
  extends: ["stylelint-config-standard", "stylelint-config-css-modules"],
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
    // CSS Modules are read from JS as styles.fooBar, so names are camelCase.
    "selector-class-pattern": [
      "^[a-z][a-zA-Z0-9]*$",
      { message: "Expected class to be camelCase" },
    ],
    "keyframes-name-pattern": [
      "^[a-z][a-zA-Z0-9]*$",
      { message: "Expected keyframes to be camelCase" },
    ],
    // Any <color> value (hex, named, or a colour function) must be a var().
    // currentcolor and transparent aren't palette colours, so they're allowed.
    "value-type-custom-property-required-list": [
      "color",
      { ignoreValues: ["currentcolor", "transparent"] },
    ],
    // Font sizes scale with the user's browser font size, so never px.
    "declaration-property-unit-allowed-list": {
      "font-size": ["rem", "em", "%", "vw", "vh", "vmin", "vmax", "cqi"],
    },
    // A misspelt animation-name fails silently. CSS Modules keep each
    // file's @keyframes local, so the rule can see every name it needs.
    "no-unknown-animations": true,
    "declaration-no-important": true,
    // Modules style through classes: no IDs, no div.foo, no deep chains.
    "selector-max-id": 0,
    // button[aria-disabled] is a real qualifier; div.foo isn't.
    "selector-no-qualifying-type": [true, { ignore: ["attribute"] }],
    "selector-max-compound-selectors": 3,
    "max-nesting-depth": 2,
    "relative-selector-nesting-notation": "explicit",
    "font-weight-notation": "numeric",
    // Work to do belongs in GitHub Issues, not in comments.
    "comment-word-disallowed-list": [["/\\bTODO\\b/i", "/\\bFIXME\\b/i"]],
    "function-url-no-scheme-relative": true,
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
