// Loaded into the Netlify CLI by scripts/netlify.sh when this checkout is a
// git worktree.
//
// The CLI takes the project root to be the nearest folder up that contains a
// `.git` *directory*. In a worktree `.git` is a file, so for one inside the
// main checkout (.claude/worktrees/<name>/) the CLI carries on up and uses the
// main checkout instead: its database, its migrations and its functions.
// Report this worktree's `.git` as a directory, so the search stops here.
import fs from "node:fs";
import path from "node:path";

const gitFile = path.join(process.env.NETLIFY_WORKTREE_ROOT, ".git");

function asDirectory(file, stats) {
  if (stats && path.resolve(String(file)) === gitFile) {
    stats.isDirectory = () => true;
    stats.isFile = () => false;
  }
  return stats;
}

const { stat } = fs.promises;
fs.promises.stat = async (file, options) =>
  asDirectory(file, await stat(file, options));

const { statSync } = fs;
fs.statSync = (file, options) => asDirectory(file, statSync(file, options));
