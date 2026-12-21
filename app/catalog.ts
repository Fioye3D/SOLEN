import brands from "./brands.json";
import { products } from "./data";

const baseline = products.map(({id,name,price}) => ({
  id,name,price,brand:id>=12 && id<36 ? "Unbranded":"SOLEN Designs"
}));
export type Catalog = {brands:string[],products:typeof baseline,source:string};

export async function catalog():Promise<Catalog> {
  const url = process.env.SUPABASE_URL;
  const apikey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !apikey) return {brands,products:baseline,source:"demo"};
  async function read(path:string) {
    const response = await fetch(url+"/rest/v1/"+path,{
      headers:{apikey:apikey!},next:{revalidate:60},signal:AbortSignal.timeout(6000)
    });
    if(!response.ok) throw Error("Catalog unavailable");
    return response.json();
  }
  const [directory,rows] = await Promise.all([
    read("brands?select=name&order=name"),
    read("products?select=id,name,price,brand&order=id")
  ]);
  if(rows.length!==baseline.length || rows.some((r:{id:number},i:number)=>r.id!==i))
    throw Error("Studio and catalog versions differ");
  return {brands:directory.map((r:{name:string})=>r.name),products:rows,source:"supabase"};
}
