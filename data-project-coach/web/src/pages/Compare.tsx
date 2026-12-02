import { useEffect, useRef, useState, type ReactNode } from "react";
import { CATS, MAXCMP, SVT, SVWHO } from "../lib/constants";
import { cap, fmt, km, store } from "../lib/format";
import { useApp } from "../lib/store";
import type { Fact, School } from "../lib/types";
import { FIGS, getVal, place, tripText, typical, type Travel } from "../lib/county";
import { gapText } from "../components/Salsa";
import { CMP_INK } from "../components/RisoMap";

const GLANCE: [string, string][] = [["teachers", "Fully qualified teachers"], ["ptr", "Small groups (pupils per teacher, reversed)"], ["salsa", "Year 9 vs similar pupils"], ["np6", "National tests, year 6"], ["np9", "National tests, year 9"], ["pass9", "Passed every subject, year 9"], ["sv:parents:sat", "Parents satisfied"], ["green", "Green within 300 m"]];

export function Compare() {
  const { D, cmp, toggleCmp, clearCmp, home } = useApp();
  const [who, setWho] = useState<"parents" | "ak5" | "ak8">("parents");
  const [copied, setCopied] = useState(false);
  const travel = store.get<Travel>("travel", "walk");
  const S = cmp.map(id => D.byId.get(id)!).filter(Boolean);
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = sentinel.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [S.length >= 2]);

  if (S.length < 2) return (
    <section className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 820 }}>
      <h1 style={{ fontSize: "clamp(52px, 7vw, 88px)" }}>Compare <em>schools</em></h1>
      <p className="serif" style={{ fontSize: 24, margin: 0 }}>{S.length ? `You’ve saved ${S[0].name}. Save one more school to compare them side by side.` : `Save schools from the map or a school’s page, and compare up to ${MAXCMP} side by side.`}</p>
      <a className="btn" href="#find" style={{ alignSelf: "start" }}>Find schools</a>
    </section>
  );

  const share = () => { const u = location.href.split("#")[0] + "#compare"; navigator.clipboard?.writeText(u).then(() => setCopied(true)).catch(() => setCopied(true)); };

  return (
    <>
      <section className="wrap" style={{ paddingTop: 56, paddingBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "end", flexWrap: "wrap", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h1 style={{ fontSize: "clamp(52px, 7vw, 88px)" }}>Compare <em>{S.length} schools</em></h1>
          <p style={{ margin: 0, fontSize: 18, maxWidth: 620 }}>The same figures for each school, side by side. Each row says where its figure comes from. You can save up to {MAXCMP}.</p>
        </div>
        <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <button className="linkbtn" onClick={clearCmp}>Remove all</button>
          <button className="btn" onClick={share}>{copied ? "✓ Link copied" : "Share this table"}</button>
        </div>
      </section>

      {/* The school heads stay pinned to the top while scrolling, so the colours and numbers can always be read.
          Once pinned, they shrink to number and name. */}
      <div ref={sentinel} aria-hidden="true" />
      <section className={"wrap cmp-heads" + (stuck ? " stuck" : "")}><div className="heads" style={{ gridTemplateColumns: `repeat(${S.length}, minmax(0, 1fr))` }}>
        {S.map((s, i) => { const d = km(home, s); return (
          <div className="head" key={s.id} style={{ borderTopColor: CMP_INK[i] }}>
            <span className="num" style={{ background: CMP_INK[i] }}>{i + 1}</span>
            <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              <a href={"#school-" + s.id} className="serif nm" style={{ color: "var(--ink)", textDecoration: "none" }}>{s.name}</a>
              <span className="small meta" style={{ fontSize: 13 }}>{cap(s.org)}, {s.grades}, {s.mun}</span>
              {d != null && <span className="hand meta" style={{ fontSize: 22, color: "var(--pink-ink)", lineHeight: 1 }}>{tripText(d, travel)}</span>}
            </span>
            <button className="linkbtn meta" style={{ position: "absolute", right: 10, top: 6, fontSize: 13 }} onClick={() => toggleCmp(s.id)} aria-label={"Remove " + s.name}>Remove</button>
          </div>); })}
      </div></section>

      <section className="wrap" style={{ paddingTop: 48, paddingBottom: 56, display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 12 }}>
          <h2>At a glance: <em>where each sits in the county</em></h2>
          <span className="small">Further right is higher than most schools. The line is the county’s typical school.</span>
        </div>
        <div style={{ borderTop: "1.5px solid var(--ink)" }}>
          {GLANCE.map(([k, l]) => {
            const dots = S.map((s, i) => { const p = place(D, s, k); return p ? { i, p: k === "ptr" ? 100 - p.p : p.p } : null; }).filter(Boolean) as { i: number; p: number }[];
            return (
              <div key={k} className="rrow" style={{ gridTemplateColumns: "3fr 7fr 2fr" }}>
                <span style={{ display: "flex", flexDirection: "column", gap: 2 }}><b>{l}</b><span className="tiny">{FIGS[k].src}. County {FIGS[k].show(typical(D, k))}.</span></span>
                <span className="glance" role="img" aria-label={l + ": " + dots.map(d => `${S[d.i].name} at ${d.p}th percentile`).join(", ")}>
                  <span style={{ position: "absolute", left: 0, right: 0, top: 31, height: 2, background: "var(--rule)" }} />
                  <span style={{ position: "absolute", left: "25%", width: "50%", top: 4, height: 56, background: "rgba(184,176,160,.28)" }} />
                  <span style={{ position: "absolute", left: "50%", top: 0, width: 2, height: 64, background: "var(--ink)" }} />
                  {dots.map(d => <span key={d.i} className="num" style={{ position: "absolute", left: d.p + "%", top: 2 + d.i * 9, width: 26, height: 26, marginLeft: -13, fontSize: 12, background: CMP_INK[d.i] }}>{d.i + 1}</span>)}
                </span>
                <span className="gvals">{S.map((s, i) => { const v = getVal(s, k); return <span key={s.id}><span className="num" style={{ background: CMP_INK[i], width: 18, height: 18, fontSize: 10, borderWidth: 1.5 }}>{i + 1}</span>{v == null ? <span className="muted">{["salsa", "np9", "pass9"].includes(k) && !s.g.includes(9) ? "no year 9" : k === "np6" && !s.g.includes(6) ? "no year 6" : "not published"}</span> : FIGS[k].show(v)}</span>; })}</span>
              </div>);
          })}
        </div>
      </section>

      <section className="band"><div className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 28, paddingTop: 56, paddingBottom: 56 }}>
        <h2>Results</h2>
        <div className="row" style={{ alignItems: "start", gap: 48 }}>
          <SubjectBars S={S} />
          <SalsaBars S={S} />
        </div>
      </div></section>

      <section className="wrap sec row" style={{ paddingTop: 56 }}>
        <div style={{ flex: "1 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ fontSize: 40 }}>Over the years</h2>
          <Trend S={S} k="teachers" label="Fully qualified teachers, %" />
          <Trend S={S} k="np6" label="National tests, year 6 (not adjusted)" />
          <Trend S={S} k="np9" label="National tests, year 9 (not adjusted)" />
          <Trend S={S} k="salsa_gap" label="Year 9 merit points above or below what is expected for the pupils" ref={{ v: 0, label: "as expected" }} />
        </div>
        <div style={{ flex: "1 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 10 }}>
            <h2 style={{ fontSize: 40 }}>What families said</h2>
            <div className="seg" role="tablist" aria-label="Whose answers">{(Object.keys(SVWHO) as (keyof typeof SVWHO)[]).map(k => <button key={k} role="tab" aria-selected={who === k} onClick={() => setWho(k)}>{SVWHO[k]}</button>)}</div>
          </div>
          <div className="sgrid" style={{ gridTemplateColumns: `1.6fr repeat(${S.length}, minmax(0, 1fr)) .8fr` }}>
            <span className="l" /> {S.map((s, i) => <span key={s.id}><span className="num" style={{ background: CMP_INK[i], width: 26, height: 26, fontSize: 12 }}>{i + 1}</span></span>)}<span className="tiny">County</span>
            {SVT.map(([k, l]) => { const m = typical(D, `sv:${who}:${k}`); return [
              <span key={k + "l"} className="l">{l}</span>,
              ...S.map(s => { const v = s.sv?.[who]?.[k as "sat"]?.pos; return <span key={s.id + k} className={v != null && v < m ? "below" : ""} style={{ fontWeight: 600 }}>{v == null ? "–" : v + "%"}</span>; }),
              <span key={k + "m"} style={{ color: "var(--muted)" }}>{fmt(m)}%</span>]; })}
            <span className="l" style={{ fontSize: 13, fontFamily: "var(--sans)" }}>Answers</span>
            {S.map(s => { const g = s.sv?.[who]; const n = g ? Math.max(...Object.values(g).map(t => t?.n ?? 0)) : null; return <span key={s.id} style={{ fontSize: 12 }}>{n ? fmt(n) : "–"}</span>; })}<span />
          </div>
          <span className="small">Shaded: below the county’s typical school. Skolverket school survey, spring 2026. Small schools are not published.</span>
        </div>
      </section>

      <section className="band"><div className="wrap sec row" style={{ alignItems: "start", gap: 48, paddingTop: 56, paddingBottom: 56 }}>
        <SupportBars S={S} />
        <Everyday S={S} />
      </div></section>

      <section className="wrap" style={{ paddingTop: 56, paddingBottom: 72 }}>
        <h2 style={{ fontSize: 34, marginBottom: 14 }}>Teaching profiles, all seven categories</h2>
        <div style={{ overflowX: "auto" }}><div className="sgrid" style={{ gridTemplateColumns: `2fr repeat(${S.length}, minmax(0, 1fr))`, minWidth: 640 }}>
          <span className="l" />{S.map((s, i) => <span key={s.id}><span className="num" style={{ background: CMP_INK[i], width: 26, height: 26, fontSize: 12 }}>{i + 1}</span></span>)}
          {CATS.map(([c, short]) => [<span key={c} className="l">{short}</span>, ...S.map(s => { const a = s.approach.find(x => x.cat === c); return <span key={s.id + c} title={a?.q}>{a ? (a.lvl === "E" ? "● says" : "◐ suggests") : ""}</span>; })])}
        </div></div>
      </section>
    </>
  );
}

function Trend({ S, k, label, ref }: { S: School[]; k: string; label: string; ref?: { v: number; label: string } }) {
  const { D } = useApp();
  const pers = [...new Set(S.flatMap(s => Object.keys(s.h[k] ?? {})))].sort();
  if (pers.length < 2) return null;
  const vals = S.flatMap(s => pers.map(p => s.h[k]?.[p]).filter((v): v is number => v != null));
  const med = ref ? ref.v : D.county[k];
  let lo = Math.min(...vals, med), hi = Math.max(...vals, med); const pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad;
  const X = (i: number) => 20 + (i * 470) / (pers.length - 1), Y = (v: number) => 150 - ((v - lo) / (hi - lo)) * 135;
  return (
    <div style={{ borderTop: "1.5px solid var(--ink)", paddingTop: 12 }}>
      <b>{label}</b>
      <svg viewBox="0 0 520 172" style={{ width: "100%", height: "auto" }} role="img" aria-label={`${label}, ${pers[0]} to ${pers[pers.length - 1]}`}>
        <line x1={20} x2={510} y1={Y(med)} y2={Y(med)} stroke="#6E6880" strokeWidth={1.5} strokeDasharray="5 5" />
        <text x={510} y={Y(med) - 6} textAnchor="end" fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">{ref ? ref.label : "county typical"}</text>
        {S.map((s, i) => { const pts = pers.map((p, j) => s.h[k]?.[p] != null ? `${X(j)},${Y(s.h[k][p])}` : null).filter(Boolean) as string[]; if (!pts.length) return null; const [lx, ly] = pts[pts.length - 1].split(",").map(Number); return (
          <g key={s.id}><polyline points={pts.join(" ")} fill="none" stroke={CMP_INK[i]} strokeWidth={3.5} strokeLinejoin="round" /><circle cx={lx} cy={ly} r={9} fill={CMP_INK[i]} stroke="#1D1B2E" strokeWidth={1.5} /><text x={lx} y={ly + 3.5} textAnchor="middle" fontSize={10} fontWeight={800} fontFamily="Fraunces, serif">{i + 1}</text></g>); })}
        <text x={20} y={168} fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">{pers[0]}</text><text x={490} y={168} textAnchor="end" fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">{pers[pers.length - 1]}</text>
      </svg>
    </div>
  );
}

const short = (n: string, max = 34) => (n.length > max ? n.slice(0, max - 1).trimEnd() + "…" : n);
/** Number in the school's colour, the same badge as in the column heads. */
const Num = ({ i, size = 22 }: { i: number; size?: number }) => <span className="num" style={{ background: CMP_INK[i], width: size, height: size, fontSize: size * 0.48, borderWidth: 1.5 }}>{i + 1}</span>;

/** National tests by subject: one group per subject, one bar per school, county as a dashed line. */
function SubjectBars({ S }: { S: School[] }) {
  const { D } = useApp();
  const yrs = (["6", "9"] as const).filter(y => S.some(s => s.g.includes(+y)));
  const [pick, setPick] = useState<"6" | "9">(yrs[0] ?? "6");
  const yr = yrs.includes(pick) ? pick : yrs[0];
  const subs = [["ma", "Maths"], ["sv", "Swedish"], ["en", "English"]] as const;
  const W = 560, H = 250, top = 22, bot = 34, gw = W / 3, bw = Math.min(46, (gw - 34) / S.length);
  const Y = (v: number) => top + (1 - v / 20) * (H - top - bot);
  const none = !yr || S.every(s => !s.g.includes(+yr) || subs.every(([k]) => s.m[k + yr]?.v == null));
  return (
    <div style={{ flex: "1.2 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <span className="serif" style={{ fontSize: 26 }}>National tests by subject</span>
        {yrs.length > 1 && <span className="seg" role="radiogroup" aria-label="Which year">{yrs.map(y => <button key={y} role="radio" aria-checked={yr === y} onClick={() => setPick(y)}>Year {y}</button>)}</span>}
      </div>
      {none ? <p className="small">None of these schools publish year {yr} national tests.</p> : <>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label={`National tests by subject, year ${yr}: ` + subs.map(([k, l]) => l + " " + S.map(s => `${s.name} ${s.m[k + yr]?.v ?? "not published"}`).join(", ")).join("; ")}>
          {[5, 10, 15, 20].map(v => <g key={v}><line x1={0} x2={W} y1={Y(v)} y2={Y(v)} stroke="#E4DCCB" /><text x={W} y={Y(v) - 4} textAnchor="end" fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">{v}</text></g>)}
          <line x1={0} x2={W} y1={Y(0)} y2={Y(0)} stroke="#1D1B2E" strokeWidth={1.5} />
          {subs.map(([k, l], gi) => {
            const x0 = gi * gw + (gw - bw * S.length) / 2, md = D.county[k + yr];
            return <g key={k}>
              {S.map((s, i) => {
                const v = s.g.includes(+yr) ? s.m[k + yr]?.v : null, x = x0 + i * bw, cx = x + bw / 2;
                if (v == null) return <text key={s.id} x={cx} y={Y(0) - 6} textAnchor="middle" fontSize={12} fill="#4A4658">–</text>;
                return <g key={s.id}>
                  <rect x={x + 3} y={Y(v)} width={bw - 6} height={Y(0) - Y(v)} fill={CMP_INK[i]} stroke="#1D1B2E" strokeWidth={1.5}><title>{s.name}: {fmt(v, 1)}</title></rect>
                  <text x={cx} y={Y(v) - 6} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1D1B2E" fontFamily="JetBrains Mono, monospace">{fmt(v, 1)}</text>
                  <text x={cx} y={Y(0) - 7} textAnchor="middle" fontSize={11} fontWeight={800} fill="#1D1B2E" fontFamily="Fraunces, serif">{i + 1}</text>
                </g>;
              })}
              {md != null && <line x1={x0 - 8} x2={x0 + bw * S.length + 8} y1={Y(md)} y2={Y(md)} stroke="#1D1B2E" strokeWidth={2} strokeDasharray="5 4" />}
              <text x={gi * gw + gw / 2} y={H - 10} textAnchor="middle" fontSize={14} fill="#1D1B2E" fontFamily="Instrument Sans, sans-serif" fontWeight={600}>{l}</text>
            </g>;
          })}
        </svg>
        <span className="small">Average grade points, where A is 20 and F is 0. The dashed line is the county’s typical school. Not adjusted for pupils’ backgrounds. Skolverket, {D.periods["np" + yr]}.</span>
      </>}
    </div>
  );
}

/** SALSA: how far each school's year 9 results are above or below what is expected for its pupils. */
function SalsaBars({ S }: { S: School[] }) {
  const { D } = useApp();
  const county = typical(D, "salsa");
  const vals = S.map(s => s.salsa?.r3).filter((v): v is number => v != null);
  const max = Math.max(20, Math.ceil(Math.max(...vals.map(Math.abs), Math.abs(county)) / 10) * 10);
  const X = (v: number) => 50 + (v / max) * 50; // percent across the track
  return (
    <div style={{ flex: "1 1 420px", minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
      <span className="serif" style={{ fontSize: 26 }}>Year 9, compared with similar pupils</span>
      <span className="small">Merit points above or below what Skolverket expects for each school’s pupils, given their parents’ education, newly arrived pupils and the share of boys. Average of the last three years.</span>
      <div className="salsa-rows">
        <div className="salsa-axis" aria-hidden="true"><span style={{ left: "0%" }}>−{max}</span><span style={{ left: "50%" }}>as expected</span><span style={{ left: "100%" }}>+{max}</span></div>
        {S.map((s, i) => {
          const x = s.salsa;
          return (
            <div key={s.id} className="salsa-row">
              <span className="nm"><Num i={i} />{short(s.name)}</span>
              {x ? <span className="trk" role="img" aria-label={`${s.name}: ${gapText(x.r3)} merit points against expected, ${place(D, s, "salsa")!.words}`}>
                <i className="zero" /><i className="cty" style={{ left: X(county) + "%" }} />
                <b style={{ left: Math.min(X(0), X(x.r3)) + "%", width: Math.abs(X(x.r3) - X(0)) + "%", background: CMP_INK[i] }} />
                <em style={{ left: X(x.r3) + "%", transform: x.r3 >= 0 ? "translateX(6px)" : "translateX(calc(-100% - 6px))" }}>{gapText(x.r3)}</em>
              </span> : <span className="trk hatch"><em className="na">{s.g.includes(9) ? "Not published" : "No year 9 here"}</em></span>}
              <span className="small sub">{x ? `${cap(place(D, s, "salsa")!.words)}.${x.n >= 5 ? ` Number ${x.rank} of ${x.n} in ${s.mun}.` : ""}` : s.g.includes(9) ? "Skolverket only publishes it for schools with at least 15 pupils in year 9." : ""}</span>
            </div>);
        })}
      </div>
      <span className="small">The dashed line is the county’s typical school ({gapText(county)}). Most schools in Stockholm county do better than expected.</span>
    </div>
  );
}

/** Special educators: one bar per school, county as a dashed line. Special teachers underneath. */
function SupportBars({ S }: { S: School[] }) {
  const { D } = useApp();
  const vs = S.map(s => s.m.spec?.v ?? null), c = D.county.spec;
  const max = Math.max(...vs.filter((v): v is number => v != null), c ?? 0) * 1.15 || 1;
  return (
    <div style={{ flex: "1 1 420px", minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 style={{ fontSize: 34 }}>Extra support</h2>
      <span className="small">Special educators (specialpedagoger) at each school, as Skolverket reports them. County {fmt(c, 1)}.</span>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, borderTop: "1.5px solid var(--ink)", paddingTop: 14 }}>
        {S.map((s, i) => { const v = vs[i], st = s.m.stp; return (
          <div key={s.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 600 }}><Num i={i} />{s.name}</span>
            <span className={"hbar" + (v == null ? " hatch" : "")} role="img" aria-label={`${s.name}: ${v == null ? "not reported" : fmt(v, 1) + " special educators"}, county ${fmt(c, 1)}`}>
              {v != null && <b style={{ width: (v / max) * 100 + "%", background: CMP_INK[i] }} />}
              {c != null && <i style={{ left: (c / max) * 100 + "%" }} />}
              <em>{v == null ? (s.m.spec?.st === "few" ? "Too few to publish" : "Not reported") : fmt(v, 1)}</em>
            </span>
            <span className="small" style={{ fontSize: 13 }}>Special teachers (speciallärare): {st?.v != null ? fmt(st.v, 1) + " full-time posts" : st?.st === "few" ? "too few to publish" : "not reported"}</span>
          </div>); })}
      </div>
      <span className="small">The dashed line is the county’s typical school.</span>
    </div>
  );
}

const EVERYDAY: [string, string, (f: Fact) => string][] = [
  ["fritidshem_registered", "Fritidshem", f => (f.v === "yes" ? "Yes" : f.v.startsWith("not applicable") ? "No years F–5" : "Not registered here (may be a sister unit)")],
  ["food_cooked_on_site", "Lunch cooked at school", f => (f.v === "yes" ? "Yes" : "No")],
  ["food_sustainable_or_vegetarian_focus", "Vegetarian or sustainable food", () => "Yes"],
  ["facility_sports_hall", "Sports hall at the school", () => "Yes"],
  ["facility_arts_or_science_rooms", "Arts or science rooms", () => "Yes"],
  ["schoolyard_described", "Schoolyard", f => cap(f.v.replace(/\//g, ", "))],
  ["nature_nearby_stated", "Nature close by", () => "Yes"],
  ["premises_new_or_renovated", "New or renovated building", () => "Yes"],
];

/** What each school says about everyday life, plus fritidshem from the register. */
function Everyday({ S }: { S: School[] }) {
  return (
    <div style={{ flex: "1.3 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 style={{ fontSize: 34 }}>Everyday life</h2>
      <div style={{ overflowX: "auto" }}><div className="sgrid" style={{ gridTemplateColumns: `2fr repeat(${S.length}, minmax(0, 1fr))`, minWidth: 480 }}>
        <span className="l" />{S.map((s, i) => <span key={s.id}><Num i={i} size={26} /></span>)}
        {EVERYDAY.map(([k, l, txt]) => [
          <span key={k} className="l">{l}</span>,
          ...S.map(s => { const f = s.set[k] as Fact | undefined; const t: ReactNode = f ? txt(f) : <span className="muted">–</span>; return <span key={s.id + k} title={f?.q ?? (f ? "" : "The website doesn’t say")} style={{ fontFamily: "var(--sans)", fontSize: 13, fontWeight: f ? 600 : 400 }}>{t}</span>; }),
        ])}
      </div></div>
      <span className="small">Fritidshem is from Skolverket’s register. The rest is what each school says on its website, so a dash means the website doesn’t say, not that the school doesn’t have it. Hover an answer to read the quote.</span>
    </div>
  );
}
