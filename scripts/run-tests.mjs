#!/usr/bin/env node
/**
 * Cross-platform deterministic Node.js test runner for FRAYMUS Logic Agent.
 * Recursively collects every server .test.js file so Linux, macOS, and
 * Windows execute the exact same suite, while forwarding any CLI flags passed
 * via `npm test -- <flags>` directly to `node --test`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";

const ROOT_DIR = process.cwd();
const SERVER_DIR = path.join(ROOT_DIR, "server");

/**
 * Recursively collect every `*.test.js` file under `dir` in deterministic
 * POSIX-normalized sort order so test ordering is identical across OSes.
 *
 * @param {string} dir
 * @param {string[]} acc
 * @returns {string[]}
 */
function collectTestFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTestFiles(fullPath, acc);
    } else if (entry.isFile() && entry.name.endsWith(".test.js")) {
      acc.push(path.relative(ROOT_DIR, fullPath));
    }
  }
  return acc;
}

/**
 * Split caller-supplied CLI args into Node test-runner flags vs explicit test files.
 * Flags (starting with "-") are forwarded before the collected test file list so
 * commands like `npm test -- --test-name-pattern="approval"` work as expected.
 */
function main() {
  const userArgs = process.argv.slice(2);
  const forwardedFlags = [];
  const explicitFiles = [];

  for (let i = 0; i < userArgs.length; i += 1) {
    const arg = userArgs[i];
    if (arg.startsWith("-")) {
      forwardedFlags.push(arg);
      // Forward separate flag value when not using --flag=value form
      if (
        !arg.includes("=") &&
        i + 1 < userArgs.length &&
        !userArgs[i + 1].startsWith("-") &&
        !userArgs[i + 1].endsWith(".test.js")
      ) {
        forwardedFlags.push(userArgs[i + 1]);
        i += 1;
      }
    } else {
      explicitFiles.push(arg);
    }
  }

  const testFiles =
    explicitFiles.length > 0
      ? explicitFiles
      : collectTestFiles(SERVER_DIR).sort((a, b) =>
          a.replace(/\\/g, "/").localeCompare(b.replace(/\\/g, "/"))
        );

  if (testFiles.length === 0) {
    console.error("No *.test.js files found under server/");
    process.exit(1);
  }

  const result = spawnSync(
    process.execPath,
    ["--test", ...forwardedFlags, ...testFiles],
    {
      stdio: "inherit",
      env: process.env,
      windowsHide: true,
    }
  );

  if (result.error) {
    console.error("Failed to launch node --test:", result.error);
    process.exit(1);
  }
  if (result.signal) {
    console.error(`Test runner terminated by signal ${result.signal}`);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

main();
