import assert from "node:assert/strict";
import test from "node:test";
import { buildRedactedErrorReport } from "../src/policy/errorReport.mjs";

test("strips home/workspace paths and bearer tokens", () => {
  const rawStack = [
    "Error: boom",
    "    at run (/Users/example/vault/x.js:10:2)",
    "    at load (/home/example/app/server.js:4:1)",
    "    at win (C:\\Users\\example\\app\\index.js:1:1)",
    "Authorization: Bearer " + "sk-" + "liveexampletokenvalue",
    "workspace /tmp/sva-workspace/secret.txt",
  ].join("\n");
  const r = buildRedactedErrorReport({
    rawStack,
    envKeys: ["FRAYMUS_ACCESS_KEY"],
    workspaceRoot: "/tmp/sva-workspace",
  });
  assert.equal(r.sanitizedStack.includes("/Users/example"), false);
  assert.equal(r.sanitizedStack.includes("/home/example"), false);
  assert.equal(r.sanitizedStack.includes("C:\\Users\\example"), false);
  assert.equal(r.sanitizedStack.includes("/tmp/sva-workspace"), false);
  assert.equal(r.sanitizedStack.includes("sk-liveexampletokenvalue"), false);
  assert.equal(r.sanitizedStack.includes("$1"), false);
  assert.match(r.sanitizedStack, /Bearer \[REDACTED_BEARER\]/);
  assert.ok(r.redactedPaths >= 1);
  assert.ok(r.redactedSecrets >= 1);
  assert.equal(r.reportDigest.length, 64);
});

test("redacts quoted environment values and keeps the variable name", () => {
  const r = buildRedactedErrorReport({
    rawStack: 'DB_PASSWORD="sensitive value" token=abcd',
    envKeys: ["DB_PASSWORD"],
    workspaceRoot: "",
  });
  assert.equal(r.sanitizedStack.includes("sensitive value"), false);
  assert.match(r.sanitizedStack, /DB_PASSWORD=\[REDACTED_ENV\]/);
  assert.equal(r.sanitizedStack.includes("$1"), false);
});
