import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Layers } from 'lucide-react';
import { FILES_URL, MAPBOX_TOKEN, authHeaders, ClubMapData } from '../../lib/clubMapData';

mapboxgl.accessToken = MAPBOX_TOKEN;

type Variant = 'main' | 'normal' | 'health';
type Mode = 'normal' | 'health';

const MODES: { id: Mode; label: string; folder: 'tiles' | 'healthmap' }[] = [
  { id: 'normal', label: 'Normal map', folder: 'tiles' },
  { id: 'health', label: 'Health map', folder: 'healthmap' },
];

const COLORS: [RegExp, string][] = [
  [/boundary/i, '#ffffff'], [/building/i, '#9ca3af'], [/water/i, '#38bdf8'], [/sand/i, '#fcd34d'],
  [/heath/i, '#a78bfa'], [/wetland|shrub/i, '#2dd4bf'], [/wood/i, '#15803d'], [/turf/i, '#4ade80'],
  [/hole|par/i, '#f97316'],
];
const colorFor = (name: string) => COLORS.find(([re]) => re.test(name))?.[1] ?? '#f472b6';

const esc = (v: unknown) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

interface LayerItem { id: string; label: string; visible: boolean }

// ---- keeps linked maps (the compare view) moving together ----
type Peer = { map: mapboxgl.Map; linked: React.MutableRefObject<boolean> };
const groups = new Map<string, Set<Peer>>();

interface Props {
  data: ClubMapData;
  /** 'main' = switchable map with layers panel; 'normal' / 'health' = fixed tile set for comparing */
  variant: Variant;
  /** maps with the same group move together while `linked` is true */
  syncGroup?: string;
  linked?: boolean;
}

