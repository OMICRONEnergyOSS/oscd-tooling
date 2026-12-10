import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { nodeCommand, runBinaryCapture } from "../dist/core/runBinary.js";

test("runs an executable located in a path containing spaces", () => {
  const dir = mkdtempSync(join(tmpdir(), "oscd space "));
  try {
    const exe = join(dir, process.platform === "win32" ? "node copy.exe" : "node copy");
    copyFileSync(process.execPath, exe);
    chmodSync(exe, 0o755);
    const script = join(dir, "echo args.js");
    writeFileSync(script, "console.log(JSON.stringify(process.argv.slice(2)));");

    const result = runBinaryCapture(exe, [script, "a b", "c"]);

    assert.equal(result.error, undefined, result.stderr);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), ["a b", "c"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("nodeCommand survives a shell when paths and args contain spaces", () => {
  const dir = mkdtempSync(join(tmpdir(), "oscd space "));
  try {
    const script = join(dir, "echo args.js");
    writeFileSync(script, "console.log(JSON.stringify(process.argv.slice(2)));");

    // concurrently runs its command strings through a shell like this
    const result = spawnSync(nodeCommand(script, ["a b", "c"]), {
      shell: true,
      encoding: "utf8"
    });

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), ["a b", "c"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});