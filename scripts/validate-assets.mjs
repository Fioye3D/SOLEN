import fs from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
for (const a of JSON.parse(fs.readFileSync("public/manifest.json"))) {
  if (!a.path) continue;
  const b = fs.readFileSync(a.path);
  if (a.md5 && createHash("md5").update(b).digest("hex") !== a.md5)
    throw Error(a.path);
  if (a.path.endsWith(".hdr")) {
    if (!b.toString("ascii", 0, 10).startsWith("#?RADIANCE"))
      throw Error(a.path);
  } else await sharp(b).stats();
  console.log(a.path, b.length);
}