const ClubMap: React.FC<Props> = ({ data, variant, syncGroup, linked = true }) => {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const linkedRef = useRef(linked);
  linkedRef.current = linked;

  const isMain = variant === 'main';
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>(variant === 'health' ? 'health' : 'normal');
  const [opacity, setOpacity] = useState<Record<Mode, number>>({ normal: 1, health: 0.85 });
  const [layers, setLayers] = useState<LayerItem[]>([]);
  const [zoom, setZoom] = useState(0);

  useEffect(() => {
    if (!container.current || !MAPBOX_TOKEN) return;
    const modes: Mode[] = isMain ? ['normal', 'health'] : [variant as Mode];
    const initial: Mode = isMain ? (data.ranges.normal ? 'normal' : 'health') : (variant as Mode);
    const q = `?club=${data.slug}`;
    setReady(false);

    const map = new mapboxgl.Map({
      container: container.current,
      style: 'mapbox://styles/mapbox/satellite-streets-v12',
      center: data.bounds
        ? [(data.bounds[0][0] + data.bounds[1][0]) / 2, (data.bounds[0][1] + data.bounds[1][1]) / 2]
        : data.center ?? [0, 20],
      zoom: data.bounds ? 15 : data.center ? 17 : 2,
      transformRequest: (url) => (url.startsWith(FILES_URL) ? { url, headers: authHeaders() } : { url }),
    });
    mapRef.current = map;
    map.addControl(new mapboxgl.NavigationControl({ showCompass: isMain }), 'top-right');
    if (isMain) map.addControl(new mapboxgl.ScaleControl(), 'bottom-right');
    map.on('zoom', () => setZoom(map.getZoom()));
    map.on('error', (e: any) => {
      // Missing tiles (404) are normal at the edges of the course.
      if (e?.error?.status !== 404) console.warn('Map warning:', e?.error?.message || e);
    });

    // linked maps: user-driven moves are copied to the other maps of the group
    let peer: Peer | null = null;
    if (syncGroup) {
      peer = { map, linked: linkedRef };
      if (!groups.has(syncGroup)) groups.set(syncGroup, new Set());
      groups.get(syncGroup)!.add(peer);
      map.on('move', (e: any) => {
        if (!e.originalEvent || !linkedRef.current) return; // programmatic moves carry no originalEvent
        const view = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
        groups.get(syncGroup)?.forEach((p) => { if (p.map !== map && p.linked.current) p.map.jumpTo(view); });
      });
    }

    map.on('load', () => {
      const items: LayerItem[] = [];

      for (const m of MODES.filter((x) => modes.includes(x.id))) {
        const r = data.ranges[m.id];
        if (!r) continue;
        map.addSource(`tiles-${m.id}`, {
          type: 'raster',
          tiles: [`${FILES_URL}/${m.folder}/{z}/{x}/{y}.${data.ext[m.id]}${q}`],
          tileSize: 256, minzoom: r.min, maxzoom: r.max,
        });
        map.addLayer({
          id: `tiles-${m.id}`, type: 'raster', source: `tiles-${m.id}`,
          layout: { visibility: m.id === initial ? 'visible' : 'none' },
          paint: { 'raster-opacity': isMain && m.id === 'health' ? 0.85 : 1, 'raster-fade-duration': 0 },
        });
      }
      if (isMain) setMode(initial);

      data.geos.forEach((g, idx) => {
        const id = `meta-${idx}`;
        const isBoundary = /boundary/i.test(g.name);
        if (!isMain && !isBoundary) return; // compare maps only show the outline
        const color = colorFor(g.name);
        const visibility = isBoundary ? 'visible' : 'none';
        const types = new Set<string>((g.data?.features ?? []).map((f: any) => f.geometry?.type));
        const has = (re: RegExp) => [...types].some((t) => re.test(t));

        map.addSource(id, { type: 'geojson', data: g.data });
        if (has(/Polygon/) && !isBoundary) {
          map.addLayer({ id: `${id}-fill`, type: 'fill', source: id, layout: { visibility },
            paint: { 'fill-color': color, 'fill-opacity': 0.35 } });
          map.on('click', `${id}-fill`, (e) => {
            const props = e.features?.[0]?.properties ?? {};
            const rows = Object.entries(props).map(([k, v]) => `<div><b>${esc(k)}</b>: ${esc(v)}</div>`).join('');
            new mapboxgl.Popup().setLngLat(e.lngLat)
              .setHTML(`<div style="font-size:12px"><b>${esc(g.name.replace(/\.(geo)?json$/i, ''))}</b>${rows}</div>`)
              .addTo(map);
          });
          map.on('mouseenter', `${id}-fill`, () => (map.getCanvas().style.cursor = 'pointer'));
          map.on('mouseleave', `${id}-fill`, () => (map.getCanvas().style.cursor = ''));
        }
        if (has(/Polygon|LineString/)) {
          map.addLayer({ id: `${id}-line`, type: 'line', source: id, layout: { visibility },
            paint: { 'line-color': color, 'line-width': isBoundary ? 3 : 1.5 } });
        }
        if (has(/Point/)) {
          map.addLayer({ id: `${id}-point`, type: 'circle', source: id, layout: { visibility },
            paint: { 'circle-color': color, 'circle-radius': 4, 'circle-stroke-color': '#000', 'circle-stroke-width': 1 } });
        }
        items.push({ id, label: g.name.replace(/\.(geo)?json$/i, '').replace(/_/g, ' '), visible: isBoundary });
      });

      setLayers(items);
      if (data.bounds) map.fitBounds(data.bounds, { padding: 30, duration: 0 });
      else if (data.center) map.jumpTo({ center: data.center, zoom: 17 });
      setZoom(map.getZoom());
      setReady(true);
    });

    return () => {
      if (peer && syncGroup) groups.get(syncGroup)?.delete(peer);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, variant, syncGroup]);

  // main map: switch between normal-map and health-map tiles
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !ready || !isMain) return;
    for (const md of MODES) {
      const id = `tiles-${md.id}`;
      if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', md.id === mode ? 'visible' : 'none');
    }
  }, [mode, ready, isMain]);

  useEffect(() => {
    const m = mapRef.current;
    if (!m || !ready || !isMain) return;
    for (const md of MODES) {
      const id = `tiles-${md.id}`;
      if (m.getLayer(id)) m.setPaintProperty(id, 'raster-opacity', opacity[md.id]);
    }
  }, [opacity, ready, isMain]);

  const toggle = (item: LayerItem) => {
    const m = mapRef.current;
    if (!m) return;
    const visibility = item.visible ? 'none' : 'visible';
    (m.getStyle()?.layers ?? []).filter((l) => l.id.startsWith(`${item.id}-`))
      .forEach((l) => m.setLayoutProperty(l.id, 'visibility', visibility));
    setLayers((prev) => prev.map((l) => (l.id === item.id ? { ...l, visible: !l.visible } : l)));
  };

  // Mapbox counts zoom in 512 px units; the tile folders (QGIS / Google / OSM numbering) are 1 higher.
  const xyzZoom = zoom + 1;
  const shown: Mode = isMain ? mode : (variant as Mode);
  const range = data.ranges[shown];
  const none = !data.ranges.normal && !data.ranges.health;

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex h-full items-center justify-center bg-mist-200 p-6 text-center text-sm text-ink-600">
        Mapbox token missing. Add VITE_MAPBOX_TOKEN to .env and restart the dev server.
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <div ref={container} className="absolute inset-0" />

      {/* ---------- main map: switch + layers ---------- */}
      {isMain && ready && (
        <div className="absolute left-3 top-3 z-10 w-60 rounded-xl border border-mist-300 bg-white/95 p-3.5 text-sm shadow-lg backdrop-blur">
          <div className="mb-3 flex items-center gap-2 font-display font-bold text-ink">
            <Layers className="h-4 w-4 text-turf-600" /> {data.clubName}
          </div>

          <div className="mb-3 flex overflow-hidden rounded-lg border border-mist-300">
            {MODES.map((m) => (
              <button
                key={m.id} type="button" disabled={!data.ranges[m.id]} onClick={() => setMode(m.id)}
                title={data.ranges[m.id] ? '' : 'Not uploaded for this club yet'}
                className={`flex-1 py-1.5 text-xs font-medium ${mode === m.id ? 'bg-turf-600 text-white' : 'bg-white text-ink-600'} disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {range && (
            <div className="mb-3">
              <div className="mb-1 text-xs text-ink-600">Opacity</div>
              <input type="range" min={0.1} max={1} step={0.05} value={opacity[mode]} className="w-full accent-turf-600"
                     onChange={(e) => setOpacity({ ...opacity, [mode]: +e.target.value })} />
            </div>
          )}

          {layers.length > 0 && <div className="mb-1 text-xs text-ink-600">Layers</div>}
          {layers.map((l) => (
            <label key={l.id} className="flex cursor-pointer items-center gap-2 py-0.5 text-ink">
              <input type="checkbox" className="accent-turf-600" checked={l.visible} onChange={() => toggle(l)} /> {l.label}
            </label>
          ))}

          {none && <p className="mt-3 text-xs text-amber-700">No map tiles have been uploaded for this club yet.</p>}
          {range && xyzZoom < range.min && (
            <p className="mt-3 text-xs text-amber-700">Zoom in to level {range.min} to see the {mode === 'normal' ? 'normal' : 'health'} map.</p>
          )}
        </div>
      )}

      {/* ---------- compare maps: label + legend ---------- */}
      {!isMain && ready && (
        <div className="absolute left-3 top-3 z-10 rounded-lg bg-ink/85 px-3 py-1.5 text-sm font-semibold text-white backdrop-blur">
          {variant === 'normal' ? 'Normal map' : 'Health map'}
        </div>
      )}
      {!isMain && ready && !range && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-ink/55 p-6 text-center text-sm font-medium text-white">
          {variant === 'normal' ? 'Normal-map' : 'Health-map'} tiles haven't been uploaded for this club yet.
        </div>
      )}
      {variant === 'health' && ready && range && (
        <div className="absolute bottom-9 right-3 z-10 w-40 rounded-lg bg-white/95 px-2.5 py-2 shadow">
          <div className="health-rule h-2 rounded-full" />
          <div className="mt-1 flex justify-between text-[10px] font-medium text-ink-600"><span>Low</span><span>High</span></div>
        </div>
      )}

      {ready && (
        <div className={`absolute left-3 z-10 rounded-lg border border-mist-300 bg-white/95 px-2.5 py-1.5 shadow ${isMain ? 'bottom-9' : 'bottom-9'}`}>
          <div className="font-display text-xs font-bold text-ink">Zoom {xyzZoom.toFixed(1)}</div>
          {isMain && range && <div className="text-[10px] text-ink-600">Tiles: levels {range.min}–{range.max}</div>}
        </div>
      )}
    </div>
  );
};

export default ClubMap;
