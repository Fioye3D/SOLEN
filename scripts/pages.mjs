import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";
import ts from "typescript";
import {products} from "../app/data.ts";

const require=createRequire(import.meta.url);
const {webpack}=require("next/dist/compiled/webpack/webpack");
const out=path.resolve("tools/pages"), temp=path.resolve("tools/pages-src");
for(const dir of [out,temp]) fs.mkdirSync(dir,{recursive:true});
const write=(name,data)=>fs.writeFileSync(path.join(out,name),data);
fs.cpSync("public",out,{recursive:true});
fs.cpSync(".next/static/media",out+"/_next/static/media",{recursive:true});
let css=fs.readdirSync(".next/static/css").filter(x=>x.endsWith(".css")).map(x=>fs.readFileSync(".next/static/css/"+x,"utf8")).join("\n");
if (!css.includes(".viewerFrame")) css += fs.readFileSync("app/shop.css","utf8");
write("shop.css",css.replaceAll("url(/","url(/SOLEN/"));
write(".nojekyll","");
const setup=`
import React from 'react';
const base='/SOLEN';
function asset(url){
 if(!url?.startsWith('/'))return url;
 if(url.startsWith('/api/portrait?'))return base+url.split('src=')[1];
 return base+url;
}
function element(type,props,...children){
 if(typeof type==='string'&&props){
   if(props.src)props.src=asset(props.src);
   if(props.href?.startsWith('/')){
     if(props.href.startsWith('/api/portrait?')){
       const photo=asset(props.href);
       props.href=base+'/portrait.html?file='+encodeURIComponent(photo)+(props.download?'&save=1':'');
       delete props.download;
     }else{
       const [route,query]=props.href.split('?');
       props.href=base+route.replace(/\\/?$/,'/')+(query?'?'+query:'');
     }
   }
   if(props.style?.backgroundImage)props.style.backgroundImage=props.style.backgroundImage.replace('url(/','url(/SOLEN/');
 }
 return React.createElement(type,props,...children)
}
`;
for(const file of ['store.tsx','looks.tsx','fitting.tsx','brand-directory.tsx','data.ts']){
 const src=fs.readFileSync('app/'+file,'utf8')
 .replace('path = location.pathname','path = location.pathname.slice(base.length).replace(/\\/$/,"") || "/"')
 .replaceAll('.src=src;', '.src=asset(src);')
 .replace('fetch(\'/poses.json\'','fetch(base+\'/poses.json\'')
 .replace('nextPhoto.src = "/campaign.webp"','nextPhoto.src = base+"/campaign.webp"');
 const js=ts.transpileModule(setup+src,{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,jsxFactory:'element',jsxFragmentFactory:'React.Fragment'}}).outputText;
 fs.writeFileSync(temp+'/'+file.split('.')[0]+'.js',js);
}
for(const file of ['markets.json','frames.json','directory.json','brands.json'])fs.copyFileSync('app/'+file,temp+'/'+file);
fs.writeFileSync(temp+'/index.js',`
import React from "react";
import {createRoot} from "react-dom/client";
import Store from "./store";
import brands from "./brands.json";
import {products} from "./data";
const catalog={brands,products:products.map(({id,name,price})=>({id,name,price,brand:id>=12&&id<36?"Unbranded":"SOLEN Designs"}))};
createRoot(document.getElementById("app")).render(React.createElement(Store,{catalog}));
`);
await new Promise((resolve,reject)=>webpack({mode:"production",entry:temp+"/index.js",output:{path:out,filename:"shop.js"},optimization:{minimize:false}},(err,stats)=>err||stats.hasErrors()?reject(err||Error(stats.toString({all:false,errors:true}))):resolve()));
const {minify}=require('next/dist/compiled/terser');
const compact=await minify(fs.readFileSync(out+'/shop.js','utf8'),{compress:false,mangle:true,format:{comments:'some'}});
write('shop.js',compact.code);
const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="/SOLEN/solen-icon.svg"><link rel="preconnect" href="https://aycofwbntzwvjlazqaow.supabase.co"><link rel="preload" href="/SOLEN/shop.js" as="script"><title>SOLEN — Form / Light</title><link rel="stylesheet" href="/SOLEN/shop.css"><div id="app"></div><script src="/SOLEN/shop.js"></script></html>';
const routes=['','collection','studio','lookbook','material-lab','wishlist','cart','checkout','about','styles','brands','menswear','womenswear','shoes','bags','accessories',...['corporate','casual','streetwear','sport','experimental'].map(s=>'styles/'+s),...products.map(p=>'product/'+p.slug)];
for(const route of routes){
 fs.mkdirSync(path.join(out,route),{recursive:true});
 write(route+'/index.html',route?html:html.replace('<title>', '<link rel="preload" as="image" fetchpriority="high" href="/SOLEN/hero.webp"><title>'));
}
write('404.html',html);
write('portrait.html',`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>SOLEN portrait</title><body style="margin:0;text-align:center;background:#151515"><canvas style="max-width:100%;max-height:100vh"></canvas><script>
const params=new URLSearchParams(location.search),img=new Image(),canvas=document.querySelector('canvas');
const src=params.get('file');
if(/^\\/SOLEN\\/(fits|hd|editorial)\\/[a-zA-Z0-9-]+\\.webp$/.test(src))img.src=src;
img.onload=()=>{canvas.height=3840;canvas.width=Math.round(3840*img.width/img.height);const g=canvas.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,0,0,canvas.width,3840);if(params.has("save")){const a=document.createElement("a");a.download="SOLEN-4K.png";a.href=canvas.toDataURL();a.click()}}
</script>`);
console.log('Built',routes.length,'pages');
