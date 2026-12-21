import fs from "node:fs";
import sharp from "sharp";
for (const f of fs.readdirSync("assets-source")) {
  if (f.endsWith(".png") && !/^(looks|back|turn)-/.test(f))
    await sharp("assets-source/" + f)
      .webp({ quality: 90 })
      .toFile("public/" + f.replace(".png", ".webp"));
}
