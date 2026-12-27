"use client";
import { useEffect, useMemo, useState, useRef } from "react";
import {
  UserRound, Mail,  SlidersHorizontal, ZoomIn, Heart, Maximize2,
  ShoppingBag,
  Menu,
  X,
  ArrowDown,
  ArrowUpRight,
  Search,
  Plus,
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
} from "lucide-react";
import { products as defaults, item, colors, Item } from "./data";
import { createClient } from "@supabase/supabase-js";
import { create } from "zustand";
import frames from "./frames.json";
import gsap from "gsap";
import {
  Gallery, Styles, categories, 
  GroupStory,
  findLook,
  looks,
  photo,
  campaignShot,
  outfit,
  texture,
} from "./looks";
import { Directory, BrandPage } from "./brand-directory";
import { Fitting, Lab, fitPhoto } from "./fitting";
import { label } from "./data";
const initial = {
  bag: [] as Item[],
  wish: [] as number[],
  recent: [] as number[],
  look: outfit(0),
  saved: [] as Item[][],
  model: 0,
  uk: false,
};
const shop = create<typeof initial>(() => initial);
function update(v: Partial<typeof initial>) {
  shop.setState(v);
  if(syncCart(v)){try{localStorage.setItem("solen1",JSON.stringify({...shop.getState(),bag:[],wish:[]}))}catch{} return;}
  try { localStorage.setItem("solen1", JSON.stringify(shop.getState())); } catch { /* Storage disabled. Keep session state. */ }
}
const departments = [
  ["/womenswear","Women’s wear"],["/menswear","Men’s wear"],["/bags","Bags"],["/shoes","Shoes"],["/accessories","Accessories"]
];

