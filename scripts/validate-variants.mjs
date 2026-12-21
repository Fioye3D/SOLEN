import sharp from "sharp";
import fs from "node:fs";
import assert from "node:assert/strict";
import {products} from "../app/data.ts";
const looks=JSON.parse(fs.readFileSync("app/looks.tsx","utf8").split("looks = ")[1].split(";")[0].replace(/,\s*\]/g,"]"));
let count=0;
for(const [i,look] of looks.entries()){
 const ids=[22,23,83,84].includes(i)?[look[0],look[0]]:look;
 for(const prefix of ["","turn-","back-"]){
  const key=prefix+String(i+1).padStart(2,"0");
  const file="public/variants/"+key;
  const {width,height}=await sharp("public/looks/"+key+".webp").metadata();
  const mask=await sharp(file+".png").greyscale().raw().toBuffer();
  assert.equal(mask.length,width*height);
  for(const [j,id] of ids.entries()){
   const owner=64*(j+1);
   if(!mask.includes(owner)){console.log("Hidden",key,products[id].name);continue;}
   for(const color of products[id].palette.slice(1)){
    const {data,info}=await sharp(file+"-"+j+"-"+color+".webp").ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,width);
    assert.equal(info.height,height);
    for(let k=0;k<mask.length;k++)if((data[k*4+3]>0)!==(mask[k]===owner))throw Error(key+" "+color+" crosses a garment boundary");
    count++;
   }
  }
 }
}
console.log(count,"variants match their individual layers");
