// Public read-only catalogue. Database requests always use the anonymous role.
const headers = {"Access-Control-Allow-Origin":"*", "Cache-Control":"private,max-age=120"};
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
  const params=new URL(req.url).searchParams;
  const countries:Record<string,string>={"AC":"SHP","AD":"EUR","AE":"AED","AF":"AFN","AG":"XCD","AI":"XCD","AL":"ALL","AM":"AMD","AO":"AOA","AR":"ARS","AS":"USD","AT":"EUR","AU":"AUD","AW":"AWG","AX":"EUR","AZ":"AZN","BA":"BAM","BB":"BBD","BD":"BDT","BE":"EUR","BF":"XOF","BG":"EUR","BH":"BHD","BI":"BIF","BJ":"XOF","BL":"EUR","BM":"BMD","BN":"BND","BO":"BOB","BQ":"USD","BR":"BRL","BS":"BSD","BT":"BTN","BV":"NOK","BW":"BWP","BY":"BYN","BZ":"BZD","CA":"CAD","CC":"AUD","CD":"CDF","CF":"XAF","CG":"XAF","CH":"CHF","CI":"XOF","CK":"NZD","CL":"CLP","CM":"XAF","CN":"CNY","CO":"COP","CR":"CRC","CU":"CUP","CV":"CVE","CW":"XCG","CX":"AUD","CY":"EUR","CZ":"CZK","DE":"EUR","DG":"USD","DJ":"DJF","DK":"DKK","DM":"XCD","DO":"DOP","DZ":"DZD","EA":"EUR","EC":"USD","EE":"EUR","EG":"EGP","EH":"MAD","ER":"ERN","ES":"EUR","ET":"ETB","EU":"EUR","FI":"EUR","FJ":"FJD","FK":"FKP","FM":"USD","FO":"DKK","FR":"EUR","GA":"XAF","GB":"GBP","GD":"XCD","GE":"GEL","GF":"EUR","GG":"GBP","GH":"GHS","GI":"GIP","GL":"DKK","GM":"GMD","GN":"GNF","GP":"EUR","GQ":"XAF","GR":"EUR","GS":"GBP","GT":"GTQ","GU":"USD","GW":"XOF","GY":"GYD","HK":"HKD","HM":"AUD","HN":"HNL","HR":"EUR","HT":"HTG","HU":"HUF","IC":"EUR","ID":"IDR","IE":"EUR","IL":"ILS","IM":"GBP","IN":"INR","IO":"USD","IQ":"IQD","IR":"IRR","IS":"ISK","IT":"EUR","JE":"GBP","JM":"JMD","JO":"JOD","JP":"JPY","KE":"KES","KG":"KGS","KH":"KHR","KI":"AUD","KM":"KMF","KN":"XCD","KP":"KPW","KR":"KRW","KW":"KWD","KY":"KYD","KZ":"KZT","LA":"LAK","LB":"LBP","LC":"XCD","LI":"CHF","LK":"LKR","LR":"LRD","LS":"ZAR","LT":"EUR","LU":"EUR","LV":"EUR","LY":"LYD","MA":"MAD","MC":"EUR","MD":"MDL","ME":"EUR","MF":"EUR","MG":"MGA","MH":"USD","MK":"MKD","ML":"XOF","MM":"MMK","MN":"MNT","MO":"MOP","MP":"USD","MQ":"EUR","MR":"MRU","MS":"XCD","MT":"EUR","MU":"MUR","MV":"MVR","MW":"MWK","MX":"MXN","MY":"MYR","MZ":"MZN","NA":"NAD","NC":"XPF","NE":"XOF","NF":"AUD","NG":"NGN","NI":"NIO","NL":"EUR","NO":"NOK","NP":"NPR","NR":"AUD","NU":"NZD","NZ":"NZD","OM":"OMR","PA":"PAB","PE":"PEN","PF":"XPF","PG":"PGK","PH":"PHP","PK":"PKR","PL":"PLN","PM":"EUR","PN":"NZD","PR":"USD","PS":"ILS","PT":"EUR","PW":"USD","PY":"PYG","QA":"QAR","RE":"EUR","RO":"RON","RS":"RSD","RU":"RUB","RW":"RWF","SA":"SAR","SB":"SBD","SC":"SCR","SD":"SDG","SE":"SEK","SG":"SGD","SH":"SHP","SI":"EUR","SJ":"NOK","SK":"EUR","SL":"SLE","SM":"EUR","SN":"XOF","SO":"SOS","SR":"SRD","SS":"SSP","ST":"STN","SV":"USD","SX":"XCG","SY":"SYP","SZ":"SZL","TA":"GBP","TC":"USD","TD":"XAF","TF":"EUR","TG":"XOF","TH":"THB","TJ":"TJS","TK":"NZD","TL":"USD","TM":"TMT","TN":"TND","TO":"TOP","TR":"TRY","TT":"TTD","TV":"AUD","TW":"TWD","TZ":"TZS","UA":"UAH","UG":"UGX","UM":"USD","US":"USD","UY":"UYU","UZ":"UZS","VA":"EUR","VC":"XCD","VE":"VES","VG":"USD","VI":"USD","VN":"VND","VU":"VUV","WF":"XPF","WS":"WST","XK":"EUR","YE":"YER","YT":"EUR","ZA":"ZAR","ZM":"ZMW","ZW":"ZWG"};
  const code=req.headers.get("cf-ipcountry")?.toUpperCase()||"";
  const detected=params.has("auto") && /^[A-Z]{2}$/.test(code) && countries[code] ? code : null;
  const currency=detected ? countries[detected] : params.get("currency")||"USD";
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
    return Response.json({source:"supabase",detected,currency:unit,brands:brands.map((b:{name:string})=>b.name),
      products:products.map((p:{price:number})=>({...p,price:Number((p.price*(rate||1)).toFixed(digits))}))
    },{headers});
  }catch{return Response.json({error:"Catalogue unavailable"},{status:503,headers})}
});
