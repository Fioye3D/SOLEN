const sharp=require('sharp'),fs=require('fs');
(async()=>{for(const [src,dest] of [['tools/tiles','tools/high'],['public/looks','public/hd']]){
fs.mkdirSync(dest,{recursive:true})
for(const f of fs.readdirSync(src)){
 const s=sharp(src+'/'+f),{width}=await s.metadata()
 await s.resize({width:width*2,kernel:'lanczos3'}).sharpen({sigma:1,m1:.7,m2:1.3}).toFormat(f.endsWith('png')?'png':'webp',{quality:95}).toFile(dest+'/'+f)
}
}})()

