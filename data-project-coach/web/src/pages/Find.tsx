import { useEffect, useMemo, useState } from "react";
import { ALLP, APRI } from "../lib/constants";
import { cap, fmt, store } from "../lib/format";
import { activePicks, explain } from "../lib/scoring";
import { useApp } from "../lib/store";
import type { Result } from "../lib/types";
import { tripText, type Travel } from "../lib/county";
import { Emblem, Key, NoProfile, QuoteBlock, measuredLine } from "../components/ui";
import { RisoMap } from "../components/RisoMap";
import { RisoChart, Y_LABEL, type YKey } from "../components/RisoChart";
import { WishChips } from "../components/WishChips";
import { Choice } from "../components/Choice";

const PAGE = 20;
const label = (k: string) => (k === "teach" ? "Qualified teachers" : k === "res" ? "Strong results" : k === "happy" ? "Happy parents" : k === "green" ? "Green" : k === "near" ? "Close to home" : ALLP.find(p => p.k === k)?.short ?? k);

export function Find() {
  const { D, P, setP, F, home, list, sum, cmp, toggleCmp, scoring } = useApp();
  const [view, setView] = useState<"chart" | "list">(() => store.get("view", "chart"));
  const [sort, setSort] = useState<"fit" | "near" | "parents">("fit");
  const [travel, setTravel] = useState<Travel>(() => store.get("travel", "walk"));
  const [yk, setYk] = useState<YKey>(() => store.get("yk", F.start !== "" && +F.start >= 7 ? "np9" : "np6"));
  const [n, setN] = useState(PAGE);
  const [sel, setSel] = useState<string | null>(null);
  const [hov, setHov] = useState<string | null>(null);
  const picks = activePicks(P, home);
  const child = store.get<string>("child", "");

  const rows = useMemo(() => {
    const a = [...list];
    if (sort === "near") a.sort((x, y) => (x.d ?? 1e9) - (y.d ?? 1e9));
    if (sort === "parents") a.sort((x, y) => (y.s.sv?.parents?.sat?.pos ?? -1) - (x.s.sv?.parents?.sat?.pos ?? -1));
    return a;
  }, [list, sort]);
  const idx = sel ? rows.findIndex(r => r.s.id === sel) : -1;
  const selR = idx >= 0 ? rows[idx] : null;
  useEffect(() => { if (sel && idx < 0) setSel(null); }, [rows]); // a school that no longer fits closes its card
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!selR || (e.target as HTMLElement)?.closest?.("input,select,textarea")) return;
    if (e.key === "Escape") setSel(null); if (e.key === "ArrowRight") setSel(rows[(idx + 1) % rows.length].s.id); if (e.key === "ArrowLeft") setSel(rows[(idx - 1 + rows.length) % rows.length].s.id); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [selR, idx, rows]);

  // The headline sentence states the counts the search produced, so they can be checked.
  const where = sum.nearScope ? `within ${P.near.km} km of ${home?.label || "your home"}` : F.mun ? `in ${F.mun}` : "in Stockholm county";
  const sc = sum.scope === 1 ? "1 school" : `${fmt(sum.scope)} schools`;
  const head = !picks.length ? `${cap(sc)} ${where}.` : !sum.scope ? `No schools ${where} with these filters.`
    : sum.all ? `Of ${sc} ${where}, ${sum.all === 1 ? "1 fits" : fmt(sum.all) + " fit"} everything you picked.` : `Of ${sc} ${where}, none fit everything yet.`;
  // A must-have that hides schools can be turned into a nice-to-have in one tap, next to the count it affects.
  const relax = () => setP(p => { for (const k of Object.keys(p)) { const o = p[k as keyof typeof p] as { m: number }; if (o.m === 2) o.m = 1; } return p; });
  const setT = (t: Travel) => { setTravel(t); store.set("travel", t); };
  const setV = (v: "chart" | "list") => { setView(v); store.set("view", v); };
  const setY = (v: YKey) => { setYk(v); store.set("yk", v); };
  const step = (d: number) => rows.length && setSel(rows[((idx < 0 ? 0 : idx) + d + rows.length) % rows.length].s.id);

  return (
    <>
      <section className="wrap" style={{ paddingTop: 28, paddingBottom: 18, display: "flex", justifyContent: "space-between", alignItems: "end", gap: "20px 40px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          <h1 aria-live="polite" style={{ fontSize: "clamp(32px, 4vw, 48px)", maxWidth: 900, lineHeight: 1.08 }}>{head}</h1>
          {(sum.most > 0 || child) && <p style={{ margin: 0, fontSize: 18 }}>{sum.most ? `${fmt(sum.most)} more fit all but one.` : ""}{child ? ` Showing schools for ${child}.` : ""}</p>}
          <WishChips child={child} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "end" }}>
          {view === "chart" && <span className="hand" style={{ fontSize: 22, color: "var(--pink-ink)" }}>tap a dot on the map or the chart</span>}
          <div className="seg" role="radiogroup" aria-label="View">
            <button role="radio" aria-checked={view === "chart"} onClick={() => setV("chart")}>Map &amp; chart</button>
            <button role="radio" aria-checked={view === "list"} onClick={() => setV("list")}>List ({fmt(rows.length)})</button>
          </div>
        </div>
      </section>

      {view === "chart" ? (
        <section className="wrap" style={{ paddingBottom: 40, position: "relative" }} aria-busy={scoring}>
          <div className="panels">
            <figure className="panel">
              <figcaption>
                <span style={{ display: "flex", flexDirection: "column" }}><span className="serif" style={{ fontSize: 24 }}>Where they are</span><span className="tiny" style={{ color: "var(--ink)" }}>{home ? `Around ${home.label}. Rings show ${travel === "dist" ? "distance" : travel === "walk" ? "walking time" : "cycling time"}.` : "Set your home with ⌂ to see travel times."}</span></span>
                <span className="seg" role="radiogroup" aria-label="How you get to school">
                  {([["walk", "Walk"], ["bike", "Bike"], ["dist", "Distance"]] as const).map(([k, l]) => <button key={k} role="radio" aria-checked={travel === k} onClick={() => setT(k)}>{l}</button>)}
                </span>
              </figcaption>
              <RisoMap sel={sel} onSelect={setSel} travel={travel} height="min(62vh, 600px)" hover={hov} onHover={setHov} />
            </figure>
            <figure className="panel">
              <figcaption>
                <span style={{ display: "flex", flexDirection: "column" }}><span className="serif" style={{ fontSize: 24 }}>Teachers and results</span><span className="tiny" style={{ color: "var(--blue)" }}>Every school in the county with both figures published</span></span>
                <span className="field" style={{ gap: 8 }}>Results <Choice plain label="Results to plot" value={yk} options={[{ v: "np6", l: "Year 6 tests", note: "Not adjusted for background" }, { v: "salsa", l: "Year 9 vs similar pupils", note: "Takes pupils’ backgrounds into account" }, { v: "np9", l: "Year 9 tests", note: "Not adjusted for background" }]} onChange={v => setY(v as YKey)} /></span>
              </figcaption>
              <RisoChart y={yk} sel={sel} onSelect={setSel} hover={hov} onHover={setHov} />
              <span className="small" style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
                <span style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ width: 12, height: 12, borderRadius: "50%", background: "var(--sun)", border: "1.5px solid var(--ink)" }} />fits everything</span>
                <span style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ width: 12, height: 12, borderRadius: "50%", background: "linear-gradient(90deg, var(--blue) 50%, var(--card) 50%)", border: "1.5px solid var(--ink)" }} />fits some</span>
                <span style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: "#B8B0A0" }} />outside your must-haves</span>
                <span>Dashed lines: the county’s typical school.{yk === "salsa" ? "" : " Test results are not adjusted for background."}</span>
              </span>
            </figure>
          </div>
          {selR && <div className="popcard"><Card r={selR} travel={travel} picks={picks.map(p => p.k)} inCmp={cmp.includes(selR.s.id)} onCmp={() => toggleCmp(selR.s.id)}
            nav={{ pos: `${idx + 1} of ${fmt(rows.length)}`, prev: () => step(-1), next: () => step(1), close: () => setSel(null) }} /></div>}
          <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap", paddingTop: 18 }}>
            <Key />
            <span className="small">Prefer reading? <button className="linkbtn" onClick={() => setV("list")}>See all {fmt(rows.length)} as a list</button>.{sum.mustOut > 0 ? <> {fmt(sum.mustOut)} more miss a must-have. <button className="linkbtn" onClick={relax}>Make must-haves nice to have</button></> : null}</span>
          </div>
        </section>
      ) : (
        <section className="wrap" style={{ paddingBottom: 56, display: "flex", flexDirection: "column", gap: 24, maxWidth: 1000 }} aria-busy={scoring}>
          <div className="tabs" role="tablist" aria-label="Order schools by">
            {([["fit", "Best fit"], ["near", "Closest"], ["parents", "Happiest parents"]] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={sort === k} disabled={k === "near" && !home} onClick={() => setSort(k)}>{l}</button>
            ))}
          </div>
          <Key />
          {rows.slice(0, n).map(r => <Card key={r.s.id} r={r} travel={travel} picks={picks.map(p => p.k)} inCmp={cmp.includes(r.s.id)} onCmp={() => toggleCmp(r.s.id)} />)}
          {!rows.length && !scoring && <p className="serif" style={{ fontSize: 24 }}>No school fits every must-have. <button className="linkbtn" onClick={relax}>Make must-haves nice to have</button></p>}
          {rows.length > n && <button className="btn line sm" style={{ alignSelf: "start" }} onClick={() => setN(n + PAGE)}>Show {Math.min(PAGE, rows.length - n)} more of {fmt(rows.length)}</button>}
          {sum.mustOut > 0 && <button className="nodata" style={{ background: "none", textAlign: "left", cursor: "pointer" }} onClick={relax}>
            <span className="ns" aria-hidden="true" /><span><b>{fmt(sum.mustOut)} more {sum.mustOut === 1 ? "school misses" : "schools miss"} a must-have.</b> <span style={{ color: "var(--blue)", fontWeight: 600 }}>Make must-haves nice to have</span></span>
          </button>}
        </section>
      )}
    </>
  );
}