const links = ["Collection", "Brands", "Styles", "Studio", "Lookbook", "Material Lab", "About"];
const nav = links.map((l) => (
  <a href={"/" + l.toLowerCase().replace(" ", "-")} key={l}>
    {l}
  </a>
));
function shot(id:number,color=defaults[id].palette[0]) {
  const file = id+"-"+color+".webp";
  const backdrop = (frames as Record<string,string[]>)[file];
  return <img className="piecePhoto" loading="lazy" src={"/pieces/"+file}
    style={backdrop ? {backgroundImage:"linear-gradient("+backdrop.join(",")+")"} : undefined}
    alt={defaults[id].name+" in "+color}/>
}
import markets from "./markets.json";
const currencies:Record<string,string>=markets.currencies;
const zones:Record<string,string>=markets.zones;
const translations:Record<string,string[]>={
  "Women’s wear":["Femme","Mujer","Feminino"],"Men’s wear":["Homme","Hombre","Masculino"],
  Bags:["Sacs","Bolsos","Bolsas"], Shoes:["Chaussures","Zapatos","Calçados"], Accessories:["Accessoires","Accesorios","Acessórios"],
  Collection:["Collection","Colección","Coleção"],"New in":["Nouveautés","Novedades","Novidades"],Brands:["Marques","Marcas","Marcas"],
  Shop:["Boutique","Tienda","Loja"],"Add to bag":["Ajouter au panier","Añadir a la bolsa","Adicionar à sacola"],
  Filters:["Filtres","Filtros","Filtros"],"All pieces":["Tout","Todo","Tudo"],"Shopping bag":["Panier","Bolsa","Sacola"],
  Checkout:["Commander","Pagar","Finalizar"],"Country or region":["Pays ou région","País o región","País ou região"],
  Language:["Langue","Idioma","Idioma"],Apply:["Appliquer","Aplicar","Aplicar"],"Explore collection":["Voir la collection","Ver colección","Ver coleção"],
  "Enter Studio":["Accéder au Studio","Entrar al Studio","Entrar no Studio"]
};
type Catalog=import("./catalog").Catalog;
type Market={country:string;language:string;currency:string};
export default function Store({catalog}:{catalog:Catalog}){
  const [live,setLive]=useState<{catalog:Catalog;market:Market}|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    const locale=new Intl.Locale(navigator.language||"en-US");
    let country=zones[Intl.DateTimeFormat().resolvedOptions().timeZone]||locale.region||"US";
    let language=locale.language;
    let manual=false;
    try{
      const saved=JSON.parse(localStorage.getItem("solen-market")||"null");
      if(saved && currencies[saved.country]){country=saved.country;language=saved.language;manual=true}
    }catch{}
    if(!["en","es","fr","pt"].includes(language))language="en";
    async function locate(){
      if(manual)return;
      try{
        const cached=JSON.parse(sessionStorage.getItem("solen-country")||"null");
        if(cached && cached.until>Date.now() && currencies[cached.country]){country=cached.country;return}
        const response=await fetch("https://api.country.is/",{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(3000)});
        const code=(await response.json()).country;
        if(/^[A-Z]{2}$/.test(code)&&currencies[code]){
          country=code;
          sessionStorage.setItem("solen-country",JSON.stringify({country,until:Date.now()+1800000}));
        }
      }catch{/* Keep the device estimate when lookup is blocked. */}
    }
    let currency=currencies[country]||"USD";
    // Display the bundled catalogue immediately. Refresh regional prices independently.
    let cached=false;
    try{
      const entry=JSON.parse(sessionStorage.getItem("solen-prices-v1")||"null");
      if(entry?.until>Date.now() && entry.language===language && entry.country===country &&
        entry.data?.products?.length===defaults.length && entry.data.currency===currency){
        setLive({catalog:entry.data,market:{country,language,currency}});
        cached=true;
      }
    }catch{}
    if(!cached)setLive({catalog:{...catalog,source:"pending"},market:{country,language,currency:"USD"}});
    const timer=setTimeout(()=>controller.abort(),8500);
    let active=true;
    locate().then(()=>{
      currency=currencies[country]||"USD";
      return fetch("https://aycofwbntzwvjlazqaow.supabase.co/functions/v1/storefront?currency="+currency,{signal:controller.signal});
    })
      .then(r=>r.json()).then(data=>{
        if(data.source!=="supabase"||!Array.isArray(data.brands)||data.products.length!==defaults.length||
          ![currency,"USD"].includes(data.currency)||data.products.some((x:{id:number;price:number},i:number)=>x.id!==i||!Number.isFinite(x.price)||x.price<0))throw Error();
        if(active){
          setLive({catalog:data,market:{country,language,currency:data.currency}});
          try{sessionStorage.setItem("solen-prices-v1",JSON.stringify({country,language,data,until:Date.now()+300000}))}catch{}
        }
      }).catch(()=>{if(active&&!cached)setLive({catalog:{...catalog,source:"offline"},market:{country,language,currency:"USD"}})})
      .finally(()=>clearTimeout(timer));
    return ()=>{active=false;clearTimeout(timer);controller.abort()};
  },[catalog]);
  if(!live)return <main className="loadingMarket"><img src="/mark.svg" alt="SOLEN"/><progress aria-label="Loading shop"/></main>;
  return <Shop {...live}/>;
}
function Shop({catalog,market}:{catalog:Catalog;market:Market}){
  const finder=useRef<HTMLDialogElement>(null);
  const [term,typeTerm]=useState("");
  const [scope,scopeTo]=useState("All");
  const regionDialog=useRef<HTMLDialogElement>(null);
  const [country,setCountry]=useState(market.country);
  const [language,setLanguage]=useState(market.language);
  const translate=(label:string)=>translations[label]?.[["fr","es","pt"].indexOf(market.language)]||label;
  const names=new Intl.DisplayNames([language],{type:"region"});
  const prices=useMemo(()=>new Intl.NumberFormat(market.language+"-"+market.country,{style:"currency",currency:market.currency}),[market]);
  const money=(price:number)=>catalog.source==="pending"?"…":prices.format(price);
  useEffect(()=>{if(!regionDialog.current?.open)setCountry(market.country)},[market.country]);
  const shopLinks=departments.map(([url,title])=><a key={url} href={url}>{translate(title)}</a>);
  useEffect(()=>{document.documentElement.lang=market.language},[market.language]);
  const preferences=<dialog ref={regionDialog} className="filterDrawer market" aria-label="Shopping preferences">
    <div className="row"><h2>{translate("Country or region")}</h2><button aria-label="Close" onClick={()=>regionDialog.current?.close()}><X/></button></div>
    <label>{translate("Country or region")}
      <Flag code={country}/><select value={country} onChange={e=>setCountry(e.target.value)}>
        {Object.keys(currencies).sort((a,b)=>names.of(a)!.localeCompare(names.of(b)!,language)).map(c=><option key={c} value={c}>{names.of(c)} · {currencies[c]}</option>)}
      </select>
    </label>
    <label>{translate("Language")}
      <select value={language} onChange={e=>setLanguage(e.target.value)}>
        <option value="en">English</option><option value="fr">Français</option><option value="es">Español</option><option value="pt">Português</option>
      </select>
    </label>
    <p>Country.is estimates your country using your IP address. If unavailable, we use your device time zone and language. Choose your delivery country to update prices. Unavailable currencies use USD.</p>
    <button className="cta" onClick={()=>{localStorage.setItem("solen-market",JSON.stringify({country,language}));location.reload()}}>{translate("Apply")} · {currencies[country]} <ArrowRight/></button>
    <button className="row" onClick={()=>{localStorage.removeItem("solen-market");sessionStorage.removeItem("solen-country");location.reload()}}>Detect my country automatically ↗</button>
    <a href="https://www.exchangerate-api.com/">Rates by ExchangeRate-API</a>
  </dialog>;
  const P = useMemo(() => catalog.products.map(row => ({...defaults[row.id], ...row})), [catalog.products]);
  const brandPath=(name:string)=>"/brands/"+encodeURIComponent(name);
  function total(a: Item[]) {
  return a.reduce((s, x) => s + x.q * P[x.id].price, 0);
}

  const { bag, look, wish, recent, model, saved, uk } = shop();
  const {uid,inventory,addresses}=member();
  const [placing,place]=useState(false);
  const [editName,filterEdit]=useState("");
  const signals=[...wish,...bag.map(x=>x.id),...recent];
  const picks=P.filter(p=>!signals.includes(p.id)&&!inventory.some(i=>i.id===p.id&&i.stock===0)).map(p=>({id:p.id,score:signals.reduce((n,id)=>n+(P[id]?.slot===p.slot?3:0)+(P[id]?.fabric===p.fabric?1:0),0)})).sort((a,b)=>b.score-a.score).slice(0,4).map(x=>x.id);
  const [ready, loaded] = useState(false);

  const filters = useRef<HTMLDialogElement>(null);
  const zoom = useRef<HTMLDialogElement>(null);
  const [quick, setQuick] = useState<number | null>(null);
  const [sort,order]=useState("")
  const [path, route] = useState(""),
    [menu, toggle] = useState(false),
    [search, query] = useState(""),
    [cat, filter] = useState(""),
    [tone, tint] = useState(""),
    [line, range] = useState(""),
    [v, set] = useState(item(0)),
    [note, msg] = useState(""),
    [view, mode] = useState(0),
    [slide, change] = useState(0),
    [paused, setPaused] = useState(false),
    [done, finish] = useState(false);
  const [editBottom, chooseBottom] = useState(false);
  const p = P[v.id],
    studio = path === "/studio",
    lab = path === "/material-lab",
    home = path === "/",
    product = path.startsWith("/product/");
  useEffect(() => {
    if (!home) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setPaused(motion.matches);
    syncMotion();
    motion.addEventListener("change", syncMotion);
    const nextPhoto = new Image();
    nextPhoto.fetchPriority="low";
    nextPhoto.src = "/campaign.webp";
    return () => motion.removeEventListener("change", syncMotion);
  }, [home]);

  useEffect(() => {
    if (!home || !ready || paused) return;
    const timer = window.setTimeout(() => change((slide + 1) % 4), 4000);
    return () => window.clearTimeout(timer);
  }, [home, ready, paused, slide]);
  const ownDesign = p.id<103 && p.brand === "SOLEN Designs";
  const twoPiece = studio && [22,23,83,84].includes(model);
  const bottom = twoPiece && editBottom;
  const chosenColor = bottom ? v.bottomColor || p.palette[0] : v.color;
  function open(n: number, selected?: Item) {
    chooseBottom(false);
    const current = shop.getState();
    const pieces = outfit(n, selected).map((y) =>
      selected && n === current.model && y.id !== selected.id
        ? current.look.find((z) => z.id === y.id) || y
        : y,
    );
    update({ model: n, look: pieces });
    set(selected || pieces[0]);
  }
  const initialized=useRef(false);
  useEffect(() => {
    if(initialized.current)return;
    initialized.current=true;
    try {
      const stored = JSON.parse(localStorage.getItem("solen1") || "{}");
      const valid = (x:Item) => x && P[x.id]?.sizes.includes(x.size) &&
        P[x.id].palette.includes(x.color) && Number.isSafeInteger(x.q) && x.q>0;
      const ids = (list:unknown) => Array.isArray(list) ? list.filter(i=>Number.isInteger(i) && P[i]) : [];
      shop.setState({
        bag:Array.isArray(stored.bag)?stored.bag.filter(valid):[],
        recent:ids(stored.recent).slice(0,6), wish:ids(stored.wish),
        look:Array.isArray(stored.look) && stored.look.length && stored.look.every(valid)?stored.look:initial.look,
        saved:Array.isArray(stored.saved)?stored.saved.filter((l:Item[])=>Array.isArray(l)&&l.length&&l.every(valid)):[],
        uk:stored.uk===true, model:Number.isInteger(stored.model)&&looks[stored.model]?stored.model:0
      });
    } catch {}
    const a = shop.getState(),
      path = location.pathname,
      params = new URLSearchParams(location.search);
    route(path);
    query(params.get("q")||"");
    range(params.get("line") || "");
    if(params.get("sort")==="new") order("new");

    const requestedId =
      P.find((x) => path === "/product/" + x.slug)?.id ??
      Number(params.get("id") ?? a.look[0].id);
    const id = path === "/material-lab" && (requestedId>=103 || P[requestedId]?.brand !== "SOLEN Designs")
      ? P.findIndex(piece=>piece.brand==="SOLEN Designs") : requestedId;
    if (P[id]) {
      const x = params.has("color")
        ? {
            ...item(id),
            length: params.get("length") || "Regular",
            color:
              P[id].palette.find((c) => c === params.get("color")) ||
              item(id).color,
            size:
              P[id].sizes.find((c) => c === params.get("size")) ||
              item(id).size,
          }
        : a.look.find((y) => y.id === id) || item(id);
      if (
        path === "/studio" &&
        params.has("look") &&
        looks[Number(params.get("look"))]
      )
        open(Number(params.get("look")));
      else if (path === "/studio" && params.has("id"))
        open(looks[a.model]?.includes(id) ? a.model : findLook(id), x);
      else if (
        path === "/studio" &&
        (!looks[a.model] ||
          a.look.map((y) => y.id).join() !== looks[a.model].join())
      )
        open(0);
      else if (path === "/") set(item(0));
      else set(x);
      if (path.startsWith("/product/"))
        update({
          recent: [id, ...a.recent.filter((i) => i !== id)].slice(0, 6),
        });
    }
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
      gsap.fromTo("main", { opacity: 0 }, { opacity: 1, duration: 0.55 });
  }, [P]);
  useEffect(() => {
    if (note) {
      const t = setTimeout(() => msg(""), 2800);
      return () => clearTimeout(t);
    }
  }, [note]);
  useEffect(() => {
    if (location.search.includes("search") && path==="/collection") filters.current?.showModal();
    const outside = (event:PointerEvent) => {
      if(!(event.target instanceof Element)) return;
      if(!event.target.closest(".depart")) document.querySelector("details.depart")?.removeAttribute("open");
      if(!event.target.closest("article")) setQuick(null);
    };
    document.addEventListener("pointerdown",outside);
    const close = (e:KeyboardEvent) => {
      if(e.key==="Escape") {
        toggle(false);
        setQuick(null);
        document.querySelector("details.depart")?.removeAttribute("open");
      }
    };
    document.addEventListener("keydown",close);
    return ()=>{document.removeEventListener("keydown",close);document.removeEventListener("pointerdown",outside)};
  },[path]);
  function add(items: Item[]) {
    const next = bag.map((x) => ({ ...x }));
    for (const x of items) {
      const y = next.find(
        (z) =>
          z.id === x.id &&
          z.size === x.size &&
          z.color === x.color &&
          z.bottomColor === x.bottomColor &&
          z.length === x.length,
      );
      if (y) y.q += x.q;
      else next.push({ ...x });
    }
    if(inventory.some(i=>i.stock!==null&&next.filter(x=>x.id===i.id).reduce((n,x)=>n+x.q,0)>i.stock)){msg("Requested quantity unavailable");return}
    update({ bag: next });
    msg("Added to bag · View bag ↗");
  }
  function heart(i: number) {
    return (
      <button
        aria-label={"Wishlist "+P[i].name} aria-pressed={wish.includes(i)}
        onClick={() =>
          update({
            wish: wish.includes(i) ? wish.filter((n) => i !== n) : [...wish, i],
          })
        }
      >
        <Heart size={19} fill={wish.includes(i) ? "currentColor" : "none"} />
      </button>
    );
  }
  const [onModel, showModels] = useState(false);
  const [focusIndex, focus] = useState(0);
  const [pieceOnly, setPieceOnly] = useState(false);
  const [added, setAdded] = useState("");
  const viewer = useRef<HTMLDialogElement>(null);
  const gesture = useRef([0,0]);
  function preview(id:number){
    if(id>=103)return "/editorial/"+id+".webp";
    const n=findLook(id);
    return looks[n]?.includes(id)?campaignShot(n):"";
  }
  function grid(ids: number[], browse=false) {
    return ids.length ? (
      <div className="gridshop">
        {ids.map((i,position) => (
          <article key={i}>
            <a href={"/product/" + P[i].slug}>
              <div className="cardPhoto">{shot(i,browse&&tone?tone:undefined)}
                {(!(browse&&tone)||tone===P[i].palette[0]) && preview(i) && <img loading="lazy" decoding="async" fetchPriority="low" className="onBody" alt="" src={preview(i)}/>}
              </div>
              <div className="row">
                <span><small>{P[i].brand}</small><br/>{P[i].name}</span>
                <span>{money(P[i].price)}</span>
              </div>
            </a>
            {heart(i)}
            {browse && <button className="expandPiece" aria-label={"Explore "+P[i].name}
              onClick={()=>{setQuick(null);focus(position);setPieceOnly(false);setAdded("");viewer.current?.showModal()}}>
              <Maximize2/>
            </button>}
            <button className="quick" aria-label={"Quick add "+P[i].name} aria-expanded={quick===i}
              onClick={()=>setQuick(quick===i?null:i)}>{quick===i?<X/>:<Plus/>}</button>
            {quick===i && <div className="quickPanel">
              <small>{browse&&tone?tone:P[i].palette[0]} · Select size</small>
              <div>{P[i].sizes.map(size=><button key={size} onClick={()=>{
                add([{...item(i),size,color:browse&&tone?tone:P[i].palette[0]}]); setQuick(null)
              }}>{size==="OS"?"One size":size}</button>)}</div>
            </div>}
          </article>
        ))}
      </div>
    ) : (
      <p>
        No pieces here. <a href="/collection">View all ↗</a>
      </p>
    );
  }
  const args =
    "?id=" +
    v.id +
    "&color=" +
    v.color +
    "&size=" +
    v.size +
    "&length=" +
    (v.length || "Regular");
  function select(x: Item) {
    if (product && x.color !== v.color && view) mode(view===4?0:1);
    if (studio && !look.some((y) => y.id === x.id)) open(findLook(x.id), x);
    else if ((studio || lab) && look.some((y) => y.id === x.id)) {
      update({ look: look.map((y) => (y.id === x.id ? x : y)) });
      set(x);
    } else set(x);
  }
  const details = (
    <div className="details">
      <small>
        {v.id < 12
          ? "Form / Light"
          : v.id < 36
            ? "Everyday"
            : v.id < 57
              ? "New forms"
              : v.id<84?"Colour studies":v.id<93?"Experimental":v.id<103?"Corporate":p.slot}
        　/　
        {String(v.id + 1).padStart(3, "0")}
      </small>
      <div className="row">
        <a href={brandPath(p.brand)}>{p.brand} ↗</a><h2>{p.name}</h2>
        {heart(v.id)}
      </div>
      {money(p.price)}<p>{p.detail}</p>
      <div className="options">
        {p.palette.map((c) => (
          <button
            key={c}
            aria-label={c} aria-pressed={c===chosenColor}
            className={"swatch " + (c === chosenColor ? "chosen" : "")}
            style={{ background: colors[c] }}
            onClick={() => {
              select(bottom ? {...v,bottomColor:c} : { ...v, color: c });

            }}
          />
        ))}
        {chosenColor}
        {studio && (bottom ? v.bottomColor : v.color !== p.palette[0]) && (
          <button onClick={() => select(bottom ? {...v,bottomColor:undefined} : {...v, color:p.palette[0]})}>Reset color</button>
        )}
      </div>
      <div className="options">
        {p.sizes.map((s) => (
          <button
            key={s}
            aria-pressed={v.size === s}
            className={v.size === s ? "active" : ""}
            onClick={() => {
              select({ ...v, size: s });

            }}
          >
            {label(s, uk)}
          </button>
        ))}
      </div>
      {p.slot!=="Shoes" && v.size !== "OS" && (
        <div className="row">
          <label>
            Length{" "}
            <select
              aria-label="Garment length"
              value={v.length || "Regular"}
              onChange={(e) => {
                select({ ...v, length: e.target.value });

              }}
            >
              {["Short", "Regular", "Long"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <button onClick={() => update({ uk: !uk })}>
            {uk ? "Show standard" : "Show UK sizes"}
          </button>
        </div>
      )}
      <button className="cta" onClick={() => add([v])}>
        {translate("Add to bag")} <Plus size={15} />
      </button>
      {!studio && p.id<103 && (
        <a href={"/studio" + args} className="cta outline">
          Try in Studio ↗
        </a>
      )}
      {!lab && !studio && ownDesign && (
        <a className="row" href={"/material-lab" + args}>
          Inspect {p.fabric}
          <ArrowUpRight size={16} />
        </a>
      )}
    </div>
  );
  const campaign = (
    <div className="campaign">
      <img loading="lazy" src="/campaign.webp" alt="Form / Light campaign" />
      {[0, 2, 1, 7].map((id, i) => (
        <a
          aria-label={P[id].name}
          key={id}
          href={"/product/" + P[id].slug}
          style={{ left: i < 2 ? "32%" : "66%", top: i % 2 ? "67%" : "27%" }}
        >
          <Plus size={17} />
        </a>
      ))}
    </div>
  );
  const index=findLook(v.id)
  const wornPhoto = fitPhoto(index,outfit(index,v));
  const scene = (
    <Fitting
      compact galleryPose={view===2?"Stride":view===3?"Back":"Front"}
      n={findLook(v.id)}
      items={outfit(findLook(v.id), v)}
      selected={v}
      pick={() => {}}
      open={open}
      uk={uk}
      toggleUK={() => update({ uk: !uk })}
    />
  );
  const section=Object.keys(categories).find(k=>path==="/styles/"+k.toLowerCase());
  const department=departments.find(([url])=>url===path)?.[1];
  const mens=[0,1,2,3,4,5,6,7,8,9,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,30,31,32,33,36,38,39,40,41,42,43,44,47,48,49,50,52,53,54,55,57,58,60,61,62,63,64,65,67,68,69,70,71,74,75,76,77,78,79,80,83,90,93,95,100,101];
  const women=[0,1,2,3,4,5,7,8,9,12,13,14,15,16,17,18,19,20,21,23,24,25,26,30,31,32,33,34,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,96,97,98,99,100,101,102];
  const matches=(x:typeof p,q:string)=>q.toLowerCase().trim().split(/\s+/).every(word=>
    [x.name,x.fabric,x.slot,x.brand,...x.palette,x.slot==="Bag"?"bags":""].join(" ").toLowerCase().includes(word));
  const suggestions=P.filter(x=>(scope==="All" || (scope==="Women"?women:mens).includes(x.id) )&&matches(x,term)).reverse();
  const filtered = P.filter(
    (x) =>
      (path==="/womenswear" ? women.includes(x.id) : path==="/menswear" ? mens.includes(x.id) : path==="/bags" ? x.slot==="Bag" :
        path==="/shoes" ? x.slot==="Shoes" : path==="/accessories" ? ["Accessories","Cap","Socks"].includes(x.slot) : true) &&
      (!editName||inventory.some(i=>i.id===x.id&&i.collection===editName)) &&
      (!cat || cat === x.slot) &&
      (!tone || x.palette.includes(tone)) &&
      (!line ||
        (line === "Everyday"
          ? x.id >= 12 && x.id < 36
          : line === "Form / Light"
            ? x.id < 12
            : line === "New forms"
              ? x.id >= 36 && x.id < 57
              : line==="Colour studies"?x.id>=57&&x.id<84:line==="Experimental"?x.id>=84&&x.id<93:x.id>=93&&x.id<103)) &&
      matches(x,search),
  ).sort((a,b)=>sort==="low"?a.price-b.price:sort==="high"?b.price-a.price:sort==="new"?b.id-a.id:0);
  const featured = filtered[focusIndex] || filtered[0];
  const hasLook = featured && preview(featured.id);
  const featuredColor = tone || featured?.palette[0];
  function step(direction:number) {
    focus(i=>(i+direction+filtered.length)%filtered.length);
    setAdded("");
    setPieceOnly(false);
  }
  return (
    <>
      {preferences}
      <dialog className="finder" aria-label="Search SOLEN" ref={finder}>
        <div className="finderTop">
          <div className="finderScopes">{["All","Women","Men"].map(v=><button key={v} aria-pressed={scope===v} onClick={()=>scopeTo(v)}>{v}</button>)}</div>
          <form action={scope==="Women"?"/womenswear/":scope==="Men"?"/menswear/":"/collection/"} onSubmit={e=>{
            e.preventDefault();
            if(suggestions.length)finder.current?.querySelector<HTMLAnchorElement>(".seeResults")?.click()
          }}>
            <Search/><input type="search" value={term} onChange={e=>typeTerm(e.target.value)} aria-label="Search catalogue" placeholder="Search brands, pieces and colours"/>
          </form>
          <button aria-label="Close search" onClick={()=>finder.current?.close()}><X/></button>
        </div>
        <div className="row"><small aria-live="polite">{term?suggestions.length+" results":"New in"}</small>
        {suggestions.length>0 && <a className="seeResults" href={(scope==="Women"?"/womenswear":scope==="Men"?"/menswear":"/collection")+"?sort=new&q="+encodeURIComponent(term)}>View all ↗</a>}</div>
        <div className="resultsRail" key={scope+term}>{suggestions.slice(0,12).map(x=><a key={x.id} href={"/product/"+x.slug}>{shot(x.id)}<strong>{x.name}</strong>{money(x.price)}</a>)}</div>
        {!suggestions.length && <p>Try a product name, category or colour.</p>}
      </dialog>
      <header className={home ? "overlay" : ""}>
        <a href="/">
          <img src="/mark.svg" alt="Solen" />
        </a>
        <nav>
          <details className="depart" onBlur={e=>{if(e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}>
            <summary>{translate("Shop")} ⌄</summary>
            <div>
              <section><small>Shop by category</small><a href="/collection">{translate("All pieces")}</a>{shopLinks}</section>
              <section><small>Shop by style</small>{Object.keys(categories).map(c=><a key={c} href={"/styles/"+c.toLowerCase()}>{c}</a>)}</section>
              <a href="/lookbook"><img src="/campaign.webp" alt=""/>The lookbook ↗</a>
            </div>
          </details>
          <a href="/collection?sort=new">{translate("New in")}</a>
          <a href="/brands">{translate("Brands")}</a><a href="/lookbook">Lookbook</a><a href="/studio">Studio</a>
        </nav>
        <div className="options">
          <button className="regionButton" aria-label="Shopping preferences" onClick={()=>regionDialog.current?.showModal()}><Flag code={market.country}/><small>{market.country}</small> <span>· {market.currency}</span></button>
          <button className="searchTrigger" aria-label="Search" onClick={()=>{finder.current?.showModal();finder.current?.querySelector("input")?.focus()}}>
            <Search /><span>Search</span>
          </button>
          <Account/>
          <a aria-label="Wishlist" href="/wishlist">
            <Heart />
          </a>
          <a href="/cart" aria-label="Bag">
            <ShoppingBag /> ({bag.reduce((n, x) => n + x.q, 0)})
          </a>
          <button
            className="mobile"
            aria-label="Menu" aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {menu && <aside><a href="/collection?sort=new">{translate("New in")}</a>{shopLinks}{nav}</aside>}
      <main data-source={catalog.source}>
        {(!home && catalog.source!=="pending" && (catalog.source==="offline"||currencies[market.country]!==market.currency)) && <p className="marketNotice">Local pricing unavailable · Showing USD</p>}
        {!path ? null : home ? (
          <>
            <section className={"hero slide"+slide}>
              {!ready && (
                <div className="loader">
                  <img src="/mark.svg" alt="SOLEN" />
                  <progress aria-label="Loading campaign" />
                </div>
              )}
              <img
                fetchPriority="high" className="photo"
                onLoad={() => loaded(true)}
                onError={() => loaded(true)}
                key={slide}
                src={["/hero.webp","/campaign.webp","/editorial/campaign3.webp","/editorial/campaign4.webp"][slide]}
                alt=""
              />
              <div className="heroText">
                <div className="eyebrow">
                  <i /> {"Campaign 0"+(slide+1)+" / "+["Form and light","Everyday","After Hours","Salt Air"][slide]}
                </div>
                <h1>
                  <img src="/mark.svg" alt="SOLEN" />
                </h1>
                <div className="tag">{["Shaped by light.","In good company.","The city after dark.","Linen by the sea."][slide]}</div>
                <div className="actions">
                  <a href={slide===2?"/womenswear":slide===3?"/menswear":"/collection"}>{slide===2?"Shop women":slide===3?"Shop men":translate("Explore collection")} <ArrowUpRight />
                  </a>
                  <a href="/studio">
                    {translate("Enter Studio")} <ArrowUpRight />
                  </a>
                </div>
              </div>
              <div className="base">
                <a href="#edit">
                  <ArrowDown /> Scroll to explore
                </a>
                <div className="options">
                  0{slide + 1} <b /> 04{" "}
                  <button
                    aria-label={paused ? "Play slideshow" : "Pause slideshow"}
                    onClick={() => setPaused(value => !value)}
                  >
                    {paused ? <Play /> : <Pause />}
                  </button>
                  <button
                    aria-label="Previous"
                    onClick={() => change((slide + 3) % 4)}
                  >
                    <ArrowLeft />
                  </button>
                  <button aria-label="Next" onClick={() => change((slide + 1) % 4)}>
                    <ArrowRight />
                  </button>
                </div>
              </div>
            </section>
            <section id="edit" className="edit">
              <div className="row"><h2>The weekly edit</h2><a href="/collection">Shop all <ArrowUpRight/></a></div>
              {grid([0, 2, 103, 107])}
            </section>
            <a className="feature" href="/styles">
              <img loading="lazy" src="/journal.webp" alt=""/>
              <div><small>Style guide / 01</small><h2>Personal style</h2><span>Explore five ways to dress <ArrowUpRight/></span></div>
            </a>
            <section className="edit">
              <div className="row"><h2>{translate("New in")}</h2><a href="/collection?sort=new">View latest <ArrowUpRight/></a></div>
              {grid([109, 106, 108, 110])}
              <div className="departments">{shopLinks}</div>
            </section>
            <section className="shopStory">
              {campaign}
              <div><small>SOLEN Studio</small><h2>Shop the look</h2>
                <p>Select a piece in the photograph to see it on its own, or explore complete outfits in the fitting room.</p>
                <a href="/studio">Enter Studio <ArrowUpRight/></a>
              </div>
            </section>
            <section className="edit">
              <div className="row"><h2>Material studies</h2><a href="/material-lab">Visit the lab <ArrowUpRight/></a></div>
              <div className="stories">
                {[0, 7, 6, 10].filter(i=>P[i].brand==="SOLEN Designs").map(i=>(
                  <a key={i} href={"/material-lab?id="+i}>
                    <img src={texture(P[i].fabric)} alt="" loading="lazy" />
                    {P[i].fabric} ↗
                  </a>
                ))}
              </div>
              <div id="personal"><h2>{signals.length?"For you":"Shop favourites"}</h2>{grid(picks)}</div>
              {recent.length>0 && <><h2>Recently viewed</h2>{grid(recent.slice(0,4))}</>}
            </section>
          </>
        ) : path==="/brands" ? (
          <Directory names={catalog.brands}/>
        ) : path.startsWith("/brands/") ? (
          <BrandPage name={catalog.brands.find(b=>brandPath(b)===path)}>
            {P.some(x=>brandPath(x.brand)===path) ? grid(P.filter(x=>brandPath(x.brand)===path).map(x=>x.id)) : null}
          </BrandPage>
        ) : path==="/styles" ? <><Styles/><GroupStory/><Gallery/></> : section ? <><Styles current={section}/><Gallery style={section}/><section className="pad"><h2>Shop the pieces</h2>{grid(Array.from(new Set(categories[section].flatMap(n=>looks[n]))))}</section></> : (path === "/collection" || department) ? (
          <section className={"pad catalogue"+(onModel?" modelGrid":"")}>
            <div className="collectionTitle">
              <h1>{translate(department||(sort==="new"?"New in":"Collection"))}</h1>
              {filtered.length>0 && <button onClick={()=>{focus(0);setPieceOnly(false);setAdded("");viewer.current?.showModal()}}>
                <Maximize2/> Full screen
              </button>}
            </div>
            <div className="shopStrip"><a href="/collection">{translate("All pieces")}</a>{shopLinks}</div>
            <div className="toolbar">
              <button onClick={()=>filters.current?.showModal()}><SlidersHorizontal/> {translate("Filters")} {[cat,line,tone,search].filter(Boolean).length||""}</button>
              <span aria-live="polite">{filtered.length} pieces</span>
              {!tone && filtered.some(x=>preview(x.id)) &&
                <div className="viewMode">
                  <button aria-pressed={!onModel} onClick={()=>showModels(false)}>Items</button>
                  <button aria-pressed={onModel} onClick={()=>showModels(true)}>On model</button>
                </div>}
              {inventory.some(i=>i.collection)&&<select aria-label="Collection" value={editName} onChange={e=>filterEdit(e.target.value)}><option value="">All collections</option>{Array.from(new Set(inventory.map(i=>i.collection).filter(Boolean))).map(x=><option key={x}>{x}</option>)}</select>}
              <select aria-label="Sort" value={sort} onChange={e=>order(e.target.value)}><option value="">Featured</option><option value="new">Newest</option><option value="low">Price ↑</option><option value="high">Price ↓</option></select>
            </div>
            <dialog ref={filters} className="filterDrawer" aria-label="Search and filter">
              <div className="row"><h2>Search & filter</h2><button aria-label="Close filters" onClick={()=>filters.current?.close()}><X/></button></div>
              <div className="filters">
              <input
                aria-label="Search pieces"
                placeholder="Search pieces, brands or materials"
                value={search}
                onChange={(e) => query(e.target.value)}
              />
              {[
                [
                  line,
                  range,
                  ["Everyday", "Form / Light", "New forms", "Colour studies","Experimental","Corporate"],
                  "All lines",
                ],
                [
                  cat,
                  filter,
                  Array.from(new Set(P.map((x) => x.slot))),
                  "Category",
                ],
                [tone, tint, Object.keys(colors), "Color"],
              ].map(([val, fn, arr, label]) => (
                <select
                  key={String(label)}
                  aria-label={String(label)}
                  value={String(val)}
                  onChange={(e) => (fn as typeof range)(e.target.value)}
                >
                  <option value="">{String(label)}</option>
                  {(arr as string[]).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              ))}
              </div>
              <button onClick={()=>{query("");range("");tint("");filter("")}}>Clear all</button>
              <button className="cta" onClick={()=>filters.current?.close()}>Show {filtered.length} pieces <ArrowRight/></button>
            </dialog>
            {grid(filtered.map((x) => x.id),true)}
            <dialog ref={viewer} className="collectionViewer" aria-label="Explore collection"
              onKeyDown={e=>{
                if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();step(e.key==="ArrowRight"?1:-1)}
              }}>
              {featured && <>
                <div className="viewerPhoto"
                  onTouchStart={e=>{gesture.current=[e.touches[0].clientX,e.touches[0].clientY]}}
                  onTouchEnd={e=>{
                    const dx=e.changedTouches[0].clientX-gesture.current[0];
                    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-gesture.current[1])) step(dx<0?1:-1);
                  }}>
                  <div className="viewerFrame" key={featured.id+"-"+pieceOnly}
                    style={hasLook&&!pieceOnly&&!tone?{backgroundImage:"url("+hasLook+")"}:undefined}>
                    {hasLook&&!pieceOnly&&!tone
                      ? <img src={hasLook} alt={featured.name+" styled on model"}/>
                      : shot(featured.id,featuredColor)}
                  </div>
                  <button className="exitViewer" aria-label="Close full screen" onClick={()=>viewer.current?.close()}><X/></button>
                  {hasLook&&!tone && <button className="switchPhoto" onClick={()=>setPieceOnly(!pieceOnly)}>{pieceOnly?"On model":"Item only"}</button>}
                </div>
                <div className="viewerPanel">
                  <div className="viewerNav">
                    <span aria-live="polite">{String(focusIndex+1).padStart(2,"0")} / {filtered.length}</span>
                    <button aria-label="Previous piece" onClick={()=>step(-1)}><ArrowLeft/></button>
                    <button aria-label="Next piece" onClick={()=>step(1)}><ArrowRight/></button>
                  </div>
                  <progress aria-label="Collection position" max={filtered.length} value={focusIndex+1}/>
                  <div className="viewerInfo">
                    <small>{featured.brand}</small>
                    <h2>{featured.name}</h2>
                    <div>{money(featured.price)} · {featured.fabric}</div>
                    <p>{featured.detail}</p>
                    <div className="viewerBuy">Quick add · {featuredColor}</div>
                    <div className="viewerSizes">{featured.sizes.map(size=>
                      <button key={size} onClick={()=>{
                        add([{...item(featured.id),size,color:featuredColor}]);
                        setAdded(size==="OS"?"One size":size)
                      }}>{size==="OS"?"One size":size}</button>)}</div>
                    <div className="row">
                      <a href={"/product/"+featured.slug}>Product details <ArrowUpRight/></a>
                      {heart(featured.id)}
                    </div>
                    <div role="status">{added && <a href="/cart">{added} added · View bag ↗</a>}</div>
                  </div>
                </div>
              </>}
            </dialog>
          </section>
        ) : product ? (
          <section className="pad">
<div className="crumbs"><a href="/collection">Collection</a> / {p.slot} / {p.name}</div>
<div className="productLayout"><div className="galleryPane">
<div className="imageRail">
<button aria-label="Item only" aria-pressed={!view} onClick={()=>mode(0)}>{shot(p.id,v.color)}Item only</button>
{preview(p.id) && <button aria-label="Editorial" aria-pressed={view===4} onClick={()=>mode(4)}><img src={preview(p.id)} alt=""/>Editorial</button>}
{p.id<103 && (wornPhoto?["Front"]:["Front","Stride","Back"]).map((name,i)=><button key={name} aria-label={name} aria-pressed={view===i+1} onClick={()=>mode(i+1)}><img src={wornPhoto||photo(index).replace('/looks/',i===0?'/looks/':i===1?'/looks/turn-':'/looks/back-')} alt=""/></button>)}
</div>
<div className="primary">{view===4?<a className="editorialZoom" href={"/api/portrait?size=4k&src="+preview(p.id)} target="_blank" rel="noopener" aria-label="Open 4K editorial photo"><img className="campaignPortrait" src={"/api/portrait?src="+preview(p.id)} alt={"Editorial styling for "+p.name}/></a>:view?scene:<button className="zoomButton" aria-label="Enlarge product photo" onClick={()=>zoom.current?.showModal()}>
  {shot(p.id,v.color)}<ZoomIn/></button>}</div></div>
<dialog className="zoomPhoto" aria-label={p.name} ref={zoom}>
  <button aria-label="Close enlarged photo" onClick={()=>zoom.current?.close()}><X/></button>
  {shot(p.id,v.color)}
</dialog>
<div>{details}
<details className="info"><summary>Size and fit　+</summary><p>{v.size==="OS"?"One size.":label(v.size,uk)+" · "+v.length+" length."} The Studio shows illustrative proportions. UK womenswear equivalents are provisional. Final garment measurements are pending.</p></details>
<details className="info"><summary>Fabric and care　+</summary><p>{p.fabric} · {['Leather','Suede','Wool'].includes(p.fabric)?'Specialist care suggested.':'Cool wash and air dry suggested.'} Confirm care against the final label.</p>{ownDesign && <a href={"/material-lab"+args}>Inspect fabric ↗</a>}</details></div>
</div>
<h2>{p.id>=103?"Similar pieces":"Complete the look"}</h2>
{p.id>=103 ? grid(P.filter(x=>x.id!==p.id && x.slot===p.slot).map(x=>x.id).slice(0,3)) : grid(Array.from(new Set([...looks[index],...(p.slot==="Bottom"?[0,20,11]:[12,4,10])])).filter(i=>i!==p.id).slice(0,3))}
            {recent.length > 1 && (
              <>
                <h2>Recently viewed</h2>
                {grid(recent.slice(1))}
              </>
            )}
          </section>
        ) : studio ? (
          <>
            <section className="fitting">
              <Fitting
                n={model}
                items={look}
                selected={v}
                pick={(piece,lower)=>{set(piece);chooseBottom(!!lower)}}
                open={open}
                uk={uk}
                toggleUK={() => update({ uk: !uk })}
              />
              <div className="shopLook">
                <div className="row">
                  <small>Shop this look</small>
                  <a href="#looks">All {looks.length} ↓</a>
                </div>
                <div className="pieces">
                  {twoPiece ? ["Top", model===23 ? "Shorts" : "Trousers"].map((part,i)=>(
                    <button key={part} aria-pressed={Number(bottom)===i}
                      className={Number(bottom)===i ? "active" : ""}
                      onClick={()=>chooseBottom(i===1)}>{part}</button>
                  )) : look.map((x) => (
                    <button
                      key={x.id}
                      className={v.id === x.id ? "active" : ""}
                      onClick={() => set(x)}
                    >
                      {P[x.id].name}
                    </button>
                  ))}
                </div>
                <a className="row" href={"/product/"+p.slug+args}>View item only ↗</a>
                {details}
                {ownDesign && <a className="inspect" href={"/material-lab" + args}>
                  <img src={texture(p.fabric)} alt="" />
                  {p.fabric} · Inspect material ↗
                </a>}
                <button className="cta" onClick={() => add(look)}>
                  Add look　{money(total(look))}
                </button>
                <button
                  onClick={() => {
                    update({ saved: [look, ...saved].slice(0, 8) });
                    msg("Look saved");
                  }}
                >
                  Save look +
                </button>
                {saved.map((a, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      const index = looks.findIndex(
                        (ids) => ids.join() === a.map((y) => y.id).join(),
                      );
                      if (index >= 0) {
                        update({ model: index, look: a });
                        set(a[0]);
                      }
                    }}
                  >
                    　Restore {i + 1}
                  </button>
                ))}
              </div>
            </section>
            <Gallery open={open} />
          </>
        ) : lab && !ownDesign ? (<section className="pad">No SOLEN materials available.</section>) : lab ? (
          <section className="pad">
            <small>SOLEN Designs only</small><h2>Material Lab</h2>
            <div className="split">
              <div>
                <Lab selected={v} />
                <div className="pieces">
                  {[0, 7, 6, 10, 5, 36, 48].filter(i=>P[i].brand==="SOLEN Designs").map((i) => (
                    <button key={i} onClick={() => set(item(i))}>
                      {P[i].fabric}
                    </button>
                  ))}
                </div>
              </div>
              {details}
            </div>
          </section>
        ) : path === "/lookbook" ? (
          <>
            <GroupStory />
            <Gallery />
            {campaign}
            <a href="/product/halo-jacket">
              <img src="/hero.webp" alt="Shop Halo Jacket" />
            </a>
          </>
        ) : path === "/about" ? (
          <section className="pad">
            <h1>Shaped by light.</h1>
            <p>
              SOLEN is a multi-brand fashion store. Explore independent labels, unbranded staples and our own SOLEN Designs. Our first collection follows the arc of a shadow across cloth. Collection
              001 traces it through curved seams, asymmetric panels and brushed
              metal. Everyday brings that same line to familiar cuts.
            </p>
            {campaign}
          </section>
        ) : path === "/wishlist" ? (
          <section className="pad">
            <h1>Wishlist</h1>
            {grid(wish)}
          </section>
        ) : (
          <section className="pad checkout">
            <h1>
              {done
                ? "Demo complete"
                : path === "/cart"
                  ? translate("Shopping bag")
                  : "Demo checkout"}
            </h1>
            <button onClick={()=>regionDialog.current?.showModal()}><Flag code={market.country}/>{names.of(market.country)} · {market.currency} ⌄</button>
            {bag.map((x, i) => (
              <div key={i} className="row">
                <a href={"/product/" + P[x.id].slug}>
                  {shot(x.id,x.color)}
                  {P[x.id].name}
                </a>
                {x.color}{x.bottomColor && " + " + x.bottomColor} / {label(x.size, uk)} {x.length}
                <div className="options">
                  {[-1, 0, 1].map((d) =>
                    d ? (
                      <button
                        key={d}
                        onClick={() =>
                          update({
                            bag: bag
                              .map((b, j) =>
                                j === i ? { ...b, q: b.q + d } : b,
                              )
                              .filter((b) => b.q),
                          })
                        }
                      >
                        {d < 0 ? "−" : "+"}
                      </button>
                    ) : (
                      <span key={d}>{x.q}</span>
                    ),
                  )}
                </div>
                {money(x.q * P[x.id].price)}
              </div>
            ))}
            {bag.length ? (
              <>
                <h2>Total　{money(total(bag))}</h2>
                {path === "/cart" ? (
                  <a className="cta" href="/checkout">
                    {translate("Checkout")} ↗
                  </a>
                ) : (
                  <form
                    onSubmit={async(e) => {
                      e.preventDefault();
                      if(placing)return;
                      if(uid){
                        place(true);
                        const {error}=await db().rpc("place_demo",{items:bag});
                        place(false);
                        if(error){alert(error.message);return}
                        const {data}=await db().from("demo_orders").select("*").eq("customer",uid).order("placed",{ascending:false});
                        if(data&&member.getState().uid===uid)patchMember({orders:data});
                      }
                      update({ bag: [] });
                      finish(true);
                    }}
                  >
                    <p>{uid?"Demo order saved to your account.":"Sign in before ordering to save order history."} No payment or shipment.</p>
                    <input required type="email" placeholder="Email" />
                    <input required list="addresses" placeholder="Delivery address" /><datalist id="addresses">{addresses.map(a=><option key={a} value={a}/>)}</datalist>
                    <button className="cta" disabled={placing||catalog.source==="pending"}>Place demo order</button>
                  </form>
                )}
              </>
            ) : (
              <a href="/collection">
                {done ? "No payment taken. " : ""}Explore collection ↗
              </a>
            )}
          </section>
        )}
      </main>
      <footer>
        <a href="/"><img src="/mark.svg" alt="Solen" /></a>
        <section><small>Shop</small>{shopLinks}</section>
        <section><small>Discover</small>{nav}</section>
        <section><small>Support</small><a href="/wishlist">Wishlist</a><a href="/cart">Shopping bag</a>
        <details>
          <summary>Customer care</summary>
          <p>
            Concept store · Demo checkout only. Sizing and materials are
            illustrative.
          </p>
        </details>
        </section>
      </footer>
      {note && (
        <a
          className="toast"
          href={note.startsWith("Added") ? "/cart" : undefined}
        >
          {note}
        </a>
      )}
    </>
  );
}

