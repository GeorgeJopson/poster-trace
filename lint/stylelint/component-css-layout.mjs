import path from "node:path";
import stylelint from "stylelint";
import {
  isInComponentsFolder,
  isRouteFolder,
  repoPath,
} from "../utils/componentLayout.mjs";

const ruleName = "local/component-css-layout";

const messages = stylelint.utils.ruleMessages(ruleName, {
  fileName: (folder) =>
    `A component's CSS module is named after its folder, as ${folder}/${folder}.module.css.`,
  placement:
    "A component's CSS module sits in its component's folder, directly in src/components/ or a _components/ folder.",
});

/**
 * Every component's CSS module in src/ follows the component layout (see
 * CODING_STANDARDS.md): it's `<Name>/<Name>.module.css`, in a component's
 * folder directly in src/components/ or a _components/ folder. A route's
 * styles, beside its page.tsx or layout.tsx, are exempt.
 *
 * @param {boolean} primary
 */
const checkComponentCssLayout = (primary) => {
  /**
   * @param {import("postcss").Root} root
   * @param {import("stylelint").PostcssResult} result
   */
  return (root, result) => {
    if (
      !stylelint.utils.validateOptions(result, ruleName, { actual: primary })
    ) {
      return;
    }
    const file = root.source?.input.file;
    if (!file?.endsWith(".module.css")) return;
    if (!repoPath(file).startsWith(`src${path.sep}`)) return;
    if (isRouteFolder(path.dirname(file))) return;

    /** @param {string} message */
    const report = (message) =>
      stylelint.utils.report({ ruleName, result, node: root, message });
    const name = path.basename(file, ".module.css");
    const folder = path.basename(path.dirname(file));
    if (name !== folder) report(messages.fileName(folder));
    if (!isInComponentsFolder(file)) report(messages.placement);
  };
};

/** @type {import("stylelint").Rule} */
const componentCssLayout = Object.assign(checkComponentCssLayout, {
  ruleName,
  messages,
});

export default stylelint.createPlugin(ruleName, componentCssLayout);