interface Nav { pos: string; prev: () => void; next: () => void; close: () => void }
function Card({ r, travel, picks, inCmp, onCmp, nav }: { r: Result; travel: Travel; picks: string[]; inCmp: boolean; onCmp: () => void; nav?: Nav }) {
  const { D, P, F, home } = useApp();
  const s = r.s;
  const pref = APRI.filter(a => picks.includes(a.k)).map(a => a.cat);
  const a = s.approach.find(x => pref.includes(x.cat)) ?? s.approach.find(x => x.lvl === "E") ?? s.approach[0];
  const meas = (s.salsa ? ["salsa", "teachers", "sv:parents:sat"] : ["teachers", "ptr", "sv:parents:sat"]).map(k => measuredLine(D, s, k)).filter(Boolean).slice(0, 3);
  return (
    <article className={"card" + (nav ? " pop" : "")} aria-label={s.name}>
      <div className="em"><Emblem id={s.id} size={88} />{nav && <span className="mono" style={{ fontSize: 11, display: "block", textAlign: "center", marginTop: 6 }}>{nav.pos}</span>}</div>
      <div style={{ flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column", gap: 11 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "baseline", flexWrap: "wrap", paddingRight: nav ? 36 : 0 }}>
          <a className="nm" href={"#school-" + s.id}>{s.name}</a>
          {r.d != null && <span className="trip">{tripText(r.d, travel)}</span>}
        </div>
        <span className="tiny">{s.addr}. {cap(s.org)}, {s.grades}.</span>
        {a ? <QuoteBlock a={a} /> : <NoProfile s={s} />}
        {meas.length > 0 && <ul className="meas">{meas.map(m => <li key={m!.k}><span className="sq" /><span><b>{m!.k}:</b> {m!.v}, {m!.w} <span style={{ color: "var(--muted)" }}>({m!.c})</span></span></li>)}</ul>}
        {picks.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {picks.map(k => { const e = explain(k, s, D, P, F, home); return <span key={k} className={"v " + e.r}><b>{e.r === "yes" ? "✓" : e.r === "no" ? "✕" : "?"} {label(k)}:</b> {e.t.startsWith(label(k) + ": ") ? e.t.slice(label(k).length + 2) : e.t}</span>; })}
        </div>}
        <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <button className={"btn line sm" + (inCmp ? " on" : "")} onClick={onCmp} aria-pressed={inCmp}>{inCmp ? "✓ Saved" : "+ Save"}</button>
          <a href={"#school-" + s.id} style={{ fontWeight: 600 }}>See the school</a>
          {nav && <span style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            <button className="x" style={{ width: 42, height: 42, fontSize: 18 }} onClick={nav.prev} aria-label="Previous school">‹</button>
            <button className="x" style={{ width: 42, height: 42, fontSize: 18 }} onClick={nav.next} aria-label="Next school">›</button>
          </span>}
        </div>
      </div>
      {nav && <button onClick={nav.close} aria-label="Close" style={{ position: "absolute", right: 10, top: 10, width: 40, height: 40, border: "none", background: "transparent", fontSize: 20 }}>✕</button>}
    </article>
  );
}

export { Y_LABEL };
