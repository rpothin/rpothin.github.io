import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const script = fileURLToPath(new URL("./check-audio-size.mjs", import.meta.url));

test("checks staged audio blobs against the size limit", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "audio-guard-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: dir });
  const check = () => spawnSync(process.execPath, [script], { cwd: dir, encoding: "utf8" });
  git("init", "-q");

  writeFileSync(path.join(dir, "large.MP3"), Buffer.alloc(5 * 1024 * 1024 + 1));
  assert.equal(check().status, 0, "untracked audio is not checked");
  git("add", "large.MP3");
  const large = check();
  assert.equal(large.status, 1);
  assert.match(large.stderr, /large\.MP3/);

  writeFileSync(path.join(dir, "large.MP3"), Buffer.alloc(5 * 1024 * 1024));
  assert.equal(check().status, 1, "the check uses staged, not working-tree content");
  git("add", "large.MP3");
  assert.equal(check().status, 0, "the exact limit is allowed");

  writeFileSync(path.join(dir, "video.webm"), Buffer.alloc(5 * 1024 * 1024 + 1));
  git("add", "video.webm");
  assert.equal(check().status, 0, "video containers are not treated as audio");

  const legacyPath = "content/posts/06-managed-identity-for-dataverse-plug-ins.mp3";
  mkdirSync(path.join(dir, "content", "posts"), { recursive: true });
  writeFileSync(path.join(dir, legacyPath), Buffer.alloc(5 * 1024 * 1024 + 1));
  git("add", legacyPath);
  const replacement = check();
  assert.equal(replacement.status, 1, "a different large blob at a legacy path is rejected");
  assert.ok(replacement.stderr.includes(legacyPath));
});
