// news-image-20261206 entrypoint (Node 22, standard library only).
//
// Copy-only: the entry image is committed in this repo as entry.png, and
// this program copies it to $MAKEFUN_OUTPUT_DIR/entry.png. It never runs
// compose.py, never writes into the repo, and never reads the working
// directory — every path is resolved from this file's own location, so the
// grader can run it from any cwd (a past edition was rejected because its
// entrypoint shelled out to a script that wrote into a read-only repo).
//
// Local rehearsal:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync } from "node:fs";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const source = join(repoRoot, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outDir, "entry.png");

// Gate check, done before the copy: the file must be a whole PNG of at
// most 1 MiB. The header is the 8-byte PNG signature; the size is the
// file's byte count. Anything off is reported on stderr and the run fails.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1048576;

if (!existsSync(source)) {
  console.error(`main.ts: ${source} is missing from the repo`);
  process.exit(1);
}
const bytes = readFileSync(source);
if (bytes.length > MAX_BYTES) {
  console.error(`main.ts: entry.png is ${bytes.length} bytes (max ${MAX_BYTES})`);
  process.exit(1);
}
if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
  console.error("main.ts: entry.png does not start with the PNG signature");
  process.exit(1);
}

// The copy itself: read the committed bytes, write fresh bytes to the
// output directory. mkdirSync covers a fresh output dir; the write is a
// plain file write, so the grader's read-only repo mount is untouched.
mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Self-check: read back what was written and confirm it is byte-identical
// to the committed image, so a partial write can never pass silently.
const written = readFileSync(target);
if (!written.equals(bytes)) {
  console.error("main.ts: output differs from the committed entry.png");
  process.exit(1);
}
console.error(`main.ts: copied entry.png (${bytes.length} bytes) to ${target}`);
