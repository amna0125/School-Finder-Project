/**
 * Where you live. As you type, addresses come from Photon (photon.komoot.io), a free OpenStreetMap geocoder
 * made for search-as-you-type, limited to Stockholm county. Places from the school register
 * (municipalities and areas) are mixed in, and are the fallback if the service can't be reached.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { fold } from "../lib/format";
import { useApp } from "../lib/store";
import type { School } from "../lib/types";

interface Place { label: string; type: string; lat: number; lon: number; key: string }
interface Local extends Place { n: number; f: string; rank: number }

const BBOX = "17.2,58.7,19.4,60.3"; // Stockholm county, roughly
const PHOTON = "https://photon.komoot.io/api/";

function buildPlaces(S: School[]): Local[] {
  const agg = new Map<string, { label: string; type: string; lat: number; lon: number; n: number }>();
  const add = (key: string, label: string, type: string, s: School) => {
    let a = agg.get(key); if (!a) { a = { label, type, lat: 0, lon: 0, n: 0 }; agg.set(key, a); }
    a.lat += s.lat!; a.lon += s.lon!; a.n++;
  };
  for (const s of S) {
    if (s.lat == null) continue;
    add("m:" + s.mun, s.mun, "Municipality", s);
    const parts = (s.addr || "").split(",").map(x => x.trim()); const town = parts[parts.length - 1];
    if (parts.length > 1 && town && town !== s.mun) add("t:" + town, town, `Area in ${s.mun}`, s);
  }
  return [...agg.entries()].map(([key, a]) => ({ ...a, key, lat: a.lat / a.n, lon: a.lon / a.n, f: fold(a.label), rank: a.type === "Municipality" ? 1 : 0 }));
}
function findLocal(P: Local[], q: string, max: number): Local[] {
  q = fold(q).trim(); if (q.length < 2) return [];
  const sc = (p: Local) => (p.f.startsWith(q) ? 0 : p.f.split(/[\s-]/).some(w => w.startsWith(q)) ? 1 : 9);
  return P.map(p => ({ p, s: sc(p) })).filter(x => x.s < 9).sort((a, b) => a.s - b.s || a.p.rank - b.p.rank || b.p.n - a.p.n).slice(0, max).map(x => x.p);
}

type PF = { properties: Record<string, string | undefined>; geometry: { coordinates: [number, number] } };
function fromPhoton(f: PF): Place | null {
  const p = f.properties, [lon, lat] = f.geometry.coordinates;
  if (p.countrycode && p.countrycode !== "SE") return null;
  if (p.county && !/stockholm/i.test(p.county)) return null; // the box also touches Uppsala and Södermanland
  const street = p.street ? p.street + (p.housenumber ? " " + p.housenumber : "") : null;
  const label = street ?? p.name; if (!label) return null;
  const where = [...new Set([p.locality, p.district, p.city ?? p.county].filter(Boolean) as string[])].filter(w => w !== label).slice(0, 2).join(", ");
  const kind = p.housenumber ? "Address" : p.osm_key === "highway" ? "Street" : p.osm_key === "place" ? "Area" : p.osm_key === "amenity" || p.osm_key === "building" ? "Place" : "Place";
  return { label, type: where ? `${kind}, ${where}` : kind, lat, lon, key: `${p.osm_type}${p.osm_id}` };
}

export function PlaceInput({ id, className = "blank", placeholder = "your area" }: { id: string; className?: string; placeholder?: string }) {
  const { D, home, setHome } = useApp();
  const local = useMemo(() => buildPlaces(D.schools), [D]);
  const [text, setText] = useState<string | null>(null);
  const [remote, setRemote] = useState<Place[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "ok" | "offline">("idle");
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState(false);
  const ctl = useRef<AbortController | null>(null);

  // Ask Photon after a short pause in typing; cancel the previous request.
  useEffect(() => {
    const q = (text ?? "").trim();
    if (q.length < 3) { setRemote([]); setState("idle"); return; }
    setState("loading");
    const t = window.setTimeout(() => {
      ctl.current?.abort(); const c = new AbortController(); ctl.current = c;
      const u = `${PHOTON}?q=${encodeURIComponent(q)}&limit=10&bbox=${BBOX}&lat=59.33&lon=18.06`;
      fetch(u, { signal: c.signal }).then(r => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((j: { features: PF[] }) => { const seen = new Set<string>(); setRemote(j.features.map(fromPhoton).filter((p): p is Place => !!p && !seen.has(p.label + p.type) && !!seen.add(p.label + p.type)).slice(0, 6)); setState("ok"); })
        .catch(e => { if ((e as Error)?.name !== "AbortError") { setRemote([]); setState("offline"); } });
    }, 220);
    return () => clearTimeout(t);
  }, [text]);

  const items: Place[] = text != null ? [...remote, ...findLocal(local, text, remote.length ? 2 : 6).filter(l => !remote.some(r => fold(r.label) === l.f))] : [];
  const choose = (p: Place) => { setText(null); setOpen(false); setHome({ lat: p.lat, lon: p.lon, label: p.label }); };
  const val = text ?? (home ? home.label : "");
  return (
    <span className="place">
      <input className={className} id={id} type="text" role="combobox" aria-autocomplete="list" aria-expanded={open && items.length > 0}
        aria-controls={id + "-list"} aria-activedescendant={open && items[idx] ? `${id}-o${idx}` : undefined} aria-label="Where you live: street, address or area" placeholder={placeholder} autoComplete="off"
        style={className === "blank" ? { width: Math.max(5, val.length * 0.62 + 1) + "em" } : undefined}
        value={val}
        onChange={e => { setText(e.target.value); setIdx(0); setOpen(true); }}
        onFocus={e => { if (text == null && home) setText(home.label); e.target.select(); }}
        onBlur={() => setTimeout(() => { setOpen(false); setText(null); }, 150)}
        onKeyDown={e => {
          if (!open) return;
          if (e.key === "ArrowDown") { setIdx(i => Math.min(items.length - 1, i + 1)); e.preventDefault(); }
          else if (e.key === "ArrowUp") { setIdx(i => Math.max(0, i - 1)); e.preventDefault(); }
          else if (e.key === "Enter" && items[idx]) { choose(items[idx]); (e.target as HTMLInputElement).blur(); e.preventDefault(); }
          else if (e.key === "Escape") setOpen(false);
        }} />
      {open && text != null && text.trim().length >= 2 && (
        <ul id={id + "-list"} role="listbox">
          {items.map((p, i) => (
            <li key={p.key + i} id={`${id}-o${i}`} role="option" aria-selected={i === idx} onPointerDown={e => { e.preventDefault(); choose(p); }}>{p.label}<span>{p.type}</span></li>
          ))}
          {!items.length && <li aria-disabled="true">{state === "loading" ? "Looking up addresses…" : "No match in Stockholm county. Try a street or area."}</li>}
          <li aria-hidden="true" style={{ cursor: "default", fontSize: 11, color: "var(--muted)", background: "none" }}>{state === "offline" ? "Address search is offline, so we’re showing areas from the school register." : "Address search: Photon, © OpenStreetMap contributors"}</li>
        </ul>
      )}
    </span>
  );
}
