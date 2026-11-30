/**
 * The real map (MapLibre + free OpenFreeMap tiles), recoloured in the printed inks.
 * School dots are drawn on our own canvas, as on the first site: a dot fills up with how many wishes a school meets.
 */
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef } from "react";
import { useApp } from "../lib/store";
import { kmToTrip, type Travel } from "../lib/county";

maplibregl.setWorkerUrl(workerUrl);
const STYLE = "https://tiles.openfreemap.org/styles/positron";
const PAINT: [RegExp, string, string][] = [
  [/^background$/, "background-color", "#F3EEE4"],
  [/^water$/, "fill-color", "#A9BEEB"],
  [/^waterway/, "line-color", "#A9BEEB"],
  [/^landcover_wood$|^landuse_park$|^park/, "fill-color", "#BFE3C8"],
  [/^landcover_grass/, "fill-color", "#D3EBD6"],
  [/^landuse_residential$/, "fill-color", "#EDE6D8"],
  [/^building/, "fill-color", "#E6DDCB"],
  [/^highway_(minor|path)$/, "line-color", "#FFFCF5"],
  [/^highway_major/, "line-color", "#FFFCF5"],
  [/^highway_motorway/, "line-color", "#FFF4D6"],
  [/^place_/, "text-color", "#1D1B2E"],
  [/^place_/, "text-halo-color", "#F3EEE4"],
  [/^water_name/, "text-color", "#1F4FB0"],
  [/^highway_name/, "text-color", "#4A4658"],
];
export const CMP_INK = ["#FFB511", "#FF5DA2", "#6E93F0", "#00A95C"];

