import fs from "node:fs/promises";
import sharp from "sharp";

// Match the space around contained photos to the studio backdrop without cropping garments.
const frames = {};
for (const file of (await fs.readdir("public/pieces")).sort()) {
  if (!file.endsWith(".webp")) continue;
  const pixels = await sharp("public/pieces/"+file).resize(12,12,{fit:"fill"}).removeAlpha().raw().toBuffer();
  const color = (i) => "#" + pixels.subarray(3*i,3*i+3).toString("hex");
  frames[file] = [color(0),color(132)];
}
await fs.writeFile("app/frames.json", JSON.stringify(frames,null,2)+"\n");
