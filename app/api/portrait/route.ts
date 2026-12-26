import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const cache = new Map<string, Promise<ArrayBuffer>>();
const pattern = /^\/(?:fits\/\d{2}(?:-[A-Za-z]+){1,3}|hd\/(?:back-|turn-)?\d{2}|editorial\/\d{2,3})\.webp$/;

async function render(file: Buffer, height: number) {
  const output = await sharp(file)
    .resize({height, kernel: sharp.kernel.lanczos3})
    .sharpen({sigma: height === 3840 ? 2 : 1, m1: 0.5, m2: 1.2})
    .webp({quality: 94, effort: 2})
    .toBuffer();
  return Uint8Array.from(output).buffer;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const src = params.get("src") || "";
  if (!pattern.test(src)) return new Response(null, {status: 400});
  const height = params.get("size") === "4k" ? 3840 : 1440;
  const key = height + src;
  let data = cache.get(key);
  if (!data) {
    const input = await readFile(path.join(process.cwd(),"public",src)).catch(()=>null);
    if (!input) return new Response(null,{status:404});
    data = cache.get(key);
    if (!data) {
      if(cache.size >= 24) cache.delete(cache.keys().next().value!);
      data = render(input,height);
      cache.set(key,data);
    }
  }
  try {
    return new Response(await data, {headers:{
      "Content-Type":"image/webp",
      "Cache-Control":"public, max-age=86400, s-maxage=604800",
    }});
  } catch {
    cache.delete(key);
    return new Response(null,{status:500});
  }
}
