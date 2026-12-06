// Collect server test files in Node so npm test does not depend on the shell.
// bash expands server/**/*.test.js to a single directory level (no globstar),
// while Windows leaves the pattern for Node and runs every file. Passing an
// explicit list makes ubuntu-latest and windows-latest execute the same suite.
import { readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serverDir = path.join(rootDir, "server");

function collectTestFiles(dir, out) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      collectTestFiles(full, out);
    } else if (name.endsWith(".test.js")) {
      out.push(full);
    }
  }
}

const files = [];
collectTestFiles(serverDir, files);
files.sort();
if (files.length === 0) {
  console.error("No server/**/*.test.js files found");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...files], {
  cwd: rootDir,
  stdio: "inherit",
  env: process.env,
});
process.exit(result.status === null ? 1 : result.status);
