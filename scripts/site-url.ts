import fs from "node:fs";
import path from "node:path";

export function getSiteUrl(): string {
  let value = process.env.SITE_URL?.trim();
  if (!value) {
    const envPath = path.resolve(".env");
    if (fs.existsSync(envPath)) {
      const match = fs.readFileSync(envPath, "utf-8").match(/^\s*SITE_URL\s*=\s*(.*?)\s*$/m);
      value = match?.[1]?.replace(/^['"]|['"]$/g, "").trim();
    }
  }
  return (value || "https://rpothin.github.io").replace(/\/+$/, "");
}
