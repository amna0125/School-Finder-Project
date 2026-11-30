/**
 * Teachers and results: every school in the county with both figures, as on the first site's chart,
 * drawn in the printed style. Schools that fit the parent's wishes stand out; dashed lines are the county's typical values.
 */
import { useMemo } from "react";
import { fmt } from "../lib/format";
import { useApp } from "../lib/store";
import { typical } from "../lib/county";
import { CMP_INK } from "./RisoMap";

export type YKey = "np6" | "np9" | "salsa";
export const Y_LABEL: Record<YKey, string> = { np6: "Year 6 national tests", np9: "Year 9 national tests", salsa: "Year 9 vs similar pupils" };
const W = 640, H = 600, L = 56, R = 624, T = 16, B = 536;

export function RisoChart({ y, sel, onSelect, hover = null, onHover }: { y: YKey; sel: string | null; onSelect: (id: string | null) => void; hover?: string | null; onHover?: (id: string | null) => void }) {
  const { D, R: res, cmp } = useApp();
  const setHover = (id: string | null) => onHover?.(id);
  const pts = useMemo(() => D.schools.map(s => {
    const t = s.m.teachers?.v, v = y === "salsa" ? s.salsa?.r3 : s.m[y]?.v;
    return t != null && v != null ? { s, t, v } : null;
  }).filter(Boolean) as { s: (typeof D.schools)[number]; t: number; v: number }[], [D, y]);
  const vs = pts.map(p => p.v);
  let lo = Math.min(...vs), hi = Math.max(...vs); const pad = (hi - lo) * 0.04; lo -= pad; hi += pad;
  const tLo = Math.max(0, Math.floor(Math.min(...pts.map(p => p.t)) / 10) * 10);
  const X = (t: number) => L + ((t - tLo) / (100 - tLo)) * (R - L), Y = (v: number) => B - ((v - lo) / (hi - lo)) * (B - T);
  const mx = X(typical(D, "teachers")), my = Y(typical(D, y));
  const step = y === "salsa" ? 20 : 2;
  const yt: number[] = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) yt.push(v);
  const xt: number[] = []; for (let t = Math.ceil(tLo / 20) * 20; t <= 100; t += 20) xt.push(t);
  const fits = pts.filter(p => res.get(p.s.id)?.fit), rest = pts.filter(p => !res.get(p.s.id)?.fit);
  fits.sort((a, b) => (res.get(a.s.id)!.met / (res.get(a.s.id)!.n || 1)) - (res.get(b.s.id)!.met / (res.get(b.s.id)!.n || 1)));
  const hs = hover ? pts.find(p => p.s.id === hover) : null;
  const showV = (v: number) => (y === "salsa" ? (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v)) : fmt(v, 1));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img"
      aria-label={`Qualified teachers against ${Y_LABEL[y].toLowerCase()} for ${pts.length} schools. ${fits.length} that fit your wishes are filled.`} onMouseLeave={() => setHover(null)}>
      <rect x={L} y={T} width={R - L} height={B - T} fill="#F3EEE4" />
      <rect x={mx} y={T} width={R - mx} height={Math.max(0, my - T)} fill="#00A95C" opacity={0.09} />
      <g stroke="#E4DCCB">{xt.map(t => <line key={t} x1={X(t)} x2={X(t)} y1={T} y2={B} />)}{yt.map(v => <line key={v} x1={L} x2={R} y1={Y(v)} y2={Y(v)} />)}</g>
      <line x1={mx} x2={mx} y1={T} y2={B} stroke="#6E6880" strokeWidth={1.5} strokeDasharray="5 5" />
      <line x1={L} x2={R} y1={my} y2={my} stroke="#6E6880" strokeWidth={1.5} strokeDasharray="5 5" />
      <g fontFamily="JetBrains Mono, monospace" fontSize={11} fill="#4A4658">
        {xt.map(t => <text key={t} x={X(t)} y={B + 20} textAnchor="middle">{t}%</text>)}
        {yt.map(v => <text key={v} x={L - 8} y={Y(v) + 4} textAnchor="end">{showV(v)}</text>)}
        <text x={mx + 6} y={B - 8} fontSize={10}>county {fmt(typical(D, "teachers"))} %</text>
        <text x={L + 4} y={my - 6} fontSize={10}>county {showV(typical(D, y))}</text>
      </g>
      <text x={(L + R) / 2} y={H - 8} textAnchor="middle" fontSize={13} fill="#1D1B2E" fontFamily="Instrument Sans, sans-serif">Fully qualified teachers →</text>
      <text x={14} y={(T + B) / 2} textAnchor="middle" transform={`rotate(-90 14 ${(T + B) / 2})`} fontSize={13} fill="#1D1B2E" fontFamily="Instrument Sans, sans-serif">{Y_LABEL[y]} →</text>
      <g fontFamily="Caveat, cursive" fontSize={22} fontWeight={700}>
        <text x={R - 10} y={T + 28} textAnchor="end" fill="#00794A">strong on both</text>
        <text x={L + 12} y={T + 28} fill="#4A4658">higher results</text>
        <text x={R - 10} y={B - 12} textAnchor="end" fill="#4A4658">more qualified teachers</text>
      </g>
      {rest.map(p => <circle key={p.s.id} cx={X(p.t)} cy={Y(p.v)} r={3.4} fill="#B8B0A0" opacity={0.55} />)}
      {fits.map(p => {
        const r = res.get(p.s.id)!, f = r.n ? r.met / r.n : 0, x = X(p.t), yy = Y(p.v), rad = 7, ci = cmp.indexOf(p.s.id);
        const a = -Math.PI / 2 + f * 2 * Math.PI, ex = x + rad * Math.cos(a), ey = yy + rad * Math.sin(a);
        return (
          <g key={p.s.id} style={{ cursor: "pointer" }} opacity={r.unk ? 0.5 : 1} onClick={() => onSelect(p.s.id)} onMouseEnter={() => setHover(p.s.id)}>
            <circle cx={x} cy={yy} r={rad + 5} fill="transparent" />
            <circle cx={x} cy={yy} r={rad} fill={f >= 1 ? "#FFB511" : "#FFFCF5"} stroke="#1D1B2E" strokeWidth={1.4} />
            {f > 0 && f < 1 && <path d={`M${x} ${yy}L${x} ${yy - rad}A${rad} ${rad} 0 ${f > 0.5 ? 1 : 0} 1 ${ex} ${ey}Z`} fill="#2C56C8" />}
            {ci >= 0 && <circle cx={x} cy={yy} r={rad + 4} fill="none" stroke={CMP_INK[ci]} strokeWidth={3} />}
          </g>);
      })}
      {[sel, hover].map((id, i) => { const p = id ? pts.find(q => q.s.id === id) : null; return p ? <circle key={i} cx={X(p.t)} cy={Y(p.v)} r={15} fill="none" stroke="#1D1B2E" strokeWidth={i ? 2 : 3} pointerEvents="none" /> : null; })}
      {hs && <g pointerEvents="none"><rect x={Math.min(R - 220, X(hs.t) + 12)} y={Y(hs.v) - 34} width={210} height={26} fill="#1D1B2E" /><text x={Math.min(R - 220, X(hs.t) + 12) + 8} y={Y(hs.v) - 16} fill="#F3EEE4" fontSize={13} fontFamily="Instrument Sans, sans-serif">{hs.s.name.length > 28 ? hs.s.name.slice(0, 27) + "…" : hs.s.name}</text></g>}
    </svg>
  );
}
