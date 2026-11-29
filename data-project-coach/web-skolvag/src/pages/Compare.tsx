import { useState } from "react";
import { CATS, MAXCMP, SHORT, SVT, SVWHO } from "../lib/constants";
import { fmt, km, store } from "../lib/format";
import { useApp } from "../lib/store";
import type { Fact, School } from "../lib/types";
import { FIGS, getVal, place, tripText, typical, type Travel } from "../lib/county";
import { gapText } from "../components/Salsa";
import { levelWords } from "../components/ui";
import { CMP_INK } from "../components/RisoMap";

const GLANCE: [string, string][] = [["teachers", "Fully qualified teachers"], ["ptr", "Small groups (pupils per teacher, reversed)"], ["salsa", "Year 9 vs similar pupils"], ["np6", "National tests, year 6"], ["pass9", "Passed every subject, year 9"], ["sv:parents:sat", "Parents satisfied"], ["green", "Green within 300 m"]];

export function Compare() {
  const { D, cmp, toggleCmp, clearCmp, home } = useApp();
  const [who, setWho] = useState<"parents" | "ak5" | "ak8">("parents");
  const [copied, setCopied] = useState(false);
  const travel = store.get<Travel>("travel", "walk");
  const S = cmp.map(id => D.byId.get(id)!).filter(Boolean);

  if (S.length < 2) return (
    <section className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 820 }}>
      <span className="eyebrow">Your notebook · {S.length} of {MAXCMP}</span>
      <h1 style={{ fontSize: "clamp(56px, 7vw, 96px)" }}>The kitchen <em>table.</em></h1>
      <p className="serif" style={{ fontSize: 24, margin: 0 }}>{S.length ? `${S[0].name} is in your notebook. Add one more school to compare them side by side.` : "Add schools to your notebook from the map or a school’s page, and compare up to four side by side."}</p>
      <a className="btn" href="#find" style={{ alignSelf: "start" }}>Find schools →</a>
    </section>
  );

  const share = () => { const u = location.href.split("#")[0] + "#compare"; navigator.clipboard?.writeText(u).then(() => setCopied(true)).catch(() => setCopied(true)); };
  const cols = `200px repeat(${S.length}, minmax(0, 1fr))`;
  const fact = (s: School, k: string) => s.set[k] as Fact | undefined;
  const cell = (s: School, k: string) => { const v = getVal(s, k), pl = place(D, s, k), f = FIGS[k]; return v == null || !pl ? <div key={s.id + k} className="hatch"><span>Not published</span></div> : <div key={s.id + k}><span className="serif" style={{ fontSize: 20 }}>{f.show(v)} · {pl.words}</span><span className="small">county {f.show(typical(D, k))}</span></div>; };

  return (
    <>
      <section className="wrap" style={{ paddingTop: 56, paddingBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "end", flexWrap: "wrap", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <span className="eyebrow">Your notebook · {S.length} of {MAXCMP} schools</span>
          <h1 style={{ fontSize: "clamp(56px, 7vw, 96px)" }}>The kitchen <em>table.</em></h1>
          <p style={{ margin: 0, fontSize: 18, maxWidth: 620 }}>Side by side, in the same words. No winner is picked for you, and every row says where its figure comes from.</p>
        </div>
        <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <button className="linkbtn" onClick={clearCmp}>Clear notebook</button>
          <button className="btn" onClick={share}>{copied ? "✓ Link copied" : "Share this table"}</button>
        </div>
      </section>

      <section className="wrap"><div className="heads" style={{ gridTemplateColumns: `repeat(${S.length}, minmax(0, 1fr))` }}>
        {S.map((s, i) => { const d = km(home, s); return (
          <div className="head" key={s.id} style={{ borderTopColor: CMP_INK[i] }}>
            <span className="num" style={{ background: CMP_INK[i] }}>{i + 1}</span>
            <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              <a href={"#school-" + s.id} className="serif" style={{ fontSize: 21, lineHeight: 1.05, color: "var(--ink)", textDecoration: "none" }}>{s.name}</a>
              <span className="small" style={{ fontSize: 13 }}>{s.org} · {s.grades} · {s.mun}</span>
              {d != null && <span className="hand" style={{ fontSize: 22, color: "var(--pink-ink)", lineHeight: 1 }}>{tripText(d, travel)}</span>}
            </span>
            <button className="linkbtn" style={{ position: "absolute", right: 10, top: 6, fontSize: 13 }} onClick={() => toggleCmp(s.id)} aria-label={"Remove " + s.name}>Remove</button>
          </div>); })}
      </div></section>

      <section className="wrap" style={{ paddingTop: 48, paddingBottom: 56, display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 12 }}>
          <h2>At a glance: <em>where each sits in the county</em></h2>
          <span className="small">Left = lower than most · right = higher than most · line = typical school</span>
        </div>
        <div style={{ borderTop: "1.5px solid var(--ink)" }}>
          {GLANCE.map(([k, l]) => {
            const dots = S.map((s, i) => { const p = place(D, s, k); return p ? { i, p: k === "ptr" ? 100 - p.p : p.p } : null; }).filter(Boolean) as { i: number; p: number }[];
            const miss = S.filter(s => getVal(s, k) == null).map(s => s.name);
            return (
              <div key={k} className="rrow" style={{ gridTemplateColumns: "3fr 7fr 2fr" }}>
                <span style={{ display: "flex", flexDirection: "column", gap: 2 }}><b>{l}</b><span className="tiny">{FIGS[k].src} · typical {FIGS[k].show(typical(D, k))}</span></span>
                <span className="glance" role="img" aria-label={l + ": " + dots.map(d => `${S[d.i].name} at ${d.p}th percentile`).join(", ")}>
                  <span style={{ position: "absolute", left: 0, right: 0, top: 31, height: 2, background: "var(--rule)" }} />
                  <span style={{ position: "absolute", left: "25%", width: "50%", top: 4, height: 56, background: "rgba(184,176,160,.28)" }} />
                  <span style={{ position: "absolute", left: "50%", top: 0, width: 2, height: 64, background: "var(--ink)" }} />
                  {dots.map(d => <span key={d.i} className="num" style={{ position: "absolute", left: d.p + "%", top: 2 + d.i * 9, width: 26, height: 26, marginLeft: -13, fontSize: 12, background: CMP_INK[d.i] }}>{d.i + 1}</span>)}
                </span>
                <span className="small" style={{ fontSize: 13 }}>{miss.length ? "Not published: " + miss.join(", ") : ""}</span>
              </div>);
          })}
        </div>
      </section>

      <section className="band"><div className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 18, paddingTop: 56, paddingBottom: 56 }}>
        <h2>In plain words</h2>
        <div style={{ overflowX: "auto" }}><div className="ctable" style={{ gridTemplateColumns: cols }}>
          <Lab t="How it teaches" src="School says · checked" says />
          {S.map(s => <div key={s.id}>{s.approach.length ? s.approach.map((a, j) => <span key={j} style={{ display: "flex", flexDirection: "column", gap: 2 }}><b>{SHORT[a.cat]}</b><span className="small">{a.sub} · {levelWords(a.lvl)}</span></span>) : <span className="small">{s.label === "No usable public page" ? "No usable website" : "No particular profile described"}</span>}</div>)}
          <Lab t="Year 9 vs similar pupils" src={"SALSA · typical " + gapText(typical(D, "salsa"))} />
          {S.map(s => s.salsa ? <div key={s.id}><span className="serif" style={{ fontSize: 20 }}>{gapText(s.salsa.r3)} · {place(D, s, "salsa")!.words}</span><span className="small">{s.salsa.n >= 5 ? `${s.salsa.rank} of ${s.salsa.n} in ${s.mun}` : ""}</span></div> : <div key={s.id} className="hatch"><span>{s.g.includes(9) ? "Not published" : "No year 9 here"}</span></div>)}
          <Lab t="Qualified teachers" src="Skolverket" />{S.map(s => cell(s, "teachers"))}
          <Lab t="Pupils per teacher" src="Skolverket" />{S.map(s => cell(s, "ptr"))}
          <Lab t="Special educators" src={"Skolverket · county " + fmt(D.county.spec, 1)} />
          {S.map(s => { const m = s.m.spec; return <div key={s.id} className={m?.v == null ? "hatch" : ""}><span className="serif" style={{ fontSize: 20 }}>{m?.v == null ? (m?.st === "few" ? "Too few to publish" : "Not reported") : fmt(m.v, 1)}</span><span className="small">Special teachers: {s.m.stp?.v == null ? "not reported" : fmt(s.m.stp.v, 1) + " posts"}</span></div>; })}
          <Lab t="Parents satisfied" src="School survey 2026" />{S.map(s => cell(s, "sv:parents:sat"))}
          <Lab t="Green within 300 m" src="Naturvårdsverket" />{S.map(s => cell(s, "green"))}
          <Lab t="Lunch cooked at school" src="School says · checked" says />
          {S.map(s => { const f = fact(s, "food_cooked_on_site"); return f ? <div key={s.id}><b>{f.v === "yes" ? "Yes" : "No"}</b>{f.q && <span className="small" lang="sv">“{f.q.slice(0, 90)}{f.q.length > 90 ? "…" : ""}”</span>}</div> : <div key={s.id} className="hatch"><span>Not stated</span><span className="small">May still be true</span></div>; })}
          <Lab t="Fritidshem" src="Skolverket register" />
          {S.map(s => { const v = fact(s, "fritidshem_registered")?.v; return <div key={s.id}><b>{v === "yes" ? "Yes" : v ? (v.startsWith("not applicable") ? "No years F–5" : "No") : "–"}</b></div>; })}
        </div></div>
      </div></section>

      <section className="wrap sec row" style={{ paddingTop: 56 }}>
        <div style={{ flex: "1 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ fontSize: 40 }}>Over the years</h2>
          <Trend S={S} k="teachers" label="Fully qualified teachers, %" />
          <Trend S={S} k="np6" label="National tests, year 6 (not adjusted)" />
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

      <section className="wrap" style={{ paddingBottom: 72 }}>
        <h2 style={{ fontSize: 34, marginBottom: 14 }}>Teaching profiles, all seven categories</h2>
        <div style={{ overflowX: "auto" }}><div className="sgrid" style={{ gridTemplateColumns: `2fr repeat(${S.length}, minmax(0, 1fr))`, minWidth: 640 }}>
          <span className="l" />{S.map((s, i) => <span key={s.id}><span className="num" style={{ background: CMP_INK[i], width: 26, height: 26, fontSize: 12 }}>{i + 1}</span></span>)}
          {CATS.map(([c, short]) => [<span key={c} className="l">{short}</span>, ...S.map(s => { const a = s.approach.find(x => x.cat === c); return <span key={s.id + c} title={a?.q}>{a ? (a.lvl === "E" ? "● says" : "◐ suggests") : ""}</span>; })])}
        </div></div>
      </section>
    </>
  );
}

function Lab({ t, src, says }: { t: string; src: string; says?: boolean }) {
  return <div className="lab"><span className="serif" style={{ fontSize: 19, lineHeight: 1.15 }}>{t}</span><span className="tiny" style={{ color: says ? "var(--pink-ink)" : "var(--blue)", display: "flex", gap: 6, alignItems: "center" }}>{says ? <span className="ns" style={{ borderStyle: "solid", borderColor: "var(--pink-ink)", width: 10, height: 10 }} /> : <span className="sq" style={{ width: 10, height: 10 }} />}{src}</span></div>;
}

function Trend({ S, k, label }: { S: School[]; k: string; label: string }) {
  const { D } = useApp();
  const pers = [...new Set(S.flatMap(s => Object.keys(s.h[k] ?? {})))].sort();
  if (pers.length < 2) return null;
  const vals = S.flatMap(s => pers.map(p => s.h[k]?.[p]).filter((v): v is number => v != null));
  const med = D.county[k];
  let lo = Math.min(...vals, med), hi = Math.max(...vals, med); const pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad;
  const X = (i: number) => 20 + (i * 470) / (pers.length - 1), Y = (v: number) => 150 - ((v - lo) / (hi - lo)) * 135;
  return (
    <div style={{ borderTop: "1.5px solid var(--ink)", paddingTop: 12 }}>
      <b>{label}</b>
      <svg viewBox="0 0 520 172" style={{ width: "100%", height: "auto" }} role="img" aria-label={`${label}, ${pers[0]} to ${pers[pers.length - 1]}`}>
        <line x1={20} x2={510} y1={Y(med)} y2={Y(med)} stroke="#6E6880" strokeWidth={1.5} strokeDasharray="5 5" />
        <text x={510} y={Y(med) - 6} textAnchor="end" fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">county typical</text>
        {S.map((s, i) => { const pts = pers.map((p, j) => s.h[k]?.[p] != null ? `${X(j)},${Y(s.h[k][p])}` : null).filter(Boolean) as string[]; if (!pts.length) return null; const [lx, ly] = pts[pts.length - 1].split(",").map(Number); return (
          <g key={s.id}><polyline points={pts.join(" ")} fill="none" stroke={CMP_INK[i]} strokeWidth={3.5} strokeLinejoin="round" /><circle cx={lx} cy={ly} r={9} fill={CMP_INK[i]} stroke="#1D1B2E" strokeWidth={1.5} /><text x={lx} y={ly + 3.5} textAnchor="middle" fontSize={10} fontWeight={800} fontFamily="Fraunces, serif">{i + 1}</text></g>); })}
        <text x={20} y={168} fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">{pers[0]}</text><text x={490} y={168} textAnchor="end" fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">{pers[pers.length - 1]}</text>
      </svg>
    </div>
  );
}
