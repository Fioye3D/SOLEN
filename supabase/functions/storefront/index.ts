// Public read-only catalogue. Database requests always use the anonymous role.
const headers = {"Access-Control-Allow-Origin":"*", "Cache-Control":"public,max-age=300"};
let cached:{rates:Record<string,number>, expires:number}|undefined;
async function exchange(currency:string){
  if(currency==="USD") return 1;
  try{
    if(!cached || cached.expires<Date.now()){
      const res=await fetch("https://open.er-api.com/v6/latest/USD",{signal:AbortSignal.timeout(4500)});
      const data=await res.json();
      if(!res.ok || data.result!=="success" || Date.now()-data.time_last_update_unix*1000>4*86400000) return null;
      cached={rates:data.rates,expires:Date.now()+3600000};
    }
    const rate=cached.rates[currency];
    return Number.isFinite(rate)&&rate>0 ? rate:null;
  }catch{return null}
}
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response(null,{headers});
  if(req.method!=="GET")return new Response(null,{status:405,headers});
  const currency=new URL(req.url).searchParams.get("currency")||"USD";
  if(!/^[A-Z]{3}$/.test(currency))return new Response(null,{status:400,headers});
  async function read(path:string){
    const res=await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/"+path,{
      headers:{apikey:Deno.env.get("SUPABASE_ANON_KEY")!},signal:AbortSignal.timeout(5000)
    });
    if(!res.ok)throw Error("Unavailable");
    return res.json();
  }
  try{
    const [products,brands,rate]=await Promise.all([
      read("products?select=id,name,brand,price&order=id"),
      read("brands?select=name&order=name"),exchange(currency)
    ]);
    const unit=rate?currency:"USD";
    const digits=new Intl.NumberFormat("en",{style:"currency",currency:unit}).resolvedOptions().maximumFractionDigits??2;
    return Response.json({source:"supabase",currency:unit,brands:brands.map((b:{name:string})=>b.name),
      products:products.map((p:{price:number})=>({...p,price:Number((p.price*(rate||1)).toFixed(digits))}))
    },{headers});
  }catch{return Response.json({error:"Catalogue unavailable"},{status:503,headers})}
});
