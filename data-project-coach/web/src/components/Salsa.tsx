/** SALSA: year 9 merit value compared with what Skolverket's model expects for the school's pupils. */
import { fmt } from "../lib/format";
import { useApp } from "../lib/store";
import type { Salsa, School } from "../lib/types";

/** SALSA 2025 = spring 2025 = school year 2024/25. */
export const schoolYear = (y: number) => `${y - 1}/${String(y).slice(2)}`;
const ord = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
export const BAND: Record<Salsa["band"], string> = { above: "Above expected", as_expected: "About as expected", below: "Below expected" };
const bandVar = (b: Salsa["band"]) => (b === "above" ? "--good" : b === "below" ? "--bad" : "--muted");

/** "+19 vs expected" style label. */
export const gapText = (v: number, dec = 0) => (Math.abs(v) < 0.5 ? "On expected" : `${v > 0 ? "+" : "−"}${fmt(Math.abs(v), dec)}`);

/** Why a school has no SALSA figure, or null when it should simply not be mentioned. */
export function salsaMissing(s: School): string | null {
  if (s.salsa || !s.g.includes(9)) return null;
  return "Not published for this school. Skolverket only calculates it for schools with at least 15 pupils in year 9 and background data for most of them.";
}

/** Headline card at the top of Results on the school page. */
export function SalsaCard({ s }: { s: School }) {
  const { D } = useApp();
  const x = s.salsa;
  if (!x) { const why = salsaMissing(s); return why ? <div className="salsa none"><div className="sub-h">Results compared with similar pupils</div><p className="note">{why}</p></div> : null; }
  const local = x.n >= 5;
  const peers = D.schools.filter(o => o.salsa && (!local || o.mun === s.mun)).map(o => ({ id: o.id, v: o.salsa!.r3 }));
  const M = Math.max(20, ...peers.map(p => Math.abs(p.v))) * 1.05;
  const pos = (v: number) => `${50 + (v / M) * 50}%`;
  // One grade step = 2.5 merit points; 17 subjects count.
  const raw = Math.abs(x.r3) / 2.5, steps = Math.round(raw), dir = x.r3 > 0 ? "higher" : "lower";
  const gradeText = raw >= 20 ? `More than one grade ${dir} in every subject.` : steps >= 16 ? `Roughly one grade ${dir} in every subject.`
    : steps >= 1 ? `Roughly one grade ${dir} in ${steps} of 17 subjects.` : "";
  const period = x.years === 1 ? schoolYear(x.year) + " only" : `Average ${schoolYear(x.first)} to ${schoolYear(x.year)}` + (x.years < 3 ? ` (${x.years} of the last 3 years)` : "");
  return (
    <div className={"salsa " + x.band}>
      <div className="s-top">
        <div className="sub-h">Results compared with similar pupils <small>year 9</small></div>
        <span className="s-band" style={{ color: `var(${bandVar(x.band)})` }}>{BAND[x.band]}</span>
      </div>
      <div className="s-big">
        <b style={{ color: `var(${bandVar(x.band)})` }}>{gapText(x.r3)}</b>
        <span>{Math.abs(x.r3) < 0.5 ? "merit points: right on what was expected" : `merit points ${x.r3 > 0 ? "above" : "below"} what was expected for these pupils`}</span>
      </div>
      <div className="s-sub">
        {period}.{" "}
        {x.band === "as_expected" ? "Within 10 points of expected, so about as expected."
          : gradeText}
      </div>
      <div className="s-strip" role="img" aria-label={`${s.name} compared with ${local ? "year 9 schools in " + s.mun : "year 9 schools in Stockholm county"}`}>
        <span className="s-zone" style={{ left: pos(-10), width: `calc(${pos(10)} - ${pos(-10)})` }} />
        <span className="s-zero" style={{ left: pos(0) }} />
        {peers.map(p => <span key={p.id} className={"s-dot" + (p.id === s.id ? " me" : "")} style={{ left: pos(p.v) }} title={p.id === s.id ? s.name : D.byId.get(p.id)?.name} />)}
      </div>
      <div className="s-axis"><span>Below expected</span><span>Expected</span><span>Above expected</span></div>
      <div className="s-rank">
        {local ? <><b>{ord(x.rank)} of {x.n}</b> year 9 schools in {s.mun}</>
          : <>Above <b>{fmt(x.pctBelow)} %</b> of year 9 schools in Stockholm county <span className="note">({s.mun} has only {x.n} with this figure)</span></>}
      </div>
      {x.act != null && x.exp != null && <div className="s-ae">{schoolYear(x.year)}: merit value <b>{fmt(x.act)}</b>, expected for these pupils <b>{fmt(x.exp)}</b></div>}
      <p className="note">Skolverket's SALSA model works out the merit value a school would get given its pupils' backgrounds: parents' education, newly arrived pupils and the share of boys. The gap shows how much better or worse the pupils actually did. Most schools in Stockholm county come out above the national expectation, so compare with nearby schools too. It is one measure, not a full verdict on the school.</p>
    </div>
  );
}

