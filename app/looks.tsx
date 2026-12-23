import { useState } from "react";
import { products as P, item, Item } from "./data";
export const looks = [
  [0, 2],
  [1, 7],
  [3, 2],
  [5, 4],
  [6, 2],
  [8, 12],
  [9, 0, 4],
  [23, 13, 10],
  [19, 16, 11],
  [12, 18],
  [13, 19],
  [14, 21],
  [15, 18],
  [16, 22],
  [17, 23],
  [18, 2],
  [19, 4],
  [20, 15],
  [21, 31],
  [22, 30],
  [23, 12],
  [24, 13],
  [25],
  [26],
  [27, 24, 12],
  [28, 19, 30],
  [29, 21, 14],
  [30, 32],
  [31, 19],
  [32, 12],
  [33, 2],
  [34, 7],
  [35, 5, 2],
  [36, 2],
  [37, 12],
  [38, 7],
  [39, 23, 63],
  [40, 2],
  [41, 2],
  [42, 12],
  [43, 4],
  [44, 12],
  [45],
  [46],
  [47],
  [48, 2],
  [49, 30],
  [50, 15],
  [51, 13],
  [52, 2],
  [53, 2],
  [54, 24, 2],
  [55, 63],
  [56, 72],
  [57, 2],
  [58, 59],
  [48, 58, 12],
  [60, 7],
  [61, 16],
  [62, 63],
  [64, 65, 31],
  [66, 2],
  [67, 68],
  [69, 12],
  [70, 18, 16],
  [71, 72],
  [73, 74],
  [75, 76],
  [77, 78],
  [79, 12],
  [80, 81],
  [83, 82, 2],[84,24,2],[85,59],[86,13],[87,2],[88,72],[89,63],[90,7],[91,2],[92],[93,2],[94,2],[95],[96],[97,58],[98,2],[99,100],[101,2],[102],
];
export const sizes = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
export function findLook(id: number) {
  const index = looks.findIndex((ids) => ids[0] === id);
  return index < 0
    ? Math.max(
        0,
        looks.findIndex((ids) => ids.includes(id)),
      )
    : index;
}
export function outfit(n: number, selected?: Item) {
  return looks[n].map((id) => (selected?.id === id ? selected : item(id)));
}
export function campaignShot(n: number) {
  return photo(n).replace("/looks/", "/editorial/");
}
export function photo(n: number) {
  return "/looks/" + String(n + 1).padStart(2, "0") + ".webp";
}
export function title(n: number) {
  return P[looks[n][0]].name;
}
export const textures: Record<string, string> = {
  Cotton: "cotton_jersey",
  Denim: "denim_fabric",
  Leather: "brown_leather",
  Wool: "poly_wool_herringbone",
  Knit: "knitted_fleece",
  Linen: "rough_linen",
  Suede: "scuba_suede",
  Canvas: "rough_linen",
  Nylon: "cotton_jersey",
};
export function texture(f: string) {
  return "/" + textures[f] + "-Diffuse.jpg";
}
export const categories: Record<string, number[]> = {
  Corporate:[81,82,83,84,85,86,87,88,89,55,61,71],
  Casual:[12,15,16,18,19,20,21,23,24,25,26,29,41,52,57,68],
  Experimental:[72,73,74,75,76,77,78,79,80,33,34,35,36,37,38,53],
  "Colour stories": [
    54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71,
  ],
  Streetwear: [1, 2, 6, 8, 9, 13, 16, 22, 27, 30, 31, 40, 44, 54, 58, 67, 69],
  Sport: [11, 12, 14, 17, 18, 19, 22, 27, 28, 48, 58, 59, 63, 69],
  Kimonos: [33, 34, 35, 36, 37, 38],
  Tailoring: [0, 4, 5, 21, 29, 38, 52, 55, 61, 64, 66, 70, 71],
  "After dark": [2, 7, 10, 33, 42, 45, 50, 53, 54, 66],
};
export function GroupStory() {
  return (
    <section className="groupStory">
      <img
        loading="lazy"
        src="/crew.webp"
        alt="Three friends in cherry leather, pale blue shirting and rugby stripes"
      />
      {[54, 55, 63].map((n, i) => (
        <a
          key={n}
          href={"/studio?look=" + n}
          style={{ left: [23, 50, 77][i] + "%" }}
        >
          +　{title(n)}
        </a>
      ))}
    </section>
  );
}
export function Gallery({open,style}:{open?:(i:number)=>void;style?:string}) {
  const [category, choose] = useState(style||"All"),
    [tone, tint] = useState("");
  const all = looks.map((_, i) => (i + 54) % looks.length);
  const group = (categories[category] || all).filter(
    (n) => !tone || looks[n].some((id) => P[id].palette[0] === tone),
  );
  return (
    <section id="looks" className="pad">
      <div className="row">
        <h2>{style?style+" looks":looks.length+" ways to wear SOLEN"}</h2>
        <span>{group.length} looks</span>
      </div>
      <div className="pieces">
        {!style&&["All", ...Object.keys(categories)].map((k) => (
          <button
            key={k}
            className={category === k ? "active" : ""}
            onClick={() => {
              choose(k);
              tint("");
            }}
          >
            {k}
          </button>
        ))}
        <select
          aria-label="Filter by look color"
          value={tone}
          onChange={(e) => tint(e.target.value)}
        >
          <option value="">All colours</option>
          {Array.from(
            new Set(
              (categories[category] || all).flatMap((n) =>
                looks[n].map((i) => P[i].palette[0]),
              ),
            ),
          ).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="gallery">
        {group.map((n) => (
          <a
            href={"/studio?look=" + n}
            key={n}
            onClick={
              open
                ? (e) => {
                    e.preventDefault();
                    open(n);
                    window.scrollTo({
                      top: 0,
                      behavior: matchMedia("(prefers-reduced-motion:reduce)")
                        .matches
                        ? "instant"
                        : "smooth",
                    });
                  }
                : undefined
            }
          >
            <img
              loading="lazy"
              src={campaignShot(n)}
              alt={looks[n].map((id) => P[id].name).join(" with ")}
            />
            <div className="row">
              <span>
                {String(n + 1).padStart(2, "0")}　{title(n)}
              </span>
              ↗
            </div>
            <small>
              {Array.from(new Set(looks[n].map((id) => P[id].palette[0]))).join(
                " / ",
              )}
            </small>
          </a>
        ))}
      </div>
    </section>
  );
}
export const editorials:Record<number,number>={81:9,23:2,54:6,69:7,74:8}
export function editorial(n:number){return '/editorial-'+editorials[n]+'.webp'}
const sections=[
 ['Corporate',81,'Sharp suits, shirts and separates for work.'],
 ['Casual',23,'Easy layers and relaxed cuts for everyday wear.'],
 ['Streetwear',54,'Wide denim, leather and cropped outerwear.'],
 ['Sport',69,'Jerseys, track jackets and off-duty sets.'],
 ['Experimental',74,'Sculptural shapes, unexpected layers and asymmetric hems.']
] as const
export function Styles({current,compact}:{current?:string;compact?:boolean}){
const active=sections.find(x=>x[0]===current)
if(compact||current)return <section className={current?'pad styleTitle':'styleTitle'}>{active&&<><div className="sectionLead"><a href={"/studio?look="+active[1]}><img src={campaignShot(active[1])} alt={active[0]}/></a><div><small>Collection 001　 /　 Style edit</small><h1>{active[0]}</h1><p>{active[2]}</p><a className="active" href={"/studio?look="+active[1]}>Try the look ↗</a></div></div></>}<div className="pieces">{sections.map(([name])=><a key={name} className={name===current?'active':''} href={'/styles/'+name.toLowerCase()}>{name}</a>)}</div></section>
return <section className="pad"><div className="row"><h2>Shop by style</h2><a href="/collection">All pieces ↗</a></div><div className="styles">{sections.map(([name,n])=><a key={name} href={'/styles/'+name.toLowerCase()}><img loading="lazy" src={campaignShot(n)} alt={name+" editorial"}/><div className="row">{name}<span>↗</span></div></a>)}</div></section>
}
