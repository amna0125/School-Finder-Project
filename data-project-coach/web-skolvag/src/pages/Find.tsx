import { useMemo, useState } from "react";
import { ALLP, APRI, YL } from "../lib/constants";
import { cap, fmt, store } from "../lib/format";
import { activePicks, explain } from "../lib/scoring";
import { useApp } from "../lib/store";
import type { Result } from "../lib/types";
import { tripText, type Travel } from "../lib/county";
import { Emblem, Key, NoProfile, QuoteBlock, measuredLine } from "../components/ui";
import { RisoMap } from "../components/RisoMap";
import { RefineSheet } from "../components/RefineSheet";

const PAGE = 20;
const label = (k: string) => (k === "teach" ? "Qualified teachers" : k === "res" ? "Strong results" : k === "happy" ? "Happy parents" : k === "green" ? "Green" : k === "near" ? "Close to home" : ALLP.find(p => p.k === k)?.short ?? k);

export function Find() {
  const { D, P, F, home, list, sum, R, cmp, toggleCmp, scoring } = useApp();
  const [open, setOpen] = useState(false);
  const [sort, setSort] = useState<"fit" | "near" | "parents">("fit");
  const [travel, setTravel] = useState<Travel>(() => store.get("travel", "walk"));
  const [n, setN] = useState(PAGE);
  const [sel, setSel] = useState<string | null>(null);
  const picks = activePicks(P, home);
  const child = store.get<string>("child", "");

  const rows = useMemo(() => {
    const a = [...list];
    if (sort === "near") a.sort((x, y) => (x.d ?? 1e9) - (y.d ?? 1e9));
    if (sort === "parents") a.sort((x, y) => (y.s.sv?.parents?.sat?.pos ?? -1) - (x.s.sv?.parents?.sat?.pos ?? -1));
    return a;
  }, [list, sort]);

  // The same headline sentence as the first site, so the counts can be checked against it.
  const where = sum.nearScope ? `within ${P.near.km} km of ${home?.label || "your home"}` : F.mun ? `in ${F.mun}` : "in Stockholm county";
  const sc = sum.scope === 1 ? "1 school" : `${fmt(sum.scope)} schools`;
  const head = !picks.length ? `${cap(sc)} ${where}.` : !sum.scope ? `No schools ${where} with these filters.`
    : sum.all ? `Of ${sc} ${where}, ${sum.all === 1 ? "1 fits" : fmt(sum.all) + " fit"} everything you picked.` : `Of ${sc} ${where}, none fit everything yet.`;
  const chips = [
    ...picks.map(p => ({ t: label(p.k), m: p.m })),
    ...(F.start !== "" ? [{ t: F.start === "0" ? "Starts in F" : "Starts in year " + YL[+F.start], m: 0 }] : []),
    ...(F.stay9 ? [{ t: "Stays to year 9", m: 0 }] : []), ...(F.fritids ? [{ t: "Fritidshem", m: 0 }] : []),
    ...(F.org ? [{ t: cap(F.org) + " only", m: 0 }] : []), ...(F.mun ? [{ t: F.mun, m: 0 }] : []),
  ];
  const setT = (t: Travel) => { setTravel(t); store.set("travel", t); };
  const selS = sel ? D.byId.get(sel) : null;

  return (
    <>
      <div className="wrap find">
        <section className="list" aria-busy={scoring}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span className="eyebrow">{head}{sum.most ? ` ${fmt(sum.most)} more fit all but one.` : ""}</span>
            <h1 style={{ fontSize: "clamp(44px, 5vw, 60px)" }}>Worth the trip, <em>{child ? "for " + child : "for your child"}.</em></h1>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            {chips.map(c => (
              <button key={c.t} className={"chip " + (c.m === 2 ? "must" : c.m === 1 ? "nice" : "ghost")} onClick={() => setOpen(true)} aria-label={`Change ${c.t}`}>
                {c.t}{c.m ? <small>{c.m === 2 ? "MUST" : "NICE"}</small> : null}
              </button>
            ))}
            <button className="linkbtn" onClick={() => setOpen(true)} style={{ display: "inline-flex", gap: 8, alignItems: "center", textDecoration: "none" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
              {picks.length ? "Refine" : "Pick what matters"}
            </button>
          </div>
          <div className="tabs" role="tablist" aria-label="Order schools by">
            {([["fit", "Best fit"], ["near", "Closest"], ["parents", "Happiest parents"]] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={sort === k} disabled={k === "near" && !home} onClick={() => setSort(k)}>{l}</button>
            ))}
          </div>

          {rows.slice(0, n).map(r => <Card key={r.s.id} r={r} travel={travel} picks={picks.map(p => p.k)} inCmp={cmp.includes(r.s.id)} onCmp={() => toggleCmp(r.s.id)} onHover={setSel} />)}
          {!rows.length && !scoring && <p className="serif" style={{ fontSize: 24 }}>No school fits every must-have. <button className="linkbtn" onClick={() => setOpen(true)}>Loosen one →</button></p>}
          {rows.length > n && <button className="btn line sm" style={{ alignSelf: "start" }} onClick={() => setN(n + PAGE)}>Show {Math.min(PAGE, rows.length - n)} more of {fmt(rows.length)}</button>}
          {sum.mustOut > 0 && <button className="nodata" style={{ background: "none", textAlign: "left", cursor: "pointer" }} onClick={() => setOpen(true)}>
            <span className="ns" aria-hidden="true" /><span><b>{fmt(sum.mustOut)} more {sum.mustOut === 1 ? "school misses" : "schools miss"} a must-have.</b> <span style={{ color: "var(--blue)", fontWeight: 600 }}>Loosen it →</span></span>
          </button>}
        </section>

        <aside className="side">
          <div className="mapcard">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", paddingBottom: 12 }}>
              <span className="tiny" style={{ color: "var(--ink)" }}>Pl. I · {home ? home.label : "Stockholm county"}</span>
              <div className="seg" role="radiogroup" aria-label="How you get to school">
                {([["walk", "Walk"], ["bike", "Bike"], ["dist", "Distance"]] as const).map(([k, l]) => <button key={k} role="radio" aria-checked={travel === k} onClick={() => setT(k)}>{l}</button>)}
              </div>
            </div>
            <RisoMap sel={sel} onSelect={setSel} travel={travel} />
            {selS && <div className="mappop" style={{ position: "static", marginTop: 10 }}>
              <b className="serif" style={{ fontSize: 20 }}>{selS.name}</b>
              <span className="hand" style={{ fontSize: 22, color: "var(--pink-ink)" }}>{tripText(R.get(selS.id)?.d ?? null, travel)}</span>
              <a href={"#school-" + selS.id} style={{ marginLeft: "auto", fontWeight: 600 }}>Open the plate →</a>
            </div>}
          </div>
          <Key />
        </aside>
      </div>
      {open && <RefineSheet onClose={() => setOpen(false)} />}
    </>
  );
}

function Card({ r, travel, picks, inCmp, onCmp, onHover }: { r: Result; travel: Travel; picks: string[]; inCmp: boolean; onCmp: () => void; onHover: (id: string | null) => void }) {
  const { D, P, F, home } = useApp();
  const s = r.s;
  const pref = APRI.filter(a => picks.includes(a.k)).map(a => a.cat);
  const a = s.approach.find(x => pref.includes(x.cat)) ?? s.approach.find(x => x.lvl === "E") ?? s.approach[0];
  const meas = (s.salsa ? ["salsa", "teachers", "sv:parents:sat"] : ["teachers", "ptr", "sv:parents:sat"]).map(k => measuredLine(D, s, k)).filter(Boolean).slice(0, 3);
  return (
    <article className="card" onMouseEnter={() => onHover(s.id)}>
      <div className="em"><Emblem id={s.id} size={88} /></div>
      <div style={{ flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "baseline", flexWrap: "wrap" }}>
          <a className="nm" href={"#school-" + s.id}>{s.name}</a>
          {r.d != null && <span className="trip">{tripText(r.d, travel)}</span>}
        </div>
        <span className="tiny">{s.addr} · {s.org} · {s.grades}</span>
        {a ? <QuoteBlock a={a} /> : <NoProfile s={s} />}
        {meas.length > 0 && <ul className="meas">{meas.map(m => <li key={m!.k}><span className="sq" /><span><b>{m!.k}:</b> {m!.w} <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>{m!.f}</span></span></li>)}</ul>}
        {picks.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {picks.map(k => { const e = explain(k, s, D, P, F, home); return <span key={k} className={"v " + e.r}><b>{e.r === "yes" ? "✓" : e.r === "no" ? "✕" : "?"} {label(k)}</b> — {e.t}</span>; })}
        </div>}
        <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <button className={"btn line sm" + (inCmp ? " on" : "")} onClick={onCmp} aria-pressed={inCmp}>{inCmp ? "✓ In your notebook" : "+ Add to notebook"}</button>
          <a href={"#school-" + s.id} style={{ fontWeight: 600 }}>Open the plate →</a>
        </div>
      </div>
    </article>
  );
}
