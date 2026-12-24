import fs from "node:fs";
const list = [...fs.readdirSync("public").filter(f=>f.startsWith("editorial-")).map(f=>f.slice(0,-5)),"journal","crew","hero", "campaign", "daily", "more", "form"].map((name) => ({
  name,
  path: "public/" + name + ".webp",
  author: "SOLEN concept via OpenAI image generation",
  url: null,
  license: "Generated content",
  licenseURL: "https://openai.com/policies/terms-of-use/",
  commercial: "review before launch",
  distribution: "local demo",
  status: "generated",
  changes: ["WebP conversion"],
}));
if (fs.existsSync("assets-source/downloads.json"))
  list.push(...JSON.parse(fs.readFileSync("assets-source/downloads.json")));
for (const file of fs.readdirSync("public/looks"))
  list.push({
    ...list[0],
    name: file,
    path: "public/looks/" + file,
    changes: ["Grid extraction", "WebP conversion"],
  });
for (const folder of ["pieces","editorial","fits"]) {
  for (const file of fs.readdirSync("public/"+folder).sort()) {
    if (!file.endsWith(".webp")) continue;
    list.push({...list[0], name:file, path:"public/"+folder+"/"+file,
      changes:["Generated from SOLEN catalogue references", "Sheet extraction", "WebP conversion"]});
  }
}
fs.writeFileSync("public/manifest.json", JSON.stringify(list, null, 2));
