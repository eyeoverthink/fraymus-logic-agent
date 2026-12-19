import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { assertInsidePathJail, resolveWorkspacePath } from "../src/boundaries/pathJail.mjs";

function makeRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sva-jail-"));
  fs.mkdirSync(path.join(root, "engineering"), { recursive: true });
  fs.writeFileSync(path.join(root, "engineering", "note.md"), "ok", "utf8");
  return root;
}

test("resolveWorkspacePath accepts in-jail relative files", () => {
  const root = makeRoot();
  try {
    const r = resolveWorkspacePath(root, "engineering/note.md");
    assert.equal(r.relPath, "engineering/note.md");
    assert.ok(r.fullPath.startsWith(fs.realpathSync(root)));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("blocks traversal and absolute escapes", () => {
  const root = makeRoot();
  try {
    assert.throws(() => resolveWorkspacePath(root, "../secret.txt"));
    assert.throws(() => resolveWorkspacePath(root, "/etc/passwd"));
    assert.throws(() => assertInsidePathJail(root, "../secret.txt"), /EACCES_PATH_JAIL|traversal|prohibited/i);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("rejects a dangling symlink that points outside the workspace", () => {
  const root = makeRoot();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "sva-out-"));
  try {
    const missing = path.join(outside, "not-created-yet.txt");
    fs.symlinkSync(missing, path.join(root, "dangling"));
    assert.throws(() => resolveWorkspacePath(root, "dangling"), /unresolved symlink/i);
    assert.throws(() => assertInsidePathJail(root, path.join(root, "dangling")), /EACCES_PATH_JAIL|unresolved symlink/i);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

test("accepts a symlink whose target stays inside the workspace", () => {
  const root = makeRoot();
  try {
    fs.symlinkSync(path.join(root, "engineering", "note.md"), path.join(root, "alias.md"));
    const r = resolveWorkspacePath(root, "alias.md");
    assert.equal(r.relPath, "alias.md");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("blocks nested symlink escape", () => {
  const root = makeRoot();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "sva-out-"));
  try {
    fs.writeFileSync(path.join(outside, "passwd"), "nope", "utf8");
    fs.symlinkSync(outside, path.join(root, "link_out"));
    assert.throws(() => resolveWorkspacePath(root, "link_out/passwd"), /symlink escape/i);
    assert.throws(() => resolveWorkspacePath(root, "link_out/new_sub/pwned.txt"), /symlink escape/i);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});
