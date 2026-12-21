import { catalog } from "../../catalog";
export async function GET() {
  try { return Response.json(await catalog()); }
  catch { return Response.json({error:"Catalog unavailable"},{status:503}); }
}
