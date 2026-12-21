import { useState, useRef, useEffect } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { products as P, colors, Item, label } from "./data";
import { sizes, photo, texture, looks } from "./looks";
// Masks store a single owner per source pixel. Zero protects skin, shoes and scenery.
export function renderGarments(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  mask: HTMLImageElement | null,
  items: Item[],
) {
  const w = photo.naturalWidth, h = photo.naturalHeight;
  canvas.width = w * 2;
  canvas.height = h * 2;
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const g = layer.getContext("2d", {willReadFrequently:true})!;
  const owners = new Uint8Array(w*h);
  const counts = items.map(() => 0);
  const totals = items.map(() => 0);
  if (mask && mask.naturalWidth === w && mask.naturalHeight === h) {
    g.drawImage(mask, 0, 0);
    const labels = g.getImageData(0,0,w,h).data;
    for (let i=0;i<owners.length;i++) owners[i] = Math.round(labels[4*i]/64);
  }
  g.drawImage(photo, 0, 0);
  const frame = g.getImageData(0,0,w,h), rgb = frame.data;
  const light = (i:number) => .25*rgb[i]+.6*rgb[i+1]+.15*rgb[i+2];
  for (let i=0;i<owners.length;i++) {
    const slot = owners[i]-1;
    if (!items[slot]) continue;
    totals[slot] += light(i*4);
    counts[slot]++;
  }
  const dyes = items.map(x => x.tinted || x.color !== P[x.id].palette[0]
    ? colors[x.color].slice(1).match(/../g)!.map(c=>parseInt(c,16)) : null);
  for (let i=0;i<owners.length;i++) {
    const slot = owners[i]-1, dye = dyes[slot];
    if (!dye) continue;
    const mean = totals[slot]/counts[slot];
    const contrast = (light(i*4)-mean)/(mean+32);
    const edge = owners[i-1]!==owners[i] || owners[i+1]!==owners[i] ||
      owners[i-w]!==owners[i] || owners[i+w]!==owners[i];
    const alpha = edge ? .55 : 1;
    for (let k=0;k<3;k++) {
      const channel = dye[k];
      const shaded = channel + contrast*(contrast<0 ? channel : Math.min(255-channel,channel+42));
      rgb[4*i+k] = rgb[4*i+k]*(1-alpha) + alpha*shaded;
    }
  }
  g.putImageData(frame,0,0);
  canvas.getContext("2d")!.drawImage(layer,0,0,canvas.width,canvas.height);
  return {w,h,owners,counts};
}

