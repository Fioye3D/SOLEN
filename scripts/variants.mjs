import fs from "node:fs";
import sharp from "sharp";
import {products, colors} from "../app/data.ts";

const looks = JSON.parse(fs.readFileSync("app/looks.tsx","utf8").split("looks = ")[1].split(";")[0].replace(/,\s*\]/g,"]"));
const root="public/variants";
fs.mkdirSync(root,{recursive:true});

// Snap uncertain outlines to nearby photographic edges. Keep one owner per pixel.
function refine(raw,rgb,w,h) {
  const labels=Buffer.from(raw);
  const votes=new Float32Array(4);
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++) {
    const i=y*w+x, c=raw[i];
    if(x>=5&&x<w-5&&y>=5&&y<h-5&&[1,-1,w,-w,4,-4,4*w,-4*w].every(d=>raw[i+d]===c)) continue;
    votes.fill(0);
    for(let dy=-5;dy<=5;dy++) for(let dx=-5;dx<=5;dx++) {
      if(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
      const j=i+dy*w+dx;
      const distance=Math.abs(rgb[3*i]-rgb[3*j])+Math.abs(rgb[3*i+1]-rgb[3*j+1])+Math.abs(rgb[3*i+2]-rgb[3*j+2]);
      votes[raw[j]/64]+=1/((1+(dx*dx+dy*dy)/14)*(1+(distance/49)**2));
    }
    labels[i]=64*votes.indexOf(Math.max(...votes));
  }
  return labels;
}

// The openings in this cape expose narrow slivers of shirt around the shoulders.
const paths={
 "73":"M162 64L181 78L196 64L181 95Z M136 84L134 105L115 140L119 103Z M223 85L243 105L246 137L229 111Z M116 196L144 200L165 188L181 172L204 176L211 194L241 191L242 249Q236 242 221 243L220 220Q214 239 183 236L182 218L179 237Q148 239 135 219L138 244Q125 242 116 250L114 226Z",
 "turn-73":"M162 58L186 77L200 92L183 82Z M133 87Q150 76 152 106L119 159Z M206 97L215 101L217 127Z M118 197Q168 220 205 176L210 245L198 245L148 212L131 243L132 254L106 254Z M219 205L249 196L266 225L253 239Z",
 "back-73":"M136 86L135 102L117 136L120 101Z M222 82L241 96L247 140L226 112Z M114 222L143 215L151 207L210 206L220 219L247 225L244 249L230 247L226 224Q220 244 203 242L149 242L133 224L130 246L117 248Z"
};
async function shirt(key,labels,rgb,w,h) {
  const stencil=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><path fill="white" d="'+paths[key]+'"/></svg>')).ensureAlpha().raw().toBuffer();
  for(let i=0;i<labels.length;i++){
    const y=Math.floor(i/w),x=i%w;
    if(labels[i]===128)labels[i]=y<220?64:0;
    const r=rgb[i*3],g=rgb[i*3+1],b=rgb[i*3+2];
    if(stencil[4*i+3]>24 && g>39 && r-g<36 && g-b<35)labels[i]=128;
    if(key==="73" && y>190 && y<235 && x>115 && x<241 && g>55 && r-g<35)labels[i]=128;
    if(key==="73"&&y>221&&y<237&&x>133&&x<222&&g>75)labels[i]=128;
  }
}

let files=0;
for(const f of fs.readdirSync("public/looks").filter(f=>f.endsWith(".webp"))){
 const key=f.slice(0,-5),n=Number(key.slice(-2));
 if(process.argv[2]&&n!==Number(process.argv[2]))continue;
 const ids=[23,24,84,85].includes(n)?[looks[n-1][0],looks[n-1][0]]:looks[n-1];
 const {data:rgb,info:{width:w,height:h}}=await sharp("public/looks/"+f).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const raw=await sharp("public/masks/"+key+".png").greyscale().raw().toBuffer();
 if(raw.length!==w*h)throw Error(key);
 const labels=refine(raw,rgb,w,h);
 if(n===73)await shirt(key,labels,rgb,w,h);
 await sharp(labels,{raw:{width:w,height:h,channels:1}}).png().toFile(root+"/"+key+".png");
 for(const [index,id] of ids.entries()){
   const points=[], light=[];
   for(let i=0;i<w*h;i++)if(labels[i]===(index+1)*64){
     points.push(i);light.push(rgb[3*i]*.25+rgb[3*i+1]*.6+rgb[3*i+2]*.15);
   }
   if(!points.length)continue;
   const sorted=[...light].sort((a,b)=>a-b), mid=sorted[sorted.length>>1];
   const spread=Math.max(17,sorted[Math.floor(.9*sorted.length)]-sorted[Math.floor(.1*sorted.length)]);
   for(const color of products[id].palette.slice(1)){
     const channels=colors[color].slice(1).match(/../g).map(c=>parseInt(c,16));
     const neutral=channels.reduce((a,b)=>a+b)/3;
     const shade=channels.map(c=>.82*c+.18*neutral);
     const out=Buffer.alloc(w*h*4);
     for(let j=0;j<points.length;j++){
       const i=points[j],v=(light[j]-mid)/spread;
       const exposure=Math.tanh(v*1.35);
       const detail=n===73&&index===1 ? 5+Math.max(-22,Math.min(26,(light[j]-mid)*.32)) : exposure*(neutral<55?17:neutral>190?31:29);
       for(let k=0;k<3;k++)out[4*i+k]=Math.round(Math.max(6,Math.min(238,shade[k]*.92+7+detail)));
       out[4*i+3]=255;
     }
     await sharp(out,{raw:{width:w,height:h,channels:4}}).webp({quality:95,alphaQuality:100,effort:2}).toFile(root+"/"+key+"-"+index+"-"+color+".webp");
     files++;
   }
 }
}
console.log(files,"garment assets written");