function Flag({code}:{code:string}){
  return <img className="countryFlag" src={"/flags/"+code.toLowerCase()+".svg"} alt=""/>;
}

const authUrl="https://aycofwbntzwvjlazqaow.supabase.co";
const publishableKey="sb_publishable_04N1msqs3-BQYrBoq4pt5g_XnO8LiAT";
function accountReturn(){
  return location.origin+(location.hostname==="fioye3d.github.io"?"/SOLEN/":"/");
}
function Account(){
  const [providers,setProviders]=useState({google:false});
  const [reset,setReset]=useState<"request"|"update"|null>(null);
  function showAccount(){
    dialog.current?.showModal();
    fetch(authUrl+"/auth/v1/settings",{headers:{apikey:publishableKey},cache:"no-store"})
      .then(r=>r.json()).then(({external})=>setProviders({google:!!external.google}))
      .catch(()=>setMessage("Could not load additional sign-in options."));
  }
  const dialog=useRef<HTMLDialogElement>(null);
  const auth=useRef<ReturnType<typeof createClient>["auth"] | null>(null);
  const [email,setEmail]=useState("");
  const [register,setRegister]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    const client=auth.current??=db().auth;
    let last="";
    db().from("inventory").select("*").then(({data})=>{if(data)patchMember({inventory:data})});
    const {data}=client.onAuthStateChange((event,session)=>{const uid=session?.user.id||"";
      if(uid!==last){
        last=uid;
        const meta=session?.user.user_metadata;
        const pic=typeof meta?.avatar_url==="string"&&meta.avatar_url.startsWith("https://lh3.googleusercontent.com/")?meta.avatar_url:"";
        void loadMember(uid,pic,String(meta?.full_name||""))
      }
      setEmail(session?.user.email||session?.user.phone||"");if(event==="PASSWORD_RECOVERY"){setReset("update");dialog.current?.showModal()}});
    return ()=>data.subscription.unsubscribe();
  },[]);
  return <>
    <button aria-label={email?"My account":"Sign in"} onClick={showAccount}><UserRound/></button>
    <dialog className={"accountBox"+(email&&!reset?" signed":"")} ref={dialog} aria-label="SOLEN account" onClose={()=>{setReset(null);setMessage("");setRegister(false);dialog.current?.querySelector("form")?.reset()}}>
      <div className="row">SOLEN<button aria-label="Close account" onClick={()=>dialog.current?.close()}><X/></button></div>
      <h2>{reset?"Reset password":email?"My account":register?"Create account":"Sign in"}</h2>
      {reset?<form key={reset} onSubmit={async e=>{
        e.preventDefault();
        if(!auth.current||busy)return;
        setBusy(true);setMessage("");
        const value=String(new FormData(e.currentTarget).get("value"));
        try{
          const result=reset==="request"?await auth.current.resetPasswordForEmail(value.trim(),{redirectTo:accountReturn()}):await auth.current.updateUser({password:value});
          if(result.error)setMessage(result.error.message);
          else {setMessage(reset==="request"?"If your account exists, check your email for a reset link.":"Password updated.");setReset(null)}
        }catch{setMessage("Unable to connect. Please try again.")}
        finally{setBusy(false)}
      }}>
        {reset==="request"?<label>Email address<input name="value" type="email" autoComplete="email" required/></label>:<label>New password<input name="value" type="password" autoComplete="new-password" minLength={8} required/></label>}
        <button className="authSubmit" disabled={busy}>{reset==="request"?"Send reset link":"Save password"}</button>
        <button type="button" disabled={busy} onClick={()=>{setMessage("");setReset(null)}}>Back</button>
      </form>:email?<><p>{email}</p><Dashboard/><button disabled={busy} onClick={()=>{setReset("update");setMessage("")}}>Change password</button><button className="authSubmit" onClick={async()=>{
        const result=await auth.current?.signOut({scope:"local"});
        setMessage(result?.error?.message||"");
      }}>Sign out</button></>:<>
        <form onSubmit={async e=>{
          e.preventDefault();
          if(!auth.current||busy)return;
          const form=e.currentTarget;
          const fields=new FormData(form);
          const credentials={email:String(fields.get("email")).trim(),password:String(fields.get("password"))};
          setBusy(true);setMessage("");
          try{
            const result=register?await auth.current.signUp({...credentials,options:{emailRedirectTo:accountReturn()}}):await auth.current.signInWithPassword(credentials);
            if(result.error)setMessage(result.error.message);
            else {form.reset();if(!result.data.session)setMessage("Check your email for a confirmation link.")}
          }catch{setMessage("Unable to connect. Please try again.")}
          finally{setBusy(false)}
        }}>
          <label><Mail size={16}/> Gmail or email address<input name="email" type="email" autoComplete="email" required/></label>
          <label>Password<input name="password" type="password" autoComplete={register?"new-password":"current-password"} minLength={register?8:undefined} required/></label>
          <button className="authSubmit" disabled={busy}>{busy?"Please wait…":register?"Create account":"Sign in with email"}</button>
          {!register&&<button type="button" disabled={busy} onClick={()=>{setReset("request");setMessage("")}}>Forgot password?</button>}
          <button type="button" disabled={busy} onClick={()=>{setRegister(!register);setMessage("")}}>{register?"Already registered? Sign in":"Create an account"}</button>
        </form>
        <button className="provider" disabled={!providers.google||busy} onClick={async()=>{
          setBusy(true);setMessage("");
          try{
            const result=await auth.current?.signInWithOAuth({provider:"google",options:{redirectTo:accountReturn()}});
            if(result?.error)setMessage(result.error.message);
          }catch{setMessage("Unable to open Google sign-in.")}
          finally{setBusy(false)}
        }} style={{background:"white",color:"#1f1f1f",justifyContent:"center",gap:12}}><img src="/google.svg" alt="" width={20} height={20} style={{width:20,height:20,filter:"none",objectFit:"contain"}}/>Continue with Google {!providers.google&&<small>Unavailable</small>}</button>
      </>}
      <p role="status">{message}</p>
    </dialog>
  </>
}

