// Supabase Edge Function: admin creates a club in the database AND its folders in Cloudflare R2.
// POST body: { name }
import { corsHeaders, getCaller, json, slugify } from "../_shared/common.ts";
import { presignUrl } from "../_shared/sigv4.ts";

const ACCOUNT = Deno.env.get("R2_ACCOUNT_ID")!;
const KEY_ID = Deno.env.get("R2_ACCESS_KEY_ID")!;
const SECRET = Deno.env.get("R2_SECRET_ACCESS_KEY")!;
const BUCKET = Deno.env.get("R2_BUCKET") ?? "maptiles";
const HOST = `${ACCOUNT}.r2.cloudflarestorage.com`;

/** R2 has no real folders: a zero-byte object whose key ends in "/" shows up as a folder in the dashboard. */
async function putFolder(key: string): Promise<void> {
  const url = await presignUrl({
    method: "PUT", host: HOST, path: `/${BUCKET}/${key}`,
    accessKeyId: KEY_ID, secretAccessKey: SECRET, expiresIn: 60,
  });
  const r = await fetch(url, { method: "PUT", body: new Uint8Array(0) });
  if (!r.ok) {
    const text = (await r.text()).slice(0, 200);
    throw new Error(`Cloudflare R2 said ${r.status}: ${text || r.statusText}`);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const caller = await getCaller(req);
    if (caller instanceof Response) return caller;
    if (caller.role !== "admin") return json({ error: "Admin role required" }, 403);
    if (!ACCOUNT || !KEY_ID || !SECRET) return json({ error: "R2 secrets are not configured on the server" }, 500);

    const { name } = await req.json();
    const clubName = String(name ?? "").trim();
    if (clubName.length < 2 || clubName.length > 80) return json({ error: "Club name must be 2 to 80 characters" }, 400);

    // Two names that slugify the same ("Club 1" / "club-1") would share one R2 folder, so refuse.
    const slug = slugify(clubName);
    const { data: all } = await caller.admin.from("clubs").select("club_name");
    if ((all ?? []).some((c: { club_name: string }) => slugify(c.club_name) === slug)) {
      return json({ error: `A club with the folder name "${slug}" already exists` }, 409);
    }

    const { data: club, error } = await caller.admin
      .from("clubs").insert({ club_name: clubName, created_by: caller.userId }).select().single();
    if (error || !club) return json({ error: error?.message ?? "Could not create club" }, 400);

    try {
      for (const key of [`${slug}/`, `${slug}/tiles/`, `${slug}/healthmap/`, `${slug}/metadata/`]) await putFolder(key);
    } catch (e) {
      await caller.admin.from("clubs").delete().eq("id", club.id); // keep database and Cloudflare in step
      return json({ error: `Club was not created. ${(e as Error).message}` }, 502);
    }

    return json({ success: true, club, folder: `${slug}/` });
  } catch (e) {
    console.error(e);
    return json({ error: "Internal error" }, 500);
  }
});
