#!/usr/bin/env node
// Uploads the ARG "recovered files" to Netlify Blobs (store: arg-files).
//
//   npm run arg:upload                 upload every file listed in src/data/arg.ts
//   npm run arg:upload -- memo.txt     upload just one (or a few)
//
// Files are read from the git-ignored arg-files/ folder, using the `file`
// names from the manifest. Re-run any time you edit a file — no redeploy needed.
// One-time setup: `npx netlify login` then `npx netlify link`.

import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { flattenArgFiles } from "../src/data/arg.ts";

const ROOT = new URL("..", import.meta.url).pathname;
const DIR = join(ROOT, "arg-files");
const only = process.argv.slice(2);

const state = join(ROOT, ".netlify", "state.json");
const linked = existsSync(state) && JSON.parse(readFileSync(state, "utf8")).siteId;
if (!linked) {
  console.error("This folder isn't linked to your Netlify site yet. Run once:\n\n  npx netlify login\n  npx netlify link\n");
  process.exit(1);
}

const files = flattenArgFiles().filter((f) => !only.length || only.includes(f.file));
if (only.length && files.length !== only.length) {
  const known = new Set(files.map((f) => f.file));
  console.error(`Not in the manifest (src/data/arg.ts): ${only.filter((f) => !known.has(f)).join(", ")}`);
  process.exit(1);
}

const missing = files.filter((f) => !existsSync(join(DIR, f.file)));
const ready = files.filter((f) => existsSync(join(DIR, f.file)));

for (const f of ready) {
  process.stdout.write(`uploading ${f.file.padEnd(28)} (${f.name}, phase ${f.phase}) … `);
  execFileSync("npx", ["-y", "netlify-cli", "blobs:set", "arg-files", f.file, "--input", join(DIR, f.file), "--force"], {
    cwd: ROOT,
    stdio: ["ignore", "ignore", "inherit"],
  });
  console.log("done");
}

console.log(`\n${ready.length} uploaded.`);
if (missing.length) {
  console.log(`Not found in arg-files/ (skipped): ${missing.map((f) => f.file).join(", ")}`);
}
