import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export const MAPBOX_TOKEN: string = import.meta.env.VITE_MAPBOX_TOKEN || import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '';

// Tiles and GeoJSON are read through the `club-files` Edge Function, which checks the user's club.
export const FILES_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/club-files`;

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'club';

// ---- current access token, readable synchronously (Mapbox's transformRequest needs that) ----
let currentToken = '';
supabase.auth.onAuthStateChange((_e, s) => { if (s?.access_token) currentToken = s.access_token; });
export const authHeaders = () => ({ Authorization: `Bearer ${currentToken}` });
async function ensureToken() {
  const { data } = await supabase.auth.getSession();
  if (data.session?.access_token) currentToken = data.session.access_token;
}

export interface TileRange { min: number; max: number }
export interface GeoLayer { name: string; data: any }

export interface ClubMapData {
  clubId: string;
  clubName: string;
  slug: string;
  ranges: { normal: TileRange | null; health: TileRange | null };
  ext: { normal: string; health: string };
  geos: GeoLayer[];
  /** [[west, south], [east, north]] of the course boundary (or of all layers) */
  bounds: [[number, number], [number, number]] | null;
  /** fallback centre taken from a tile when there are no GeoJSON layers */
  center: [number, number] | null;
}

function extend(b: { w: number; s: number; e: number; n: number }, coords: any) {
  if (!Array.isArray(coords)) return;
  if (typeof coords[0] === 'number') {
    b.w = Math.min(b.w, coords[0]); b.e = Math.max(b.e, coords[0]);
    b.s = Math.min(b.s, coords[1]); b.n = Math.max(b.n, coords[1]);
  } else coords.forEach((c) => extend(b, c));
}

function tileCenter(z: number, x: number, y: number): [number, number] {
  const n = 2 ** z;
  const lon = ((x + 0.5) / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n))) * 180) / Math.PI;
  return [lon, lat];
}

async function loadClubMapData(clubId: string): Promise<ClubMapData> {
  await ensureToken();

  const { data: club } = await supabase.from('clubs').select('club_name').eq('id', clubId).single();
  if (!club) throw new Error('Club not found');
  const slug = slugify(club.club_name);
  const q = `?club=${slug}`;

  // Which zoom levels were uploaded for each tile folder ("tiles" = normal map, "healthmap" = health map)?
  const probe = async (folder: string) => {
    const counts = await Promise.all(
      Array.from({ length: 12 }, (_, i) => i + 12).map(async (z) => ({
        z,
        n: (await supabase.from('tiles').select('*', { count: 'exact', head: true })
          .eq('club_id', clubId).like('file_path', `%/${folder}/${z}/%`)).count ?? 0,
      }))
    );
    const zs = counts.filter((c) => c.n > 0).map((c) => c.z);
    const { data: first } = await supabase.from('tiles').select('file_path')
      .eq('club_id', clubId).like('file_path', `%/${folder}/%`).limit(1);
    return { zs, first: first?.[0]?.file_path as string | undefined };
  };
  const [normal, health] = await Promise.all([probe('tiles'), probe('healthmap')]);

  // GeoJSON course layers
  const { data: metaRows } = await supabase.from('metadata').select('file_name, file_path')
    .eq('club_id', clubId).order('file_name');
  const geos = (
    await Promise.all(
      (metaRows || []).filter((r: any) => /\.(geo)?json$/i.test(r.file_name)).map(async (r: any) => {
        try {
          const rest: string = r.file_path.split('/metadata/')[1] ?? r.file_name;
          const url = `${FILES_URL}/metadata/${rest.split('/').map(encodeURIComponent).join('/')}${q}`;
          const res = await fetch(url, { headers: authHeaders() });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return { name: r.file_name as string, data: await res.json() } as GeoLayer;
        } catch (e) {
          console.warn('Could not load layer', r.file_name, e);
          return null;
        }
      })
    )
  ).filter(Boolean) as GeoLayer[];

  // Where to look: course boundary if present, else all layers, else the first tile
  const b = { w: 180, s: 90, e: -180, n: -90 };
  const boundary = geos.find((g) => /boundary/i.test(g.name));
  for (const g of boundary ? [boundary] : geos) {
    for (const f of g.data?.features ?? []) if (f.geometry?.coordinates) extend(b, f.geometry.coordinates);
  }
  const bounds: ClubMapData['bounds'] = b.w <= b.e ? [[b.w, b.s], [b.e, b.n]] : null;

  const anyFirst = normal.first ?? health.first;
  const m0 = anyFirst?.match(/(\d+)\/(\d+)\/(\d+)\.\w+$/);
  const center = !bounds && m0 ? tileCenter(+m0[1], +m0[2], +m0[3]) : null;

  const range = (zs: number[]): TileRange | null => (zs.length ? { min: Math.min(...zs), max: Math.max(...zs) } : null);
  return {
    clubId, clubName: club.club_name, slug,
    ranges: { normal: range(normal.zs), health: range(health.zs) },
    ext: {
      normal: (normal.first?.split('.').pop() || 'png').toLowerCase(),
      health: (health.first?.split('.').pop() || 'png').toLowerCase(),
    },
    geos, bounds, center,
  };
}

/** Loads everything the maps need once, so several maps on one page can share it. */
export function useClubMapData(clubId?: string) {
  const [data, setData] = useState<ClubMapData | null>(null);
  const [loading, setLoading] = useState(!!clubId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clubId) { setData(null); setLoading(false); setError(null); return; }
    let alive = true;
    setLoading(true); setError(null); setData(null);
    loadClubMapData(clubId)
      .then((d) => { if (alive) { setData(d); setLoading(false); } })
      .catch((e) => { if (alive) { setError(e.message || 'Could not load the map data'); setLoading(false); } });
    return () => { alive = false; };
  }, [clubId]);

  return { data, loading, error };
}
