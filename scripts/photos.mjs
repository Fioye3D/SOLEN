import fs from "node:fs";
import sharp from "sharp";
fs.mkdirSync("public/looks", { recursive: true });
for(const pose of ["looks","turn","back"]) for (let index = 0; index < 10; index++) {
  const file = "assets-source/"+pose+"-" + index + ".png";
  if (!fs.existsSync(file)) continue;
  const dest=(id)=>"public/looks/"+(pose==="looks"?"":pose+"-")+String(id).padStart(2,"0")+".webp";
  if(fs.existsSync(dest(index*9+9))&&fs.statSync(dest(index*9+9)).mtimeMs>=fs.statSync(file).mtimeMs)continue;
  const {
    data,
    info: { width: w, height: h },
  } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  function boundaries(len, vertical) {
    return [
      0,
      ...[1, 2].map((k) => {
        let best = 0,
          at = 0;
        for (
          let i = Math.round(len * (k / 3 - 0.04));
          i < len * (k / 3 + 0.04);
          i++
        ) {
          let diff = 0;
          for (let j = 0; j < (vertical ? h : w); j++) {
            const p = vertical ? j * w + i : i * w + j;
            diff += Math.min(
              50,
              Math.abs(data[p] - data[p - (vertical ? 1 : w)]),
            );
          }
          if (diff > best) {
            best = diff;
            at = i;
          }
        }
        return at;
      }),
      len,
    ];
  }
  const ys = boundaries(h, false),
    xs = [0, Math.round(w / 3), Math.round((2 * w) / 3), w];
  console.log(index, w, h, ys);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++) {
      const id = index * 9 + row * 3 + col + 1;
      await sharp(file)
        .extract({
          left: xs[col] + 3,
          top: ys[row] + 2,
          width: xs[col + 1] - xs[col] - 6,
          height: ys[row + 1] - ys[row] - 4,
        })
        .webp({ quality: 94 })
        .toFile(dest(id));
    }
}

fs.writeFileSync("public/poses.json",JSON.stringify(fs.readdirSync("public/looks")))
