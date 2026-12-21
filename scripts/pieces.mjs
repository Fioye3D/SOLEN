import fs from "node:fs";
import sharp from "sharp";
import {products,colors} from "../app/data.ts";
fs.mkdirSync("tools/tiles",{recursive:true});
fs.mkdirSync("public/pieces",{recursive:true});
const files = [[0,"form",3,4],[12,"daily",3,4],[24,"more",3,4],
 ...[36,45,54,63,72,81,90,99].map(i=>[i,"pieces-"+i,i===99?2:3,i===99?2:3])];
for(const [first,name,cols,rows] of files) {
 const file="assets-source/"+name+".png";
 const {data:source,info}=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const w=info.width,h=info.height;
 // Find the clearest gutter between neighboring products instead of assuming equal spacing.
 function cuts(length,count,vertical){
  const result=[0];
  for(let n=1;n<count;n++){
    const center=length*n/count;
    let best=Infinity,at=0;
    for(let v=Math.floor(center-length/count*.09);v<center+length/count*.09;v++){
      let score=Math.abs(v-center)*.25;
      for(let u=0;u<(vertical?h:w);u++){
        const i=3*(vertical?u*w+v:v*w+u);
        const ref=3*(vertical?u*w+2:2*w+u);
        score+=Math.max(0,Math.abs(source[i+1]-source[ref+1])-10);
      }
      if(score<best){best=score;at=v}
    }
    result.push(at);
  }
  return [...result,length];
 }
 const xs=cuts(w,cols,true),ys=cuts(h,rows,false);
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const id=first+row*cols+col;
  const input="tools/tiles/"+id+".png";
  const box={left:xs[col]+1,top:ys[row]+1,width:xs[col+1]-xs[col]-2,height:ys[row+1]-ys[row]-2};
  if(process.argv.includes("--extract")){
    await sharp(file).extract(box).png().toFile(input);
    continue;
  }
  const {data,info:{width,height}}=await sharp("tools/high/"+id+".png").removeAlpha().raw().toBuffer({resolveWithObject:true});
  const bg=[0,1,2].map(c=>data[3*(width*10+10)+c]);
  const lum=[],alpha=[];
  for(let i=0;i<data.length;i+=3){
    const d=Math.max(...bg.map((b,k)=>Math.abs(data[i+k]-b)));
    const a=Math.min(1,Math.max(0,(d-6)/10));
    alpha.push(a);
    if(a>.75)lum.push(.28*data[i]+.6*data[i+1]+.12*data[i+2]);
  }
  lum.sort((a,b)=>a-b);
  const mid=lum[Math.floor(lum.length*.5)], range=Math.max(20,lum[Math.floor(lum.length*.95)]-lum[Math.floor(lum.length*.05)]);
  for(const [index,tone] of products[id].palette.entries()){
    const dye=colors[tone].slice(1).match(/../g).map(c=>parseInt(c,16));
    const out=Buffer.from(data);
    if(index)for(let j=0;j<alpha.length;j++){
      const i=j*3;
      if(!alpha[j])continue;
      const value=data[i]*.28+data[i+1]*.6+data[i+2]*.12;
      const fold=Math.tanh((value-mid)/range*1.7);
      for(let k=0;k<3;k++) {
        const target=dye[k]*.91+7+fold*(dye[k]<50?22:37);
        out[i+k]=Math.max(5,Math.min(250,Math.round((1-alpha[j])*data[i+k]+alpha[j]*target)));
      }
    }
    await sharp(out,{raw:{width,height,channels:3}}).extend({top:28,bottom:28,left:26,right:26,background:{r:bg[0],g:bg[1],b:bg[2]}}).webp({quality:96,smartSubsample:true}).toFile("public/pieces/"+id+"-"+tone+".webp");
  }
 }
}
