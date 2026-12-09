import fs from "node:fs";
import path from "node:path";
import stylelint from "stylelint";
import { ROUTE_FILES } from "../eslint-rules/component-layout.mjs";

const ruleName = "local/component-css-layout";

const messages = stylelint.utils.ruleMessages(ruleName, {
  fileName: (folder) =>
    `A component's CSS module is named after its folder, as ${folder}/${folder}.module.css.`,
  placement:
    "A component's CSS module sits in its component's folder, directly in src/components/ or a _components/ folder.",
});

/** Whether `folder` holds a Next.js route file, so its styles are a route's. */
function isRouteFolder(folder) {
  return [...ROUTE_FILES].some((name) =>
    fs.existsSync(path.join(folder, `${name}.tsx`)),
  );
}

/**
 * Every component's CSS module in src/ follows the component layout (see
 * CODING_STANDARDS.md): it's `<Name>/<Name>.module.css`, in a component's
 * folder directly in src/components/ or a _components/ folder. A route's
 * styles, beside its page.tsx or layout.tsx, are exempt.
 *
 * @type {import("stylelint").Rule}
 */
const rule = (primary) => (root, result) => {
  if (!stylelint.utils.validateOptions(result, ruleName, { actual: primary })) {
    return;
  }
  const file = root.source?.input.file;
  if (!file?.endsWith(".module.css")) return;
  const relative = path.relative(process.cwd(), file);
  if (!relative.startsWith(`src${path.sep}`)) return;
  if (
    relative.startsWith(path.join("src", "app") + path.sep) &&
    isRouteFolder(path.dirname(file))
  ) {
    return;
  }

  const report = (message) =>
    stylelint.utils.report({ ruleName, result, node: root, message });
  const name = path.basename(file, ".module.css");
  const folder = path.basename(path.dirname(file));
  // The folder that holds the component's folder.
  const parent = path.dirname(path.dirname(relative));
  if (name !== folder) report(messages.fileName(folder));
  if (
    parent !== path.join("src", "components") &&
    path.basename(parent) !== "_components"
  ) {
    report(messages.placement);
  }
};

rule.ruleName = ruleName;
rule.messages = messages;

export default stylelint.createPlugin(ruleName, rule);
