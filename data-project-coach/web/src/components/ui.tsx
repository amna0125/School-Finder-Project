import { useEffect, useState, type ReactNode } from "react";
import { place, typical, getVal, FIGS } from "../lib/county";
import { cap, fmtDate } from "../lib/format";
import type { Approach, Data, School } from "../lib/types";
import { SHORT } from "../lib/constants";

/* ---------- routing: #home, #find, #school-ID, #compare, #method, #data ---------- */
export type View = "home" | "find" | "school" | "compare" | "method" | "data";
export function useRoute(): { view: View; id?: string } {
  const [h, setH] = useState(() => location.hash.slice(1));
  useEffect(() => { const f = () => setH(location.hash.slice(1)); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  if (h.startsWith("school-")) return { view: "school", id: h.slice(7) };
  if (h === "find" || h === "compare" || h === "method" || h === "data") return { view: h };
  return { view: "home" };
}

export function TopBar({ view, n }: { view: View; n: number }) {
  const cur = (v: View | View[]) => ((Array.isArray(v) ? v : [v]).includes(view) ? "page" : undefined);
  return (
    <header className="top">
      <div className="wrap">
        <a className="brand" href="#home"><b>Skolväg</b><span className="tag">Schools in Stockholm county</span></a>
        <nav className="nav" aria-label="Main">
          <a href="#find" aria-current={cur(["find", "school"])}>The map</a>
          <a href="#method" aria-current={cur("method")}>How we check</a>
          <a href="#compare" aria-current={cur("compare")}>Compare ({n})</a>
          <a href="#data" aria-current={cur("data")}>Data</a>
        </nav>
      </div>
    </header>
  );
}

/* ---------- printed emblem: two overlapping inks, picked from the school id ---------- */
const INKS = ["#FFB511", "#FF5DA2", "#2C56C8", "#00A95C"];
export function Emblem({ id, size = 88 }: { id: string; size?: number }) {
  let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = INKS[h % 4], b = INKS[(h >> 3) % 4] === a ? INKS[(h % 4 + 2) % 4] : INKS[(h >> 3) % 4];
  const r = [0, 6, 14, 31][(h >> 6) % 4], cx = 42 + ((h >> 9) % 12);
  return (
    <svg viewBox="0 0 112 112" width={size} height={size} aria-hidden="true">
      <circle className="ink" cx={cx} cy={48} r={38} fill={a} />
      <rect className="ink" x={40} y={42} width={60} height={60} rx={r} fill={b} />
    </svg>
  );
}

export const Stamp = ({ children }: { children: ReactNode }) => <span className="stamp">{children}</span>;
export const levelWords = (l: Approach["lvl"]) => (l === "E" ? "stated outright" : "suggested by the website");
export const monthYear = (d: string | null | undefined) => (d ? fmtDate(d).replace(/^\d+\s/, "") : "");

export function QuoteBlock({ a, big }: { a: Approach; big?: boolean }) {
  return (
    <div className="quote" style={big ? { padding: 0, background: "none" } : undefined}>
      <span className="qm" aria-hidden="true">“</span>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
        <q lang="sv">{a.q}</q>
        <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 14 }}>
          <b>{a.sub || SHORT[a.cat]}</b><span className="small">{cap(levelWords(a.lvl))}</span>
          {a.date && <Stamp>Checked {fmtDate(a.date)}</Stamp>}
          {a.url && <a href={a.url} target="_blank" rel="noreferrer" className="small">source ↗</a>}
        </span>
      </div>
    </div>
  );
}

export function NoProfile({ s }: { s: School }) {
  const none = s.label === "No usable public page";
  return (
    <div className="nodata">
      <span className="ns" aria-hidden="true" />
      <span>{none ? "We couldn’t find a usable website for this school." : "Its website doesn’t describe a particular teaching profile."} <span className="small">We’d rather say so than guess.</span></span>
    </div>
  );
}

export function Key() {
  return (
    <div className="key">
      <span><span className="sq" /><span><b>Blue</b> is measured: Skolverket figures and map data.</span></span>
      <span><span className="qm" style={{ fontSize: 30, width: 12 }} aria-hidden="true">“</span><span><b>Pink</b> is what a school says on its own website, quoted and checked by a person.</span></span>
      <span><span className="ns" /><span><b>Dashed</b> means the website doesn’t say. It may still be true.</span></span>
    </div>
  );
}

/** One measured figure: words, a ruler showing where the school sits, the exact figure and the county's typical value. */
export function RulerRow({ D, s, k }: { D: Data; s: School; k: string }) {
  const f = FIGS[k], v = getVal(s, k), pl = place(D, s, k);
  if (!f) return null;
  const t = typical(D, k);
  return (
    <div className="rrow">
      <span style={{ display: "flex", flexDirection: "column", gap: 2 }}><b style={{ fontSize: 17 }}>{f.label}</b><span className="tiny">{f.src}</span></span>
      <span className={"serif w-" + (pl?.tone ?? "mid")} style={{ fontSize: 23 }}>{v == null ? <span className="small">Not published</span> : pl?.words}</span>
      <span className="ruler" role="img" aria-label={v == null ? "No figure" : `${s.name} is at about the ${pl?.p}th percentile of schools in the county`}>
        <span className="ln" /><span className="mid" /><span className="med" />
        {pl && <span className="me" style={{ left: pl.p + "%" }} />}
      </span>
      <span className="fig">{v == null ? "–" : f.show(v)}<br /><span style={{ color: "var(--muted)" }}>county {f.show(t)}</span></span>
    </div>
  );
}

/** Compact one-line version for result cards. */
export function measuredLine(D: Data, s: School, k: string): { k: string; v: string; w: string; c: string } | null {
  const f = FIGS[k], v = getVal(s, k), pl = place(D, s, k);
  if (!f || v == null || !pl) return null;
  return { k: f.label, v: f.show(v), w: pl.words, c: `county ${f.show(typical(D, k))}` };
}

/** Small trend line with the county's typical value as a dashed line. */
export function Spark({ series, median, label }: { series: Record<string, number> | undefined; median: number | undefined; label: string }) {
  const pers = series ? Object.keys(series).sort() : [];
  if (pers.length < 2) return <div className="small" style={{ padding: "18px 0" }}>Not enough years published.</div>;
  const vals = pers.map(p => series![p]);
  const all = median != null ? [...vals, median] : vals;
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.15 || 1; lo -= pad; hi += pad;
  const X = (i: number) => 6 + (i * 188) / (pers.length - 1), Y = (v: number) => 74 - ((v - lo) / (hi - lo)) * 68;
  const last = vals.length - 1;
  return (
    <svg viewBox="0 0 200 80" style={{ width: "100%", height: "auto" }} role="img" aria-label={`${label}: ${pers[0]} ${vals[0]}, ${pers[last]} ${vals[last]}`}>
      {median != null && <line x1={0} x2={200} y1={Y(median)} y2={Y(median)} stroke="#6E6880" strokeWidth={1.5} strokeDasharray="4 4" />}
      <polyline points={vals.map((v, i) => `${X(i)},${Y(v)}`).join(" ")} fill="none" stroke="#2C56C8" strokeWidth={3} strokeLinejoin="round" />
      <circle cx={X(last)} cy={Y(vals[last])} r={5} fill="#2C56C8" />
    </svg>
  );
}
