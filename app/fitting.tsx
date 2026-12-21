import { useState, useRef, useEffect } from "react";
import { Plus, ArrowLeft, ArrowRight } from "lucide-react";
import { products as P, colors, Item, label } from "./data";
import { sizes, photo, texture, looks } from "./looks";
const clamp = (n: number) => Math.max(0, Math.min(1, n));
function smooth(t: number) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}
function zone(id: number, n: number) {
  const p = P[id],
    slot = p.slot;
  if (slot === "Bag") return [n === 26 ? 0.315 : 0.69, 0.52, 0.34, 0.65];
  if (slot === "Cap") return [0.51, 0.07, 0.005, 0.105];
  if (slot === "Socks") return [0.57, 0.87, 0.79, 0.93];
  if (slot === "Bottom")
    return [
      0.55,
      [4,33,37,75,78,79].includes(n) ? 0.852 : 0.67,
      [4,33,37,75,78,79].includes(n) ? 0.795 : n === 0 ? 0.526 : 0.474,
      p.name.includes("Shorts") ? 0.705 : 0.918,
    ];
  if(id===86)return [.52,.36,.152,.68];
  if (slot === "Dress" || slot === "Set") return [0.5, 0.45, 0.166, 0.91];
  return [
    slot === "Outer" ? 0.625 : 0.46,
    0.312,
    0.17,
    [6, 36, 40, 45, 46, 56,87,90,91].includes(id)
      ? 0.796
      : [2, 13, 19, 21, 51].includes(n)
        ? 0.412
        : 0.503,
  ];
}
function preview(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  n: number,
  items: Item[],
  height: number,
  body: string,
  bodyWidth: number,
) {
  const w = img.naturalWidth,
    h = img.naturalHeight;
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext("2d")!;
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const g = layer.getContext("2d")!;
  g.drawImage(img, 0, 0);
  const pixels = g.getImageData(0, 0, w, h),
    data = pixels.data;
  const shape = items.map((x) => {
    const p = P[x.id],
      z = zone(x.id, n);
    const color = colors[x.color]
      .slice(1)
      .match(/../g)!
      .map((c) => parseInt(c, 16));
    return {
      length: x.length === "Long" ? 1 : x.length === "Short" ? -1 : 0,
      z,
      slot: p.slot,
      change: x.color !== p.palette[0],
      color,
      delta: x.size === "OS" ? 0 : sizes.indexOf(x.size) - sizes.indexOf(body),
    };
  });
  for (const { z, slot, change, color } of shape) {
    if (!change) continue;
    for (let y = Math.floor(z[2] * h); y < z[3] * h; y++) {
      const row = y * w * 4;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x * 4,
          r = data[i],
          green = data[i + 1],
          b = data[i + 2];
        const lum = 0.25 * r + 0.6 * green + 0.15 * b;
        const bg = row + (x < w / 2 ? 4 : w - 5) * 4;
        const diff = Math.max(
          ...[0, 1, 2].map((k) => Math.abs(data[i + k] - data[bg + k])),
        );
        if (
          diff < 13 ||
          (r - green > 18 && green - b > 6) ||
          Math.abs(x / w - z[0]) >
            (slot === "Cap" ? 0.12 : slot === "Bag" ? 0.115 : 0.3)
        )
          continue;
        if (slot === "Bottom" && n === 0 && lum > 135) continue;
        const amount =
          smooth((diff - 12) / 22) *
          smooth(Math.min(y / h - z[2], z[3] - y / h) * 65);
        for (let k = 0; k < 3; k++) {
          const value = color[k] * (0.58 + lum / 320) + 0.095 * lum;
          data[i + k] = data[i + k] * (1 - amount) + amount * value;
        }
      }
    }
  }
  g.putImageData(pixels, 0, 0);
  const size = sizes.indexOf(body) - 2;
  const lengths = shape.map((a) => a.delta + 4 * a.length);
  const tall = (height - 174) / 36;
  const shift = (y: number) => {
    let v =
      -tall *
      0.041 *
      smooth((y - 0.12) / 0.31) *
      (1 - smooth((y - 0.43) / 0.54));
    for (let i = 0; i < shape.length; i++) {
      const z = shape[i].z;
      const hem = z[3];
      v +=
        lengths[i] *
        Math.min(0.008, (1 - hem) * 0.043) *
        smooth((y - z[2]) / (hem - z[2])) *
        (1 - smooth((y - hem) / (1 - hem)));
    }
    return v;
  };
  ctx.scale(2, 2);
  for (let y = 0; y < h; y++) {
    const t = y / h;
    let width =
      1 +
      (size * 0.049 + (bodyWidth - 100) / 100) *
        smooth((t - 0.135) * 13) *
        (1 - smooth((t - 0.795) * 6));
    for (const a of shape) {
      const z = a.z;
      width +=
        Math.max(-0.115, Math.min(0.16, a.delta * 0.042)) *
        smooth((t - z[2] + 0.035) * 12) *
        (1 - smooth((t - z[3] + 0.015) * 15));
    }
    width -= tall * 0.055 * smooth(t * 6);
    const yy = y + shift(t) * h,
      next = y + 1 + shift((y + 1) / h) * h;
    const margin = ((1 - width) * w) / 2;
    if (margin > 0) {
      ctx.drawImage(layer, 0, y, 2, 1, 0, yy, margin + 1, next - yy + 0.6);
      ctx.drawImage(
        layer,
        w - 2,
        y,
        2,
        1,
        w - margin - 1,
        yy,
        margin + 1,
        next - yy + 0.6,
      );
    }
    ctx.drawImage(layer, 0, y, w, 1, margin, yy, w * width, next - yy + 0.6);
  }
}
type Props = {
  n: number;
  items: Item[];
  selected: Item;
  pick: (x: Item) => void;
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
  const [pose,setPose]=useState("Front")
  const [files,available]=useState<string[]>([])
  const [failed,fail]=useState("")
  const options=["Front","Stride","Back"]
  const source=(p:string)=>photo(n).replace("/looks/","/looks/"+(p==="Front"?"":p==="Back"?"back-":"turn-"))
  const exists=(p:string)=>p==="Front"||files.includes(source(p).slice(7))
  const current=galleryPose|| (exists(pose)&&failed!==source(pose)?pose:"Front")
  const src=source(current)
  useEffect(()=>{fetch('/poses.json',{cache:'no-cache'}).then(r=>r.json()).then(available).catch(()=>{})},[])
  const [width, W] = useState(100);
  const [height, H] = useState(174),
    [body, B] = useState("M"),
    [compare, C] = useState(""),
    [ready, R] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if(!compact)setPose(sessionStorage.getItem("solen-pose")||"Front");
    W(Number(localStorage.getItem("width") || 100));
    H(Number(localStorage.getItem("height") || 174));
    B(localStorage.getItem("body") || "M");
  }, [compact]);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      if (canvas.current) {
        preview(canvas.current, img, n, items, height, body, width);
        R(true);
      }
    };
    img.onerror=()=>fail(src); img.src = src;
    return () => {
      img.onload = null;
    };
  }, [items, n, height, body, width,src]);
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
        " cm    ·    Width " +
        width +
        "%    ·    Usual " +
        label(body, uk) +
        "    ·    Illustrative fit",
      25,
      c.height + 77,
    );
    items.forEach((a, i) =>
      g.fillText(
        P[a.id].name +
          "    /    " +
          a.color +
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
          const score = (x: Item) => {
            const z = zone(x.id, n);
            return Math.hypot(
              (e.clientX - r.left) / r.width - z[0],
              (e.clientY - r.top) / r.height - z[1],
            );
          };
          pick([...items].sort((a, b) => score(a) - score(b))[0]);
        }}
      />
      {compare && (
        <img className="pinned" alt="Pinned comparison" src={compare} />
      )}
      {!compact &&
        items.map((x) => {
          const [left, top] = zone(x.id, n);
          return (
            <button
              key={x.id}
              aria-label={"Select " + P[x.id].name}
              className={"dot " + (selected.id === x.id ? "on" : "")}
              style={{ left: left * 100 + "%", top: top * 100 + "%" }}
              onClick={() => pick(x)}
            >
              <Plus size={15} />
            </button>
          );
        })}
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
                  C("");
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
        <label className="row">
          Body width <span>{width}%</span>
        </label>
        <input
          aria-label="Body width"
          type="range"
          min={85}
          max={120}
          value={width}
          onChange={(e) => {
            W(+e.target.value);
            localStorage.setItem("width", e.target.value);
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
                  ? "Roomier cut"
                  : "Closer cut")}
        </p>
        <p>
          AI model with a 2D silhouette adjustment. UK labels are provisional
          SOLEN womenswear equivalents. Compare proportions only. Actual fit and
          colors may vary.
        </p>
        <button className="row" disabled={!ready} onClick={() => C(compare ? "" : file())}>
          {compare ? "Clear comparison" : "Pin left half"} +
        </button>
        <button
          className="row"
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
<div className="posebar" aria-label="Model pose">{options.filter(exists).map(p=><button key={p} disabled={!ready} aria-pressed={current===p} onClick={()=>{if(current!==p){R(false);setPose(p);sessionStorage.setItem("solen-pose",p)}}}><img alt="" src={source(p)} />{p}</button>)}</div></div>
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