export function RisoMap({ sel, onSelect, travel, height, hover = null, onHover }: { sel: string | null; onSelect: (id: string | null) => void; travel: Travel; height?: string; hover?: string | null; onHover?: (id: string | null) => void }) {
  const { D, R, cmp, home, P, picking, setPicking, setHome } = useApp();
  const wrap = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), tip = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const st = useRef({ R, cmp, home, P, sel, picking, travel, hover: hover as string | null });
  st.current = { ...st.current, R, cmp, home, P, sel, picking, travel, hover };
  const draw = useRef<() => void>(() => {});
  const selRef = useRef(onSelect); selRef.current = onSelect;
  const hovRef = useRef(onHover); hovRef.current = onHover;

  useEffect(() => {
    const MS = D.schools.filter(s => s.lat != null);
    const b = new maplibregl.LngLatBounds(); MS.forEach(s => b.extend([s.lon!, s.lat!]));
    const m = new maplibregl.Map({ container: wrap.current!, style: STYLE, bounds: b, fitBoundsOptions: { padding: 30 }, attributionControl: { compact: true },
      dragRotate: false, pitchWithRotate: false, maxBounds: [[15.5, 58.3], [20.6, 60.7]] });
    m.touchZoomRotate.disableRotation(); map.current = m;
    m.on("style.load", () => {
      for (const l of m.getStyle().layers ?? []) for (const [re, prop, v] of PAINT) { if (!re.test(l.id)) continue; try { (m as unknown as { setPaintProperty: (a: string, b: string, c: unknown) => void }).setPaintProperty(l.id, prop, v); } catch { /* layer lacks it */ } }
      if (!m.getSource("kommuner")) {
        const firstLabel = m.getStyle().layers?.find(l => l.type === "symbol")?.id;
        m.addSource("kommuner", { type: "geojson", data: new URL("data/kommuner.geojson", document.baseURI).href });
        m.addLayer({ id: "kommun-lines", type: "line", source: "kommuner", paint: { "line-color": "#1D1B2E", "line-width": 1, "line-opacity": 0.35, "line-dasharray": [3, 2] } }, firstLabel);
      }
    });
    const c = cv.current!;
    const resize = () => { const r = c.getBoundingClientRect(), d = devicePixelRatio || 1; c.width = r.width * d; c.height = r.height * d; };
    draw.current = () => {
      const { R, cmp, home, P, sel, hover, travel } = st.current;
      const ctx = c.getContext("2d"); if (!ctx) return;
      const d = devicePixelRatio || 1, W = c.width / d, H = c.height / d;
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
      const pt = (lat: number, lon: number) => m.project([lon, lat]);
      const inV = (p: { x: number; y: number }) => p.x > -20 && p.y > -20 && p.x < W + 20 && p.y < H + 20;
      const z = m.getZoom(), rad = Math.min(9, Math.max(4, 2 + (z - 8) * 1.2));
      ctx.fillStyle = "rgba(29,27,46,.28)";
      for (const s of MS) { const r = R.get(s.id); if (r && r.fit) continue; const p = pt(s.lat!, s.lon!); if (!inV(p)) continue; ctx.beginPath(); ctx.arc(p.x, p.y, 1.9, 0, 7); ctx.fill(); }
      if (home && P.near.m) {
        const p = pt(home.lat, home.lon);
        ctx.font = "700 20px Caveat, cursive"; ctx.textAlign = "left";
        [1 / 3, 2 / 3, 1].forEach(f => {
          const q = pt(home.lat + (P.near.km * f) / 111.2, home.lon), ry = Math.abs(p.y - q.y);
          ctx.strokeStyle = "#FF5DA2"; ctx.lineWidth = 2; ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.arc(p.x, p.y, ry, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = "#B0256C"; ctx.fillText(kmToTrip(P.near.km * f, travel), p.x + 6, p.y - ry + 18);
        });
      }
      const fits = [...R.values()].filter(r => r.fit && r.s.lat != null).sort((a, b) => a.met - b.met);
      for (const r of fits) {
        const p = pt(r.s.lat!, r.s.lon!); if (!inV(p)) continue;
        const f = r.n ? r.met / r.n : 0; ctx.globalAlpha = r.unk ? 0.5 : 1;
        ctx.fillStyle = f >= 1 ? "#FFB511" : "#FFFCF5"; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7); ctx.fill();
        if (f > 0 && f < 1) { ctx.fillStyle = "#2C56C8"; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, rad, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = "#1D1B2E"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      }
      cmp.forEach((id, i) => { const s = D.byId.get(id); if (s?.lat == null) return; const p = pt(s.lat, s.lon!); ctx.strokeStyle = CMP_INK[i]; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, rad + 5, 0, 7); ctx.stroke(); });
      for (const id of [hover, sel]) { if (!id) continue; const s = D.byId.get(id); if (s?.lat == null) continue; const p = pt(s.lat, s.lon!); ctx.strokeStyle = "#1D1B2E"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, p.y, rad + 9, 0, 7); ctx.stroke(); }
      if (home) {
        const p = pt(home.lat, home.lon);
        ctx.fillStyle = "#1D1B2E"; ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 1); ctx.lineTo(p.x, p.y - 12); ctx.lineTo(p.x + 11, p.y - 1); ctx.lineTo(p.x + 11, p.y + 11); ctx.lineTo(p.x - 11, p.y + 11); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#FFB511"; ctx.fillRect(p.x - 3, p.y + 2, 6, 9);
      }
      const t = tip.current!, hs = hover && hover !== sel ? D.byId.get(hover) : null;
      if (hs && hs.lat != null) { const p = pt(hs.lat, hs.lon!); t.textContent = hs.name; t.hidden = false; t.style.left = Math.max(80, Math.min(W - 80, p.x)) + "px"; t.style.top = p.y + "px"; } else t.hidden = true;
    };
    const hit = (x: number, y: number) => {
      let best: string | null = null, bd = 14 * 14;
      for (const r of st.current.R.values()) { if (!r.fit || r.s.lat == null) continue; const p = m.project([r.s.lon!, r.s.lat]); const dd = (p.x - x) ** 2 + (p.y - y) ** 2; if (dd < bd) { bd = dd; best = r.s.id; } }
      return best;
    };
    m.on("move", () => draw.current()); m.on("load", () => { resize(); draw.current(); }); m.on("resize", () => { resize(); draw.current(); });
    let last: string | null = null;
    m.on("mousemove", e => { if (st.current.picking) return; const h = hit(e.point.x, e.point.y); m.getCanvas().style.cursor = h ? "pointer" : ""; if (h !== last) { last = h; st.current.hover = h; hovRef.current?.(h); draw.current(); } });
    m.on("mouseout", () => { last = null; st.current.hover = null; hovRef.current?.(null); draw.current(); });
    m.on("click", e => {
      if (st.current.picking) { setPicking(false); setHome({ lat: e.lngLat.lat, lon: e.lngLat.lng, label: "your home" }); return; }
      selRef.current(hit(e.point.x, e.point.y));
    });
    const ro = new ResizeObserver(() => m.resize()); ro.observe(wrap.current!); resize();
    return () => { ro.disconnect(); m.remove(); map.current = null; };
  }, [D]);

  useEffect(() => { draw.current(); }, [R, cmp, home, P, sel, travel, hover]);
  // Zoom to the home circle when home or distance changes.
  useEffect(() => {
    const m = map.current; if (!m || !home) return;
    const km = P.near.m ? P.near.km : 3, dy = km / 111.2, dx = dy / Math.cos((home.lat * Math.PI) / 180);
    m.fitBounds([[home.lon - dx, home.lat - dy], [home.lon + dx, home.lat + dy]], { padding: 30, duration: 600 });
  }, [home, P.near.km, P.near.m]);
  useEffect(() => {
    const m = map.current, s = sel ? D.byId.get(sel) : null;
    if (m && s?.lat != null && !m.getBounds().contains([s.lon!, s.lat])) m.easeTo({ center: [s.lon!, s.lat], duration: 500 });
  }, [sel]);

  return (
    <div className="mapbox" style={height ? { height } : undefined}>
      <div ref={wrap} style={{ position: "absolute", inset: 0 }} aria-label="Map of schools. Dots fill up with how many of your wishes a school meets." role="region" />
      <canvas ref={cv} className="dots" />
      <div className="mapctl">
        <button aria-label="Zoom in" onClick={() => map.current?.zoomIn()}>+</button>
        <button aria-label="Zoom out" onClick={() => map.current?.zoomOut()}>−</button>
        <button aria-label={picking ? "Cancel setting home" : "Set home on the map"} title="Set home on the map" onClick={() => setPicking(!picking)} style={picking ? { background: "#1D1B2E", color: "#F3EEE4" } : undefined}>⌂</button>
      </div>
      {picking && <div className="mappop" style={{ top: 12, bottom: "auto", right: 60 }}><b>Tap where you live</b><button className="linkbtn" onClick={() => setPicking(false)}>Cancel</button></div>}
      <div className="maptip" ref={tip} hidden />
    </div>
  );
}
