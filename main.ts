// Cutest Dog Picture Showdown — one AI-generated cute dog picture.
// The program writes the picture to $MAKEFUN_OUTPUT_DIR/entry.png, where the
// sealed scorer gates it (a whole PNG, at most 1 MiB, at most 1024x1024) and
// the house judge compares it pairwise against the other entries. After
// writing, it reads the file back and verifies the bytes are identical to
// the picture shipped in this repository and within the size gate.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = join(
  dirname(fileURLToPath(import.meta.url)),
  "assets",
  "dog.png",
);
const PNG_MAGIC = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const entryPath = join(outputDir, "entry.png");
mkdirSync(outputDir, { recursive: true });
copyFileSync(SOURCE, entryPath);

// Read the file back and verify what was actually written.
const source = readFileSync(SOURCE);
const written = readFileSync(entryPath);
if (!written.equals(source)) {
  console.error("entry.png mismatch: written bytes differ from assets/dog.png");
  process.exit(1);
}
if (!written.subarray(0, 8).equals(PNG_MAGIC)) {
  console.error("entry.png is not a PNG file");
  process.exit(1);
}
if (written.length > 1048576) {
  console.error(`entry.png is ${written.length} bytes, over the 1 MiB gate`);
  process.exit(1);
}

// Parse the PNG header and verify the picture's dimensions: the first chunk
// after the 8-byte signature must be IHDR, whose first two 4-byte fields
// are the width and height in pixels (big-endian). The entry picture is
// 1024x800, which also keeps it inside the at-most-1024x1024 gate.
if (written.length < 33 || written.subarray(12, 16).toString("ascii") !== "IHDR") {
  console.error("entry.png has no IHDR chunk where the PNG header expects it");
  process.exit(1);
}
const width = written.readUInt32BE(16);
const height = written.readUInt32BE(20);
if (width !== 1024 || height !== 800) {
  console.error(
    `entry.png is ${width}x${height}, expected the entry picture at 1024x800`,
  );
  process.exit(1);
}
console.log(`entry.png verified (${written.length} bytes, exact match, ${width}x${height})`);
