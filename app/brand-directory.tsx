import asos from "./asos.json";
import { useState } from "react";
import source from "./directory.json";

type Entry = { domain?:string; icon?:string; collections?:{title:string;url:string}[] };
const directory:Record<string,Entry> = source;
const href = (name:string)=>"/brands/"+encodeURIComponent(name);
function Mark({name}:{name:string}) {
  const icon = directory[name]?.icon;
  const src = name==="SOLEN Designs" ? "/mark.svg" : icon ? "/brands/"+icon+".webp" : "";
  return src ? <img loading="lazy" alt="" src={src}/> : <b aria-hidden="true">{name.split(" ").map(x=>x[0]).join("").slice(0,3)}</b>;
}

export function Directory({names}:{names:string[]}) {
  const [query,search] = useState("");
  const [featured,filter] = useState(false);
  const matches=names.filter(name=>(!featured || directory[name]?.collections?.length) &&
    [name,...(directory[name]?.collections||[]).map(x=>x.title)]
      .some(label=>label.toLowerCase().includes(query.trim().toLowerCase())));
  return <section className="pad directory">
    <h1>Brands</h1>
    <div className="brandFilter">
      <input aria-label="Find a brand" placeholder="Find a brand or collection" value={query} onChange={e=>search(e.target.value)}/>
      <button aria-pressed={!featured} onClick={()=>filter(false)}>All brands</button>
      <button aria-pressed={featured} onClick={()=>filter(true)}>Featured collections</button>
    </div>
    {matches.length===0 && <p>No matches. <button onClick={()=>{search("");filter(false)}}>Clear filters ↗</button></p>}
    <div className="brandTiles">
      {matches.map(name=><a key={name} href={href(name)}>
        <Mark name={name}/><span>{name} ↗</span>
      </a>)}
    </div>
  </section>
}

export function BrandPage({name,children}:{name?:string;children:React.ReactNode}) {
  const matches=(asos as {name:string;brand:string;id:string}[]).filter(p=>p.brand.toLowerCase()===name?.toLowerCase());
  const entry=name ? directory[name] : undefined;
  return <section className="pad directory">
    <a href="/brands">← All brands</a>
    <div className="brandHeader">{name && <Mark name={name}/>}<h1>{name||"Brand unavailable"}</h1></div>
    {matches.length>0 && <><h2>On ASOS</h2><div className="brandLinks">{matches.map(p=><a key={p.id} href={"https://www.asos.com/prd/"+p.id} target="_blank" rel="noopener noreferrer">{p.name} ↗</a>)}</div></>}
    {children || (entry ? <>
      <h2>Explore {name}</h2>
      <p>Opens the brand’s store. Check current prices, sizes and availability there.</p>
      <div className="brandLinks">
        {entry.collections?.map(c=><a key={c.url} href={c.url} target="_blank" rel="noopener noreferrer">{c.title} ↗</a>)}
        {entry.domain && <a href={"https://"+entry.domain} target="_blank" rel="noopener noreferrer">Visit {name} ↗</a>}
      </div>
    </> : <p>No verified collection link yet. <a href="/brands">Browse brands ↗</a></p>)}
  </section>
}

