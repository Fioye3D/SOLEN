import Store from "./store";
import { catalog } from "./catalog";
export const dynamic = "force-dynamic";
export default async function Home() {
  try { return <Store catalog={await catalog()} />; }
  catch { return <main className="pad"><h1>Catalog temporarily unavailable</h1><a href="/">Try again</a></main>; }
}
