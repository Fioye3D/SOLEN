import fs from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
const api = "https://api.polyhaven.com/";
async function json(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
const log = [];
const catalog = await json(api + "assets?t=textures").catch(() => ({}));
const names = [
  "studio_small_01",
  "studio_small_08",
  ...[
    "cotton",
    "denim",
    "wool",
    "leather",
    "suede",
    "knit",
    "nylon",
    "canvas",
    "mesh fabric",
    "linen",
    "brushed metal",
    "fabric",
  ].map(
    (q) =>
      Object.keys(catalog).find((k) =>
        catalog[k].name.toLowerCase().includes(q),
      ) || q,
  ),
];
for (const name of new Set(names)) {
  try {
    const files = await json(api + "files/" + encodeURIComponent(name));
    const info = catalog[name] || (await json(api + "info/" + name));
    for (const key of [
      "hdri",
      "Diffuse",
      "nor_gl",
      "Rough",
      "AO",
      "Displacement",
    ]) {
      const f = files[key]?.["1k"]?.[key === "hdri" ? "hdr" : "jpg"];
      if (!f || new URL(f.url).hostname !== "dl.polyhaven.org") continue;
      const path =
        "public/" + name + "-" + key + (key === "hdri" ? ".hdr" : ".jpg");
      try {
        const b = fs.existsSync(path)
          ? fs.readFileSync(path)
          : Buffer.from(
              await (
                await fetch(f.url, { signal: AbortSignal.timeout(40000) })
              ).arrayBuffer(),
            );
        if (
          b.length !== f.size ||
          createHash("md5").update(b).digest("hex") !== f.md5
        )
          throw Error("checksum");
        if (key === "hdri") {
          if (!b.toString("ascii", 0, 10).startsWith("#?RADIANCE"))
            throw Error("HDR");
        } else await sharp(b).stats();
        fs.writeFileSync(path, b);
        log.push({
          name,
          path,
          url: f.url,
          author: Object.keys(info.authors || {}),
          license: "CC0",
          licenseURL: "https://polyhaven.com/license",
          commercial: true,
          distribution: true,
          status: "downloaded",
          changes: [],
          md5: f.md5,
        });
      } catch (e) {
        console.log(name, key, e.message);
      }
    }
  } catch (e) {
    console.log(name, e.message);
  }
  if (!log.some((x) => x.name === name))
    log.push({ name, status: "unavailable" });
  fs.writeFileSync(
    "assets-source/downloads.json",
    JSON.stringify(log, null, 2),
  );
}
