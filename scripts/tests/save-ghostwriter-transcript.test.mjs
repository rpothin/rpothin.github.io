import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const script = resolve(dirname(fileURLToPath(import.meta.url)), "..", "save-ghostwriter-transcript.mjs");

function fixture(t) {
    const cwd = mkdtempSync(join(tmpdir(), "ghostwriter-test-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    mkdirSync(join(cwd, "scripts"));
    copyFileSync(script, join(cwd, "scripts", "save-ghostwriter-transcript.mjs"));
    return cwd;
}

function run(root, ...args) {
    return spawnSync(process.execPath, [join(root, "scripts", "save-ghostwriter-transcript.mjs"), ...args], { cwd: root, encoding: "utf8" });
}

test("saves under the repository root when invoked from a subdirectory", (t) => {
    const root = fixture(t);
    const subdirectory = join(root, "nested");
    mkdirSync(subdirectory);
    writeFileSync(join(subdirectory, "input.txt"), "complete transcript");
    const result = spawnSync(process.execPath, [join(root, "scripts", "save-ghostwriter-transcript.mjs"), "nested-run", "input.txt"], { cwd: subdirectory, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(root, ".ghostwriter", "transcripts", "nested-run.md"), "utf8"), "complete transcript");
    assert.throws(() => readFileSync(join(subdirectory, ".ghostwriter", "transcripts", "nested-run.md")));
});
test("saves the supplied transcript unchanged without overwriting", (t) => {
    const cwd = fixture(t);
    const source = join(cwd, "input.txt");
    const transcript = Buffer.from("Author: café\r\nWriter: answer\r\n", "utf8");
    writeFileSync(source, transcript);
    const destination = join(cwd, ".ghostwriter", "transcripts", "my-interview.md");

    const first = run(cwd, "my-interview", source);
    assert.equal(first.status, 0, first.stderr);
    assert.deepEqual(readFileSync(destination), transcript);

    writeFileSync(source, "replacement");
    const second = run(cwd, "my-interview", source);
    assert.notEqual(second.status, 0);
    assert.match(second.stderr, /Transcript not saved/);
    assert.deepEqual(readFileSync(destination), transcript);
});

test("rejects unsafe names, missing or empty input, and write failures", (t) => {
    const cwd = fixture(t);
    const source = join(cwd, "input.txt");
    writeFileSync(source, "content");

    for (const slug of ["../escape", "folder\\escape", "CON", "con", "Upper", "a.md"]) {
        const result = run(cwd, slug, source);
        assert.notEqual(result.status, 0, slug);
        assert.match(result.stderr, /Transcript not saved/);
    }
    assert.notEqual(run(cwd, "missing", join(cwd, "missing.txt")).status, 0);
    writeFileSync(source, " \r\n");
    assert.notEqual(run(cwd, "empty", source).status, 0);

    writeFileSync(source, "content");
    mkdirSync(join(cwd, ".ghostwriter", "transcripts"), { recursive: true });
    mkdirSync(join(cwd, ".ghostwriter", "transcripts", "blocked.md"));
    const blocked = run(cwd, "blocked", source);
    assert.notEqual(blocked.status, 0);
    assert.match(blocked.stderr, /Transcript not saved/);
});
