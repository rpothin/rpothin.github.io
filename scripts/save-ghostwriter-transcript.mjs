import { constants, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [slug, source, ...extra] = process.argv.slice(2);
const reservedName = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

try {
    if (!slug || !source || extra.length || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || reservedName.test(slug)) {
        throw new Error("Usage: node scripts/save-ghostwriter-transcript.mjs <kebab-case-slug> <complete-transcript-file>");
    }

    const transcript = readFileSync(source);
    if (transcript.length === 0 || !transcript.toString("utf8").trim()) {
        throw new Error("The transcript file is empty.");
    }

    const ghostwriter = join(dirname(dirname(fileURLToPath(import.meta.url))), ".ghostwriter");
    const transcripts = join(ghostwriter, "transcripts");
    for (const directory of [ghostwriter, transcripts]) {
        try {
            mkdirSync(directory);
        } catch (error) {
            if (error.code !== "EEXIST") throw error;
        }
        if (!lstatSync(directory).isDirectory()) {
            throw new Error(`Not a regular directory: ${directory}`);
        }
    }

    const destination = join(transcripts, `${slug}.md`);
    writeFileSync(destination, transcript, { flag: constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY });
    console.log(`Saved transcript to ${destination}`);
} catch (error) {
    console.error(`Transcript not saved: ${error.message}`);
    process.exitCode = 1;
}
