import { spawnSync } from "node:child_process";

const limit = 5 * 1024 * 1024;
const audioExtensions = /\.(?:aac|aif|aiff|flac|m4a|mp3|oga|ogg|opus|wav|wma)$/i;
const legacyAudio = new Map([
  ["content/posts/06-managed-identity-for-dataverse-plug-ins.mp3", "2938cb4b459969568fc3a4ac210ed8f7e2db3a95"],
  ["content/posts/07-building-secure-and-responsible-generative-ai-solutions.m4a", "108cae9e8317d2d26541337de4377f9bd2ebf57c"],
  ["content/posts/08-microsoft-purview-the-data-guardian.m4a", "faea3999ea9b7cc3f14dc64b6312fa7887dc418a"],
  ["content/posts/09-microsoft-sentinel-the-watchtower.m4a", "124429c6e29c2ec566daab93b7b26012ed989b87"],
]);

function git(args, input) {
  const result = spawnSync("git", args, { input, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error || result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.error?.message ?? result.stderr}`);
  }
  return result.stdout;
}

try {
  const entries = git(["ls-files", "--stage", "-z"])
    .split("\0")
    .filter(Boolean)
    .map((entry) => {
      const tab = entry.indexOf("\t");
      const [mode, oid, stage] = entry.slice(0, tab).split(" ");
      if (tab < 0 || !mode || !oid || stage !== "0") {
        throw new Error("Cannot check audio while the Git index has unmerged or invalid entries.");
      }
      return { oid, path: entry.slice(tab + 1) };
    })
    .filter(({ path }) => audioExtensions.test(path));

  if (entries.length > 0) {
    const sizes = git(["cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)"], `${entries.map(({ oid }) => oid).join("\n")}\n`)
      .trimEnd()
      .split("\n");
    if (sizes.length !== entries.length) throw new Error("Could not inspect every audio blob.");

    const violations = entries.filter(({ oid, path }, index) => {
      const [actualOid, type, size] = sizes[index].split(" ");
      if (actualOid !== oid || type !== "blob" || !/^\d+$/.test(size ?? "")) {
        throw new Error(`Could not inspect tracked audio: ${path}`);
      }
      return Number(size) > limit && legacyAudio.get(path) !== oid;
    });

    if (violations.length) {
      console.error(`Tracked audio exceeds 5 MiB:\n${violations.map(({ path }) => `  ${path}`).join("\n")}\nHost new audio as a GitHub Release asset instead; see docs/audio.md.`);
      process.exitCode = 1;
    } else {
      console.log("Tracked audio size check passed.");
    }
  } else {
    console.log("Tracked audio size check passed.");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
