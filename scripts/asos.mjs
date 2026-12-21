import {readFile,writeFile} from "node:fs/promises";
import {parseEnv} from "node:util";
import {pathToFileURL} from "node:url";

export function normalize(rows) {
  if(!Array.isArray(rows)) throw Error("Expected an Apify JSON array");
  const products=new Map();
  for(const row of rows){
    if(!row || row.isDeadProduct || row.isInStock===false ||
       typeof row.name!=="string" || !row.name.trim() ||
       typeof row.brandName!=="string" || !row.brandName.trim()) continue;
    const id=String(row.id??row.productId??"");
    if(!/^[1-9]\d{0,14}$/.test(id))continue;
    products.set(id,{id,name:row.name.trim(),brand:row.brandName.trim()});
  }
  return [...products.values()].slice(0,20);
}

async function live(){
  const env=await readFile(".env.local","utf8").then(parseEnv).catch(()=>({}));
  const token=process.env.APIFY_TOKEN||env.APIFY_TOKEN;
  if(!token || token.includes("<")) throw Error("Set APIFY_TOKEN in .env.local");
  const response=await fetch("https://api.apify.com/v2/actors/epctex~asos-scraper/run-sync-get-dataset-items",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(305000),
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:await readFile("scripts/asos-input.json","utf8")
  });
  if(!response.ok)throw Error("Apify HTTP "+response.status+". Check run history before retrying.");
  return response.json();
}

async function main(){
  const [file,flag]=process.argv.slice(2);
  if(!file || (file.startsWith("--") && file!=="--run-paid"))
    throw Error("Provide an exported JSON file or explicitly use --run-paid");
  const items=normalize(file==="--run-paid"?await live():JSON.parse(await readFile(file,"utf8")));
  if(!items.length)throw Error("No eligible products. Existing directory preserved.");
  const output=flag==="--publish-links" && file!=="--run-paid"?"app/asos.json":"asos-review.json";
  await writeFile(output,JSON.stringify(items,null,2)+"\n");
  console.log(items.length,"ASOS links saved to",output);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
 main().catch(e=>{console.error(e.message);process.exitCode=1});