type Stock={id:number;stock:number|null;collection:string};
type Receipt={id:string;customer:string;placed:string;status:string;tracking:string;usd:number;lines:{name:string;q:number;size:string;color:string}[]};
type Customer={id:string;name:string;joined:string};
type Listing={id:number;name:string;brand:string;price:number};
let connection:ReturnType<typeof connectStore>;
function db(){return connection??=connectStore()}
function connectStore(){return createClient(authUrl,publishableKey,{global:{fetch:(input,options)=>fetch(input,{...options,keepalive:options?.method==="PATCH"})}})}
const emptyMember={uid:"",admin:false,name:"",avatar:"",addresses:[] as string[],orders:[] as Receipt[],notice:""};
const member=create(()=>({...emptyMember,inventory:[] as Stock[]}));
const patchMember=member.setState;
let epoch=0;
async function loadMember(id:string,avatar:string,name:string){
  const run=++epoch;
  const api=db();
  const guest=shop.getState();
  if(member.getState().uid){shop.setState(initial);try{localStorage.removeItem("solen1")}catch{}}
  patchMember(emptyMember);
  if(!id)return;
  const [basket,profile,admin,orders]=await Promise.all([
    api.from("shopping").select("*").eq("id",id).maybeSingle(),
    api.from("shoppers").select("name").eq("id",id).maybeSingle(),
    api.rpc("store_admin"),
    api.from("demo_orders").select("*").eq("customer",id).order("placed",{ascending:false})
  ]);
  if(run!==epoch)return;
  if(basket.error||profile.error)return patchMember({notice:"Unable to sync account. Reload to retry."});
  if(!profile.data)await api.from("shoppers").insert({id,name:name.slice(0,80)});
  const current=shop.getState();
  const wish=Array.from(new Set<number>([...(basket.data?.wish||[]),...current.wish])).filter(i=>Number.isInteger(i)&&defaults[i]);
  const bag:Item[]=(basket.data?.bag||[]).filter((x:Item)=>x&&Number.isInteger(x.id)&&defaults[x.id]?.sizes.includes(x.size)&&defaults[x.id].palette.includes(x.color)&&Number.isSafeInteger(x.q)&&x.q>0);
  for(const x of current.bag){
    const row=bag.find(y=>y.id===x.id&&y.size===x.size&&y.color===x.color&&y.length===x.length&&y.bottomColor===x.bottomColor);
    if(row)row.q=Math.max(x.q,row.q);else bag.push(x);
  }
  if(run!==epoch)return;
  if(!basket.data||guest.bag.length||guest.wish.length||current.bag.length||current.wish.length){
    const result=await api.from("shopping").upsert({id,bag,wish});
    if(run!==epoch)return;
    if(result.error)return patchMember({notice:"Could not save shopping bag. Reload to retry."});
  }
  patchMember({uid:id,avatar,name:profile.data?.name||name,addresses:basket.data?.addresses||[],orders:orders.data||[],admin:admin.data===true});
  shop.setState({bag,wish});
  try{localStorage.setItem("solen1",JSON.stringify({...shop.getState(),bag:[],wish:[]}))}catch{}
}
let pending=Promise.resolve();
function syncCart(values:Partial<typeof initial>){
  const {uid}=member.getState();
  if(!uid)return false;
  if(values.bag||values.wish)pending=pending.then(async()=>{
    if(member.getState().uid!==uid)return;
    const {error}=await db().from("shopping").update({bag:values.bag,wish:values.wish}).eq("id",uid);
    if(error)patchMember({notice:"Changes could not be synced. Please retry."});
  });
  return true;
}
function History({orders,manage=false}:{orders:Receipt[];manage?:boolean}){
  return <>{!orders.length&&<p>No demo orders yet.</p>}{orders.map(o=><article key={o.id}>
    <strong>#{o.id.slice(0,8)} · {o.status}</strong>
    <p>{new Date(o.placed).toLocaleDateString()} · USD {Number(o.usd).toFixed(2)} · Demo</p>
    {o.lines.map((l,i)=><div key={i}>{l.q} × {l.name} · {l.size} · {l.color}</div>)}
    {o.tracking&&<p>Tracking · {o.tracking}</p>}
    {manage&&<form onSubmit={async e=>{
      e.preventDefault();const fields=Object.fromEntries(new FormData(e.currentTarget));
      const r=await db().from("demo_orders").update(fields).eq("id",o.id).select().single();
      if(r.error)alert(r.error.message);else location.reload()
    }}><select aria-label="Order status" name="status" defaultValue={o.status}>{["Placed","Preparing","Dispatched","Delivered","Cancelled"].map(x=><option key={x}>{x}</option>)}</select>
    <input name="tracking" aria-label="Tracking reference" placeholder="Tracking reference" defaultValue={o.tracking} maxLength={100}/><button>Update demo order</button></form>}
  </article>)}</>
}
function Dashboard(){
 const {uid,admin,avatar,name,addresses,orders,notice}=member();
 const [page,select]=useState("Profile");
 const [info,say]=useState("");
 if(!uid)return <p>{notice||"Loading account…"}</p>;
 async function saveAddresses(next:string[]){
   const r=await db().from("shopping").update({addresses:next}).eq("id",uid).select().single();
   if(!r.error)patchMember({addresses:next});
   say(r.error?.message||"Addresses saved");
 }
 return <div className="desk">
 <div className="identity">{avatar?<img referrerPolicy="no-referrer" alt="" src={avatar}/>:<UserRound/>}<strong>{name||"Welcome"}</strong></div>
 <div className="tabs">{["Profile","Addresses","Orders",...(admin?["Manage store"]:[])].map(x=><button key={x} aria-pressed={page===x} onClick={()=>{select(x);say("")}}>{x}</button>)}</div>
 {page==="Profile"?<><form onSubmit={async e=>{
   e.preventDefault();const value=String(new FormData(e.currentTarget).get("name")).trim();
   const r=await db().from("shoppers").update({name:value}).eq("id",uid).select().single();
   if(!r.error)patchMember({name:value});say(r.error?.message||"Profile saved");
 }}><label>Display name<input required name="name" maxLength={80} defaultValue={name}/></label><button>Save profile</button></form>
 <div className="tabs"><a href="/wishlist">Wishlist ↗</a><a href="/cart">Shopping bag ↗</a><a href="/#personal">For you ↗</a></div></>:page==="Addresses"?<>
 {addresses.map((a,i)=><article key={i}>{a}<button onClick={()=>saveAddresses(addresses.filter((_,n)=>n!==i))}>Remove</button></article>)}
 <form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;const a=String(new FormData(f).get("address")).trim();if(a&&!addresses.includes(a))await saveAddresses([...addresses,a]);f.reset()}}>
 <label>Delivery address<input name="address" required maxLength={300} placeholder="Street, city, postal code, country"/></label><button>Save address</button></form></>:page==="Orders"?<History orders={orders}/>:admin?<Management/>:null}
 <p role="status">{notice||info}</p></div>
}
function Management(){
 const [page,select]=useState("Overview"),[query,search]=useState(""),[message,notify]=useState("");
 const [customers,setCustomers]=useState<Customer[]>([]),[orders,setOrders]=useState<Receipt[]>([]),[products,setProducts]=useState<Listing[]>([]),[brands,setBrands]=useState<{name:string;published:boolean}[]>([]);
 const {inventory}=member();
 useEffect(()=>{
  const api=db();
  Promise.all([api.from("shoppers").select("*"),api.from("demo_orders").select("*").order("placed",{ascending:false}),api.from("products").select("*").order("id"),api.from("brands").select("*").order("name")]).then(([c,o,p,b])=>{
    if(c.error||o.error||p.error||b.error)return notify("Could not load store records");
    setCustomers(c.data);setOrders(o.data);setProducts(p.data);setBrands(b.data)
  })
 },[]);
 const matches=(v:string)=>v.toLowerCase().includes(query.toLowerCase());
 const active=orders.filter(x=>x.status!=="Cancelled");
 const counts=["Placed","Preparing","Dispatched","Delivered","Cancelled"].map(status=>({status,n:orders.filter(o=>o.status===status).length}));
 function saved(error:{message:string}|null){if(error)notify(error.message);else location.reload()}
 return <section><h3>Store management</h3>
 <div className="tabs">{["Overview","Products","Brands","Customers","Demo orders"].map(x=><button key={x} aria-pressed={page===x} onClick={()=>{select(x);search("")}}>{x}</button>)}</div>
 <p role="status">{message}</p>
 {page!=="Overview"&&<input type="search" aria-label="Search records" placeholder={"Search "+page.toLowerCase()} value={query} onChange={e=>search(e.target.value)}/>}
 {page==="Overview"?<>
 <h3>USD {active.reduce((n,o)=>n+Number(o.usd),0).toFixed(2)}</h3><p>Demo order value · Excludes cancellations</p>
 <p>{customers.length} customers · {products.length} products · {inventory.filter(i=>i.stock===0).length} sold out</p>
 {counts.map(({status,n})=><article key={status}>{status} · {n}<meter min={0} max={orders.length||1} value={n}/></article>)}
 <p>No payments collected. Revenue reporting starts with live checkout.</p></>:page==="Products"?products.map(p=>{
 const i=inventory.find(x=>x.id===p.id);if(!i||!matches([p.id,p.name,p.brand,i.collection].join(" ")))return null;
 return <details key={p.id}><summary>{p.name} · {i.stock??"Unset"} in stock</summary>
 <form onSubmit={async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget);
 const {error}=await db().from("products").update({name:f.get("name"),price:Number(f.get("price")),brand:f.get("brand")}).eq("id",p.id).select().single();
 if(error)return notify(error.message);
 saved((await db().from("inventory").update({stock:f.get("stock")===""?null:Number(f.get("stock")),collection:String(f.get("collection")).trim()}).eq("id",p.id).select().single()).error)
 }}>
 <label>Name<input name="name" required defaultValue={p.name}/></label>
 <label>Price in USD<input name="price" type="number" min="0" step=".01" required defaultValue={p.price}/></label>
 <label>Brand<select name="brand" defaultValue={p.brand}>{brands.filter(b=>b.published||b.name===p.brand).map(b=><option key={b.name}>{b.name}</option>)}</select></label>
 <label>Collection<input name="collection" defaultValue={i.collection} maxLength={60}/></label>
 <label>Units available<input type="number" min="0" name="stock" defaultValue={i.stock??""}/></label>
 <button>Save product</button></form></details>}):page==="Brands"?<>
 <form onSubmit={async e=>{e.preventDefault();const name=String(new FormData(e.currentTarget).get("brand")).trim();if(name)saved((await db().from("brands").insert({name,published:true})).error)}}><input aria-label="New brand" name="brand" required maxLength={60}/><button>Add brand</button></form>
 {brands.filter(b=>matches(b.name)).map(b=><article key={b.name}>{b.name}<button disabled={b.published&&products.some(p=>p.brand===b.name)} onClick={async()=>saved((await db().from("brands").update({published:!b.published}).eq("name",b.name).select().single()).error)}>{b.published?"Unlist":"Publish"}</button></article>)}</>:page==="Customers"?customers.filter(c=>matches(c.name+" "+c.id)).map(c=><details key={c.id}><summary>{c.name||"Customer"} · {c.id.slice(0,8)}</summary>Joined {new Date(c.joined).toLocaleDateString()}<History orders={orders.filter(o=>o.customer===c.id)}/></details>):<History manage orders={orders.filter(o=>matches(o.id+" "+o.status+" "+o.customer))}/>}
 </section>
}
