/** Refine: the same priorities and filters as the first site, in a sheet that opens over the results. */
import { useEffect, useMemo, useRef } from "react";
import { APRI, CATS, MODE, YL } from "../lib/constants";
import { fmt } from "../lib/format";
import { useApp } from "../lib/store";
import type { Mode, Prefs } from "../lib/types";
import { typical } from "../lib/county";
import { PlaceInput } from "./PlaceInput";

function Modes({ m, set, label }: { m: Mode; set: (m: Mode) => void; label: string }) {
  return (
    <div className="seg modes full" role="radiogroup" aria-label={`How much ${label} matters`}>
      {MODE.map((l, i) => <button key={l} role="radio" data-m={i} aria-checked={m === i} onClick={() => set(i as Mode)}>{l}</button>)}
    </div>
  );
}

export function RefineSheet({ onClose }: { onClose: () => void }) {
  const { D, P, setP, F, setF, home, list, sum } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = ""; prev?.focus(); };
  }, [onClose]);
  const muns = useMemo(() => [...new Set(D.schools.map(s => s.mun))].sort((a, b) => a.localeCompare(b, "sv")), [D]);
  const setMode = (k: keyof Prefs, m: Mode) => setP(p => { (p[k] as { m: Mode }).m = m; return p; });
  const relax = () => setP(p => { for (const k of Object.keys(p)) { const o = p[k as keyof Prefs] as { m: Mode }; if (o.m === 2) o.m = 1; } return p; });
  const cycle = (k: `ap${number}`) => setP(p => { p[k].m = ((p[k].m + 1) % 3) as Mode; return p; });

  return (
    <div className="scrim">
      <button className="bg" aria-label="Close and show the results" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="refine-h" ref={ref}>
        <header>
          <div>
            <h2 id="refine-h" style={{ fontSize: 36 }}>Refine</h2>
            <span className="hand" style={{ fontSize: 22, color: "var(--pink-ink)" }}>must-haves hide schools · nice-to-haves only sort them</span>
          </div>
          <button className="x" aria-label="Close" onClick={onClose}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
        </header>
        <div className="body">
          <p className="eyebrow" style={{ margin: "18px 0 4px" }}>What matters · measured</p>

          <div className="prio">
            <div className="field"><b style={{ fontSize: 16 }}>Qualified teachers</b><span className="small">county {fmt(typical(D, "teachers"))} %</span></div>
            <Modes m={P.teach.m} set={m => setMode("teach", m)} label="qualified teachers" />
            {P.teach.m > 0 && <label>At least <select className="sel" value={P.teach.min} onChange={e => setP(p => { p.teach.min = +e.target.value; return p; })}>{[60, 70, 75, 80, 85, 90].map(v => <option key={v} value={v}>{v} %</option>)}</select></label>}
          </div>

          <div className="prio">
            <div className="field"><b style={{ fontSize: 16 }}>Strong results</b><span className="small">above the county</span></div>
            <Modes m={P.res.m} set={m => setMode("res", m)} label="results" />
            {P.res.m > 0 && <label>Compare by <select className="sel" value={P.res.yr} onChange={e => setP(p => { p.res.yr = e.target.value as Prefs["res"]["yr"]; return p; })}>
              <option value="salsa">Year 9, vs similar pupils (fair)</option>
              <option value="auto">Year 6, or 9 if no year 6 (not adjusted)</option>
              <option value="6">Year 6 tests (not adjusted)</option>
              <option value="9">Year 9 tests (not adjusted)</option>
            </select></label>}
            {P.res.m > 0 && P.res.yr !== "salsa" && <span className="small">Raw test results mostly mirror how well-off an area is. “Vs similar pupils” takes background into account.</span>}
          </div>

          <div className="prio">
            <div className="field"><b style={{ fontSize: 16 }}>Happy parents</b><span className="small">county {fmt(D.svMedian)} %</span></div>
            <Modes m={P.happy.m} set={m => setMode("happy", m)} label="happy parents" />
            {P.happy.m > 0 && <label>At least <select className="sel" value={P.happy.min} onChange={e => setP(p => { p.happy.min = +e.target.value; return p; })}>{[70, 75, 80, 85, 90].map(v => <option key={v} value={v}>{v} % satisfied</option>)}</select></label>}
          </div>

          <div className="prio">
            <div className="field"><b style={{ fontSize: 16 }}>Green surroundings</b><span className="small">within 300 m</span></div>
            <Modes m={P.green.m} set={m => setMode("green", m)} label="green surroundings" />
            {P.green.m > 0 && <label>How green <select className="sel" value={P.green.lvl} onChange={e => setP(p => { p.green.lvl = e.target.value as Prefs["green"]["lvl"]; return p; })}><option value="typical">Typical or greener</option><option value="greener">Greener than most</option></select></label>}
          </div>

          <div className="prio">
            <div className="field"><b style={{ fontSize: 16 }}>Close to home</b><span className="small">{home ? "from " + home.label : "set where you live"}</span></div>
            {home ? <>
              <Modes m={P.near.m} set={m => setMode("near", m)} label="distance" />
              {P.near.m > 0 && <label>Within <select className="sel" value={P.near.km} onChange={e => setP(p => { p.near.km = +e.target.value; return p; })}>{[1, 2, 3, 5, 10, 20].map(v => <option key={v} value={v}>{v} km</option>)}</select></label>}
            </> : <label>Where you live <PlaceInput id="sheet-home" className="txt" placeholder="area or street" /></label>}
          </div>

          <p className="eyebrow" style={{ margin: "24px 0 6px", color: "var(--pink-ink)" }}>How it teaches · the school says, checked</p>
          <p className="small" style={{ margin: "0 0 10px" }}>Tap once for nice to have, twice for must have.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {APRI.map((a, i) => { const m = P[a.k as `ap${number}`].m; return (
              <button key={a.k} className={"chip " + (m === 2 ? "must" : m === 1 ? "nice" : "ghost")} aria-pressed={m > 0} onClick={() => cycle(a.k as `ap${number}`)} title={CATS[i][2]}>
                {a.short} <small>{m === 2 ? "MUST" : m === 1 ? "NICE" : fmt(D.approachCounts[a.cat!] ?? 0)}</small>
              </button>); })}
          </div>

          <p className="eyebrow" style={{ margin: "26px 0 10px" }}>The basics</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label className="field">Starts in <select className="sel" value={F.start} onChange={e => setF(f => ({ ...f, start: e.target.value }))}><option value="">Any year</option>{YL.map((y, i) => <option key={y} value={String(i)}>{i === 0 ? "Förskoleklass (F)" : "Year " + y}</option>)}</select></label>
            <label className="field">Area <select className="sel" value={F.mun} onChange={e => setF(f => ({ ...f, mun: e.target.value }))}><option value="">All of Stockholm county</option>{muns.map(m => <option key={m}>{m}</option>)}</select></label>
            <label className="field">Run by <select className="sel" value={F.org} onChange={e => setF(f => ({ ...f, org: e.target.value }))}><option value="">Municipal and independent</option><option value="municipal">Municipal only</option><option value="independent">Independent only</option></select></label>
            <label className="check"><input type="checkbox" checked={F.stay9} onChange={e => setF(f => ({ ...f, stay9: e.target.checked }))} /> Can stay until year 9</label>
            <label className="check"><input type="checkbox" checked={F.fritids} onChange={e => setF(f => ({ ...f, fritids: e.target.checked }))} /> Has fritidshem</label>
            <label className="field">School name <input className="txt" type="search" placeholder="e.g. Maria" value={F.q} onChange={e => setF(f => ({ ...f, q: e.target.value }))} /></label>
          </div>
          <p style={{ margin: "22px 0 0" }}><a href="#data" onClick={onClose}>How this is calculated →</a></p>
        </div>
        <footer>
          <button className="linkbtn" onClick={relax} style={{ textAlign: "left", lineHeight: 1.25, fontSize: 14 }}>Make must-haves<br />nice to have</button>
          <button className="btn" style={{ flex: 1, justifyContent: "center" }} onClick={onClose}>Show {fmt(list.length)} {list.length === 1 ? "school" : "schools"}</button>
        </footer>
        <span className="sr" aria-live="polite">{fmt(list.length)} schools fit. {fmt(sum.all)} fit everything.</span>
      </div>
    </div>
  );
}
