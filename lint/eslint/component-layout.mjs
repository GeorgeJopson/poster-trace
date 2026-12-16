import fs from "node:fs";
import path from "node:path";
import {
  isInComponentsFolder,
  isRouteFile,
} from "../utils/componentLayout.mjs";

/**
 * Every component in src/ follows the component layout (see
 * CODING_STANDARDS.md): it's `<Name>/<Name>.tsx`, in src/components/ or a
 * _components/ folder, with an index.ts beside it, and imports only
 * `./<Name>.module.css`.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const componentLayout = {
  meta: {
    type: "problem",
    docs: { description: "Enforce the <Name>/<Name>.tsx component layout." },
    schema: [],
    messages: {
      fileName:
        "A component file is named after its folder, as {{folder}}/{{folder}}.tsx. Move this component to its own folder.",
      placement:
        "A component's folder sits directly in src/components/ or a _components/ folder.",
      index:
        "A component's folder has an index.ts (not index.tsx) that exports it.",
      cssModule:
        "A component's CSS module is named after it, as ./{{name}}.module.css.",
    },
  },
  create(context) {
    const file = context.filename;
    const name = path.basename(file, ".tsx");
    const folder = path.basename(path.dirname(file));

    /** @type {import("eslint").Rule.RuleListener} */
    const listener = {
      ImportDeclaration(node) {
        // Lint already allows only ./<X>.module.css; here <X> must be the
        // component's own name.
        const match = /^\.\/([^/]+)\.module\.css$/.exec(
          String(node.source.value),
        );
        if (match && match[1] !== name) {
          context.report({
            node: node.source,
            messageId: "cssModule",
            data: { name },
          });
        }
      },
      Program(node) {
        if (name !== folder) {
          context.report({ node, messageId: "fileName", data: { folder } });
        }
        if (!isInComponentsFolder(file))
          context.report({ node, messageId: "placement" });
        if (!fs.existsSync(path.join(path.dirname(file), "index.ts"))) {
          context.report({ node, messageId: "index" });
        }
      },
    };
    return isRouteFile(file) ? {} : listener;
  },
};

export default componentLayout;