type Props = {
  n: number;
  items: Item[];
  selected: Item;
  pick: (x: Item, bottom?:boolean) => void;
  open: (n: number) => void;
  compact?: boolean; galleryPose?:string;
  uk: boolean;
  toggleUK: () => void;
};
export function Fitting({
  n,
  items,
  selected,
  pick,
  open,
  compact, galleryPose,
  uk,
  toggleUK,
}: Props) {
  const split = [22,23,83,84].includes(n);
  const [pose,setPose]=useState("Front")
  const [files,available]=useState<string[]>([])
  const [failed,fail]=useState("")
  const options=["Front","Stride","Back"]
  const source=(p:string)=>photo(n).replace("/looks/","/looks/"+(p==="Front"?"":p==="Back"?"back-":"turn-"))
  const exists=(p:string)=>p==="Front"||files.includes(source(p).slice(7))
  const current=galleryPose|| (exists(pose)&&failed!==source(pose)?pose:"Front")
  const src=source(current)
  useEffect(()=>{fetch('/poses.json',{cache:'no-cache'}).then(r=>r.json()).then(available).catch(()=>{})},[])
  const hit = useRef<ReturnType<typeof renderGarments> | null>(null);
  const [missing, setMissing] = useState<number[]>([]);
  const [height, H] = useState(174),
    [body, B] = useState("M"),
    [compare, C] = useState(""),
    [ready, R] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if(!compact)setPose(sessionStorage.getItem("solen-pose")||"Front");
    H(Number(localStorage.getItem("height") || 174));
    B(localStorage.getItem("body") || "M");
  }, [compact]);
  useEffect(() => {
    let active = true;
    const img = new Image(), mask = new Image();
    img.src = src;
    mask.src = src.replace("/looks/", "/masks/").replace(".webp", ".png");
    Promise.all([img.decode(), mask.decode().then(()=>mask).catch(()=>null)])
      .then(([,labels]) => {
        if (!active || !canvas.current) return;
        const first = items[0];
        const layers = split ? [first, {
          ...first, color:first.bottomColor || P[first.id].palette[0], tinted:!!first.bottomColor
        }] : items;
        const result = renderGarments(canvas.current,img,labels,layers);
        hit.current = result;
        setMissing(items.filter((_,i)=>!result.counts[i]).map(x=>x.id));
        R(true);
      }).catch(()=>{ if(active) fail(src); });
    return () => { active=false; };
  }, [items, src, split]);
  const size = selected.size,
    delta = sizes.indexOf(size) - sizes.indexOf(body);
  const file = (summary = false) => {
    const c = canvas.current!;
    if (!summary) return c.toDataURL();
    const result = document.createElement("canvas");
    result.width = c.width;
    result.height = c.height + 125 + items.length * 32;
    const g = result.getContext("2d")!;
    g.fillStyle = "#f3f1eb";
    g.fillRect(0, 0, result.width, result.height);
    g.drawImage(c, 0, 0);
    g.fillStyle = "#111";
    g.font = "26px Arial";
    g.fillText("S O L E N    /    LOOK " + (n + 1)+"    /    "+current.toUpperCase(), 25, c.height + 38);
    g.font = "19px Arial";
    g.fillText(
      height +
        " cm    ·    Usual " +
        label(body, uk) +
        "    ·    Illustrative fit",
      25,
      c.height + 77,
    );
    items.forEach((a, i) =>
      g.fillText(
        P[a.id].name +
          "    /    " +
          a.color + (a.bottomColor ? " / Bottom " + a.bottomColor : "") +
          "    /    " +
          label(a.size, uk) +
          "    /    " +
          (a.size === "OS" ? "" : a.length || "Regular"),
        25,
        c.height + 112 + i * 32,
      ),
    );
    return result.toDataURL();
  };
  const display = (
    <div className="portrait">
      <canvas
        ref={canvas}
        aria-label={
          "AI model wearing " + items.map((x) => P[x.id].name).join(", ")
        }
        style={{ opacity: ready ? 1 : 0 }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const map = hit.current;
          if (!map || !ready) return;
          const x = Math.floor((e.clientX-r.left)*map.w/r.width);
          const y = Math.floor((e.clientY-r.top)*map.h/r.height);
          const owner = map.owners[y*map.w+x];
          if (owner && split) pick(items[0],owner===2);
          else if (items[owner-1]) pick(items[owner-1]);
        }}
      />
      {compare && (
        <img className="pinned" alt="Pinned comparison" src={compare} />
      )}

      {!compact && (
        <>
          <span className="index">
            Look {String(n + 1).padStart(2, "0")} / {looks.length}
          </span>
          <div className="steps">
            {[-1, 1].map((d) => (
              <button
                key={d}
                aria-label={d === 1 ? "Next look" : "Previous look"}
                onClick={() => {
                  R(false); C("");
                  open((n + d + looks.length) % looks.length);
                }}
              >
                {d === 1 ? <ArrowRight /> : <ArrowLeft />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
  if (compact) return display;
  return (
    <>
      <div className="profile">
        <small>SOLEN / Fitting room</small>
        <h2>Your profile</h2>
        <label className="row">
          Height{" "}
          <span>
            {height} cm · {Math.floor(Math.round(height / 2.54) / 12)}′{" "}
            {Math.round(height / 2.54) % 12}″
          </span>
        </label>
        <input
          aria-label="Height"
          type="range"
          min={145}
          max={210}
          value={height}
          onChange={(e) => {
            H(+e.target.value);
            localStorage.setItem("height", e.target.value);
          }}
        />
        <div className="row">
          Usual size{" "}
          <button onClick={toggleUK}>
            {uk ? "UK / Switch to standard" : "Standard / Switch to UK"}
          </button>
        </div>
        <div className="sizebar">
          {sizes.map((s) => (
            <button
              key={s}
              aria-pressed={s === body}
              onClick={() => {
                B(s);
                localStorage.setItem("body", s);
              }}
            >
              {label(s, uk)}
            </button>
          ))}
        </div>
        <p>
          {size === "OS"
            ? "One size"
            : label(size, uk) +
              " · " +
              (delta === 0
                ? "Your usual size"
                : delta > 0
                  ? "Above your usual size"
                  : "Below your usual size")}
        </p>
        <p>
          Select a garment on the photo or in the list. Height, size and length
          are saved with your download. The model stays in the original pose.
          UK sizes are approximate.
        </p>
        {missing.includes(selected.id) && <p role="status">This piece has no separate color preview in this view. Try another pose.</p>}
        <button className="row" disabled={!ready} onClick={() => C(compare ? "" : file())}>
          {compare ? "Clear comparison" : "Pin left half"} +
        </button>
        <button
          className="row"
          disabled={!ready}
          onClick={() => {
            const a = document.createElement("a");
            a.download = "SOLEN-look-" + (n + 1) + "-"+current+".png";
            a.href = file(true);
            a.click();
          }}
        >
          Download look ↓
        </button>
      </div>
      <div className="modelPhoto">{display}
<div className="posebar" aria-label="Model pose">{options.filter(exists).map(p=><button key={p} disabled={!ready} aria-pressed={current===p} onClick={()=>{if(current!==p){C("");R(false);setPose(p);sessionStorage.setItem("solen-pose",p)}}}><img alt="" src={source(p)} />{p}</button>)}</div></div>
    </>
  );
}
export function Lab({selected:x}:{selected:Item}){
  const [zoom,Z]=useState(1),[light,L]=useState(-20),[pinned,pin]=useState(''),[center,move]=useState([.5,.5])
  const ref=useRef<HTMLCanvasElement>(null)
  const fabric=P[x.id].fabric
  useEffect(()=>{
    let active=true
    const image=(src:string)=>{const i=new Image();i.src=src;return i.decode().then(()=>i)}
    const source=texture(fabric)
    Promise.all([image(source),image(source.replace('Diffuse','nor_gl')),image(source.replace('Diffuse','Rough'))]).then(([base,normal,rough])=>{
      const canvas=ref.current
      if(!canvas||!active)return
      const g=canvas.getContext('2d',{willReadFrequently:true})!,w=canvas.width,h=canvas.height
      const sample=(img:HTMLImageElement)=>{
        const sw=img.width/zoom,sh=sw*h/w
        g.drawImage(img,(img.width-sw)*center[0],(img.height-sh)*center[1],sw,sh,0,0,w,h)
        return g.getImageData(0,0,w,h)
      }
      const frame=sample(base),rgb=frame.data,n=sample(normal).data,r=sample(rough).data
      const dye=colors[x.color].slice(1).match(/../g)!.map(c=>parseInt(c,16))
      const angle=light*Math.PI/180,dx=Math.sin(angle),dz=Math.cos(angle)
      let avg=0
      for(let i=0;i<rgb.length;i+=4)avg+=rgb[i+1]
      avg/=w*h
      for(let i=0;i<rgb.length;i+=4){
        const nx=(n[i]-128)/94,ny=(n[i+1]-128)/94,nz=(n[i+2]-128)/127
        const diffuse=Math.max(0,(nx*dx+ny*.25+nz*dz)/Math.max(.2,Math.hypot(nx,ny,nz)))
        const grain=(rgb[i]*.28+rgb[i+1]*.57+rgb[i+2]*.15)/Math.max(12,avg)
        const highlight=(1-r[i]/255)*Math.pow(diffuse,8)*48
        for(let k=0;k<3;k++)rgb[i+k]=(dye[k]+9)*grain*(.48+.56*diffuse)+highlight
      }
      g.putImageData(frame,0,0)
    }).catch(()=>{if(active&&ref.current)ref.current.style.backgroundImage='url('+source+')'})
    return ()=>{active=false}
  },[x.color,fabric,zoom,light,center])
  return <div className="lab"><div className="cloth"><canvas ref={ref} width={900} height={720} aria-label={fabric+' in '+x.color} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();move([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]);if(zoom===1)Z(2)}}/>{pinned&&<img src={pinned} alt="Pinned material"/>}</div>
  <div className="row"><label>Zoom ×{zoom} <input type="range" min={1} max={5} step={.5} value={zoom} onChange={e=>Z(+e.target.value)}/></label><label>Light {light}° <input type="range" min={-80} max={80} value={light} onChange={e=>L(+e.target.value)}/></label></div>
  <button onClick={()=>pin(pinned?'':ref.current!.toDataURL('image/jpeg',.94))}>{pinned?'Clear comparison':'Pin left half'}</button>
  <p>Tap to examine an area. Illustrative {fabric} study{['Nylon','Canvas'].includes(fabric)?' using a substitute weave':''}. Colors are digital approximations.</p></div>
}
