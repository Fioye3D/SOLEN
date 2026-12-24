import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";
import {products} from "../app/data.ts";

const source = fs.readFileSync("app/looks.tsx","utf8");
const looks = JSON.parse(source.split("looks = ")[1].split(";")[0].replace(/,\s*\]/g,"]"));
const expected = new Set();
for(const [n,look] of looks.entries()){
  const parts = [22,23,83,84].includes(n) ? [look[0],look[0]] : look;
  const combos = parts.reduce((rows,id)=>rows.flatMap(r=>products[id].palette.map(c=>[...r,c])),[[]]);
  for(const colors of combos.slice(1)){
    expected.add(String(n+1).padStart(2,"0")+"-"+colors.join("-")+".webp");
  }
}
const files = fs.readdirSync("public/fits").filter(f=>f.endsWith(".webp"));
assert.deepEqual(new Set(files),expected);
for(const file of files){
  const image = sharp("public/fits/"+file);
  const {width,height}=await image.metadata();
  assert.ok(width>=320 && height>=420 && Math.abs(width/height-.75)<.07,file);
  await image.resize(80).raw().toBuffer();
}
console.log(files.length,"on-model photos verified for",looks.length,"looks");
