// The component layout (see CODING_STANDARDS.md), shared by the ESLint rule
// local/component-layout and the Stylelint rule local/component-css-layout.
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const APP = path.join("src", "app");

// Next.js names these files itself, in src/app/.
const ROUTE_FILES = new Set([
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
]);

/**
 * `file`'s path from the repo root, wherever the linter runs from.
 *
 * @param {string} file
 */
export function repoPath(file) {
  return path.relative(REPO_ROOT, path.resolve(file));
}

/**
 * Whether `file` is a Next.js route file, such as src/app/(app)/page.tsx.
 *
 * @param {string} file
 */
export function isRouteFile(file) {
  return (
    repoPath(file).startsWith(APP + path.sep) &&
    ROUTE_FILES.has(path.basename(file, ".tsx"))
  );
}

/**
 * Whether `folder` holds a Next.js route file, so its styles are a route's.
 *
 * @param {string} folder
 */
export function isRouteFolder(folder) {
  return [...ROUTE_FILES].some((name) => {
    const file = path.join(folder, `${name}.tsx`);
    return isRouteFile(file) && fs.existsSync(file);
  });
}

/**
 * Whether the component folder holding `file` sits directly in
 * src/components/ or a _components/ folder.
 *
 * @param {string} file
 */
export function isInComponentsFolder(file) {
  const parent = path.dirname(path.dirname(repoPath(file)));
  return (
    parent === path.join("src", "components") ||
    path.basename(parent) === "_components"
  );
}
