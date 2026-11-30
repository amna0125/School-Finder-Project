/** Refine: the same priorities and filters as the first site, in a sheet that opens over the results.
 *  Laid out like the letter on the main page: how the school teaches (what it says, pink),
 *  then what else matters (measured, blue), then the basics. */
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { APRI, CATS, YL } from "../lib/constants";
import { fmt } from "../lib/format";
import { useApp } from "../lib/store";
import type { Mode, Prefs } from "../lib/types";
import { typical } from "../lib/county";
import { PlaceInput } from "./PlaceInput";

/** Nice to have or must have, for a wish that is switched on. */
function Strength({ m, set, ink, label }: { m: Mode; set: (m: Mode) => void; ink: "pink" | "blue"; label: string }) {
  return (
    <span className={"strength " + ink} role="radiogroup" aria-label={`How much ${label} matters`}>
      <button role="radio" aria-checked={m === 1} onClick={() => set(1)}>Nice to have</button>
      <button role="radio" aria-checked={m === 2} onClick={() => set(2)}>Must have</button>
    </span>
  );
}

/** One wish: a tick row like the approach picker on the main page, with its settings underneath when on. */
function Wish({ ink, on, toggle, title, note, right, children }: { ink: "pink" | "blue"; on: boolean; toggle: () => void; title: string; note?: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <div className={"wish-item " + ink}>
      <button className="pick-row" aria-pressed={on} onClick={toggle}>
        <span className="tick" aria-hidden="true">{on ? "✓" : ""}</span>
        <span style={{ display: "flex", flexDirection: "column" }}><span>{title}</span>{note && <span className="small" style={{ fontSize: 13 }}>{note}</span>}</span>
        <span className="small" style={{ fontSize: 13, whiteSpace: "nowrap" }}>{right}</span>
      </button>
      {on && <div className="wish-more">{children}</div>}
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
  const mode = (k: keyof Prefs) => (P[k] as { m: Mode }).m;
  const setMode = (k: keyof Prefs, m: Mode) => setP(p => { (p[k] as { m: Mode }).m = m; return p; });
  const flip = (k: keyof Prefs) => setMode(k, mode(k) ? 0 : 1);
  const relax = () => setP(p => { for (const k of Object.keys(p)) { const o = p[k as keyof Prefs] as { m: Mode }; if (o.m === 2) o.m = 1; } return p; });
  const anyAp = APRI.every(a => !mode(a.k as keyof Prefs));
  const clearAp = () => setP(p => { APRI.forEach(a => { p[a.k as `ap${number}`].m = 0; }); return p; });

  return (
    <div className="scrim">
      <button className="bg" aria-label="Close and show the results" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="refine-h" ref={ref}>
        <header>
          <div>
            <h2 id="refine-h" style={{ fontSize: 36 }}>Refine</h2>
            <span className="small" style={{ fontSize: 15 }}>A must-have hides schools that don’t meet it. Nice to have only changes the order.</span>
          </div>
          <button className="x" aria-label="Close" onClick={onClose}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
        </header>
        <div className="body">
          <section className="sheet-sec">
            <div className="sheet-h pink"><span className="qm" aria-hidden="true">“</span><span><b>How it teaches</b><span className="small">From each school’s own website, checked by a person.</span></span></div>
            <div className="pick-list">
              <button className="pick-row" aria-pressed={anyAp} onClick={clearAp}><span className="tick" aria-hidden="true">{anyAp ? "✓" : ""}</span><span>Any way of teaching</span><span /></button>
              {APRI.map((a, i) => { const k = a.k as keyof Prefs, m = mode(k); return (
                <Wish key={a.k} ink="pink" on={m > 0} toggle={() => flip(k)} title={CATS[i][1]} note={CATS[i][2]} right={`${fmt(D.approachCounts[a.cat!] ?? 0)} schools`}>
                  <Strength m={m} set={v => setMode(k, v)} ink="pink" label={CATS[i][1]} />
                </Wish>); })}
            </div>
          </section>

          <section className="sheet-sec">
            <div className="sheet-h blue"><span className="sq" aria-hidden="true" /><span><b>What else matters</b><span className="small">Measured from Skolverket figures and map data.</span></span></div>
            <div className="pick-list">
              <Wish ink="blue" on={P.teach.m > 0} toggle={() => flip("teach")} title="Qualified teachers" right={`county ${fmt(typical(D, "teachers"))} %`}>
                <span className="say">At least <select className="blank sm" value={P.teach.min} onChange={e => setP(p => { p.teach.min = +e.target.value; return p; })}>{[60, 70, 75, 80, 85, 90].map(v => <option key={v} value={v}>{v} %</option>)}</select> fully qualified</span>
                <Strength m={P.teach.m} set={v => setMode("teach", v)} ink="blue" label="qualified teachers" />
              </Wish>
              <Wish ink="blue" on={P.res.m > 0} toggle={() => flip("res")} title="Strong results" right="above the county">
                <span className="say">Compare <select className="blank sm" value={P.res.yr} onChange={e => setP(p => { p.res.yr = e.target.value as Prefs["res"]["yr"]; return p; })}>
                  <option value="salsa">year 9, with similar pupils</option>
                  <option value="auto">year 6, or 9 if no year 6</option>
                  <option value="6">year 6 tests</option>
                  <option value="9">year 9 tests</option>
                </select></span>
                {P.res.yr !== "salsa" && <span className="small">Raw test results mostly mirror how well-off an area is, and are not adjusted for background. Year 9 with similar pupils takes background into account.</span>}
                <Strength m={P.res.m} set={v => setMode("res", v)} ink="blue" label="results" />
              </Wish>
              <Wish ink="blue" on={P.happy.m > 0} toggle={() => flip("happy")} title="Happy parents" right={`county ${fmt(D.svMedian)} %`}>
                <span className="say">At least <select className="blank sm" value={P.happy.min} onChange={e => setP(p => { p.happy.min = +e.target.value; return p; })}>{[70, 75, 80, 85, 90].map(v => <option key={v} value={v}>{v} %</option>)}</select> of parents satisfied</span>
                <Strength m={P.happy.m} set={v => setMode("happy", v)} ink="blue" label="happy parents" />
              </Wish>
              <Wish ink="blue" on={P.green.m > 0} toggle={() => flip("green")} title="Green surroundings" right="within 300 m">
                <span className="say"><select className="blank sm" value={P.green.lvl} onChange={e => setP(p => { p.green.lvl = e.target.value as Prefs["green"]["lvl"]; return p; })}><option value="typical">Typical or greener</option><option value="greener">Greener than most</option></select></span>
                <Strength m={P.green.m} set={v => setMode("green", v)} ink="blue" label="green surroundings" />
              </Wish>
              <Wish ink="blue" on={P.near.m > 0} toggle={() => flip("near")} title="Close to home" right={home ? "from " + home.label : ""}>
                {home ? <span className="say">Within <select className="blank sm" value={P.near.km} onChange={e => setP(p => { p.near.km = +e.target.value; return p; })}>{[1, 2, 3, 5, 10, 20].map(v => <option key={v} value={v}>{v} km</option>)}</select> of {home.label}</span>
                  : <span className="say">We live near <PlaceInput id="sheet-home" placeholder="our area" /></span>}
                <Strength m={P.near.m} set={v => setMode("near", v)} ink="blue" label="distance" />
              </Wish>
            </div>
          </section>

          <section className="sheet-sec">
            <div className="sheet-h"><span><b>The basics</b></span></div>
            <div className="basics">
              <span className="say">Starts in <select className="blank sm" value={F.start} onChange={e => setF(f => ({ ...f, start: e.target.value }))}><option value="">any year</option>{YL.map((y, i) => <option key={y} value={String(i)}>{i === 0 ? "förskoleklass" : "year " + y}</option>)}</select></span>
              <span className="say">In <select className="blank sm" value={F.mun} onChange={e => setF(f => ({ ...f, mun: e.target.value }))}><option value="">all of Stockholm county</option>{muns.map(m => <option key={m}>{m}</option>)}</select></span>
              <span className="say">Run by <select className="blank sm" value={F.org} onChange={e => setF(f => ({ ...f, org: e.target.value }))}><option value="">anyone</option><option value="municipal">the municipality</option><option value="independent">an independent organiser</option></select></span>
              <label className="check"><input type="checkbox" checked={F.stay9} onChange={e => setF(f => ({ ...f, stay9: e.target.checked }))} /> Can stay until year 9</label>
              <label className="check"><input type="checkbox" checked={F.fritids} onChange={e => setF(f => ({ ...f, fritids: e.target.checked }))} /> Has fritidshem</label>
              <span className="say">Name contains <input className="blank sm" type="search" placeholder="e.g. Maria" value={F.q} onChange={e => setF(f => ({ ...f, q: e.target.value }))} style={{ width: Math.max(5, F.q.length * 0.6 + 1) + "em" }} /></span>
            </div>
          </section>
          <p style={{ margin: "22px 0 0" }}><a href="#data" onClick={onClose}>How this is calculated</a></p>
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