/** Trend: actual merit value against expected, gap shaded green above and red below. */
export function SalsaTrend({ s }: { s: School }) {
  const a = s.h.salsa_act, e = s.h.salsa_exp;
  if (!a || !e) return null;
  const pers = Object.keys(a).filter(p => e[p] != null).sort();
  if (pers.length < 2) return null;
  const vals = pers.flatMap(p => [a[p], e[p]]);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.15 || 5; lo -= pad; hi += pad;
  const W0 = 300, H0 = 130, l = 36, r = 10, t = 10, b = 22;
  const X = (i: number) => l + (i / (pers.length - 1)) * (W0 - l - r), Y = (v: number) => t + (1 - (v - lo) / (hi - lo)) * (H0 - t - b);
  const gap = (p: string) => a[p] - e[p];
  const g0 = gap(pers[0]), g1 = gap(pers[pers.length - 1]);
  return (
    <div className="trend">
      <div className="tt">Merit value vs expected, year 9</div>
      <div className="tn">{pers[0].slice(0, 4)} to {pers[pers.length - 1].slice(0, 4)}: gap went from <b>{gapText(g0)}</b> to <b style={{ color: `var(${g1 > g0 ? "--good" : g1 < g0 ? "--bad" : "--muted"})` }}>{gapText(g1)}</b></div>
      <svg viewBox={`0 0 ${W0} ${H0}`} role="img" aria-label="Merit value and expected merit value by school year">
        {[lo + pad, (lo + hi) / 2, hi - pad].map((v, i) => (
          <g key={i}><line x1={l} x2={W0 - r} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={l - 6} y={Y(v) + 3.5} textAnchor="end" fontSize={10} fill="var(--muted)" fontFamily="var(--font)">{fmt(v)}</text></g>
        ))}
        {pers.slice(1).map((p, i) => {
          const q = pers[i], up = gap(q) + gap(p) >= 0;
          return <polygon key={p} points={`${X(i)},${Y(a[q])} ${X(i + 1)},${Y(a[p])} ${X(i + 1)},${Y(e[p])} ${X(i)},${Y(e[q])}`} fill={`var(${up ? "--good" : "--bad"})`} opacity={0.14} />;
        })}
        {pers.map((p, i) => (pers.length <= 6 || (pers.length - 1 - i) % 2 === 0) && <text key={p} x={X(i)} y={H0 - 5} textAnchor="middle" fontSize={10} fill="var(--muted)" fontFamily="var(--font)">{p.slice(2, 4)}/{p.slice(5)}</text>)}
        <polyline points={pers.map((p, i) => `${X(i)},${Y(e[p])}`).join(" ")} fill="none" stroke="var(--muted)" strokeWidth={2} strokeDasharray="5 4" />
        <polyline points={pers.map((p, i) => `${X(i)},${Y(a[p])}`).join(" ")} fill="none" stroke="var(--brand)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {pers.map((p, i) => (
          <circle key={p} cx={X(i)} cy={Y(a[p])} r={i === pers.length - 1 ? 4.5 : 3} fill={i === pers.length - 1 ? "var(--brand)" : "var(--surface)"} stroke="var(--brand)" strokeWidth={2}>
            <title>{p}: merit value {fmt(a[p])}, expected {fmt(e[p])} ({gapText(gap(p))})</title>
          </circle>
        ))}
      </svg>
      <div className="keyline"><span><i style={{ width: 14, height: 0, borderTop: "2.5px solid var(--brand)" }} />Merit value</span><span><i style={{ width: 14, height: 0, borderTop: "2px dashed var(--muted)" }} />Expected for these pupils</span></div>
    </div>
  );
}
