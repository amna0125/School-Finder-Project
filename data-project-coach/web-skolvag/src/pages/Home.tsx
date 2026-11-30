import { useEffect, useMemo, useRef, useState } from "react";
import { APRI, CATS, YL } from "../lib/constants";
import { fmt, store } from "../lib/format";
import { useApp } from "../lib/store";
import type { Mode, Prefs } from "../lib/types";
import { Emblem, monthYear } from "../components/ui";
import { PlaceInput } from "../components/PlaceInput";
import { Choice } from "../components/Choice";
import { AP_WORDS, joinAnd } from "../components/WishChips";
import heroArt from "../assets/hero.svg?raw";

/** The letter has two sentences, one per kind of ink. How the school teaches (what it says, checked)
 *  and what we measure. Both map onto the same priorities as the first site, as nice-to-haves. */
const MEASURED: { t: string; k: keyof Prefs }[] = [
  { t: "qualified teachers", k: "teach" }, { t: "strong results", k: "res" }, { t: "happy parents", k: "happy" }, { t: "green surroundings", k: "green" },
];

export function Home() {
  const { D, P, setP, F, setF, home } = useApp();
  const [child, setChild] = useState(() => store.get("child", ""));
  const stats = useMemo(() => {
    const last = D.schools.flatMap(s => s.approach.map(a => a.date ?? "")).sort().pop();
    return { n: D.schools.length, muns: new Set(D.schools.map(s => s.mun)).size, last };
  }, [D]);
  const toggle = (k: keyof Prefs) => setP(p => { const o = p[k] as { m: Mode }; o.m = o.m ? 0 : 1; return p; });
  const [picking, setPicking] = useState(false);
  const chosen = APRI.map((a, i) => ({ k: a.k as keyof Prefs, i })).filter(x => (P[x.k] as { m: Mode }).m > 0);
  const go = (k?: keyof Prefs) => { if (k) setP(p => { const o = p[k] as { m: Mode }; if (!o.m) o.m = 1; return p; }); location.hash = "find"; };

  return (
    <>
      <section className="wrap hero">
        <div className="art" dangerouslySetInnerHTML={{ __html: heroArt }} />
        <div style={{ position: "relative", zIndex: 2, maxWidth: 780, display: "flex", flexDirection: "column", gap: 34 }}>
          <h1>Schools near you, and how they <em style={{ fontWeight: 600, color: "var(--blue)", textShadow: "5px 4px 0 rgba(255,93,162,.55)" }}>teach.</em></h1>
          <p style={{ margin: 0, maxWidth: 560, fontSize: 21, lineHeight: 1.5 }}>All {fmt(stats.n)} schools in Stockholm county, from förskoleklass to year 9. Tell us a little about your child and we’ll show the schools that fit.</p>
          <div className="letter">
            <div className="stampbox"><span className="serif" style={{ fontWeight: 800, fontSize: 40, lineHeight: 1 }}>{stats.n}</span><span style={{ fontSize: 12, lineHeight: 1.3 }}>schools in<br />{stats.muns} kommuner</span></div>
            <p>
              Hej Skolväg,<br />
              our <input className="blank" aria-label="Your child’s name (optional)" placeholder="child" value={child} style={{ width: Math.max(4, child.length * 0.6 + 1) + "em" }} onChange={e => { setChild(e.target.value); store.set("child", e.target.value); }} />{" "}
              starts <Choice size="lg" label="Which year your child starts in" value={F.start} options={[{ v: "", l: "some year" }, ...YL.map((y, i) => ({ v: String(i), l: i === 0 ? "förskoleklass" : "year " + y }))]} onChange={v => setF(f => ({ ...f, start: v }))} />{" "}
              soon. We live near <PlaceInput id="letter-home" placeholder="our area" />.<br />
              We’d love a school that teaches with{" "}
              <span className="place">
                <button className="blank pink" aria-haspopup="dialog" aria-expanded={picking} onClick={() => setPicking(v => !v)}>
                  {chosen.length ? joinAnd(chosen.map(x => AP_WORDS[x.i])) : "any way of teaching"} <span aria-hidden="true" style={{ fontSize: 18 }}>▾</span>
                </button>
                {picking && <ApproachPicker onClose={() => setPicking(false)} />}
              </span>.
            </p>
            <p className="ps">
              <span style={{ fontWeight: 700, marginRight: 8 }}>P.S.</span>It matters to us that it has{" "}
              {MEASURED.map((w, i) => { const on = (P[w.k] as { m: Mode }).m > 0; return (
                <button key={w.k} className="wish" aria-pressed={on} onClick={() => toggle(w.k)}>{i === MEASURED.length - 1 ? "& " : ""}{w.t}{i < MEASURED.length - 1 ? "," : "."}</button>); })}
            </p>
          </div>
          <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
            <button className="btn" onClick={() => go()}>{home ? "Show me the schools near us" : "Show me the schools"} <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg></button>
            <span className="hand" style={{ fontSize: 24 }}>tap the underlined words to change them</span>
          </div>
          <div className="key homekey">
            <span><span className="sq" /><span><b>Blue</b> is measured: Skolverket figures and map data.</span></span>
            <span><span className="qm" aria-hidden="true">“</span><span><b>Pink</b> is what a school says on its own website, quoted and checked by a person.</span></span>
            <span><span className="ns" /><span><b>Dashed</b> means the website doesn’t say. It may still be true.</span></span>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingTop: 72, paddingBottom: 104 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 24, flexWrap: "wrap", marginBottom: 36 }}>
          <h2 style={{ fontSize: "clamp(40px, 5vw, 60px)", maxWidth: 720 }}>Or browse by <em>how they teach.</em></h2>
          <p className="small" style={{ margin: 0, maxWidth: 380, fontSize: 17 }}>Counted only where the school’s own website says so. <a href="#method">How we check</a></p>
        </div>
        <div className="tiles">
          {APRI.map((a, i) => (
            <a key={a.k} href="#find" onClick={e => { e.preventDefault(); go(a.k as keyof Prefs); }}>
              <Emblem id={a.cat!} size={72} />
              <span style={{ display: "flex", flexDirection: "column", gap: 4 }}><span className="serif" style={{ fontSize: 25, lineHeight: 1.05 }}>{CATS[i][1]}</span><span className="tiny">{fmt(D.approachCounts[a.cat!] ?? 0)} schools</span></span>
            </a>))}
        </div>
      </section>

      <footer className="wrap foot">
        <b>Sources</b>
        <span>Teachers and pupils: Skolverket {D.periods.teachers}. Results compared with similar pupils: Skolverket SALSA. National tests: Skolverket {D.periods.np6}. What families say: Skolverket school survey, spring 2026. Teaching profiles: each school’s own website, read and checked {monthYear(stats.last)}. Green: Naturvårdsverket land cover within 300 m. Map © OpenStreetMap contributors, tiles by OpenFreeMap, address search by Photon.</span>
      </footer>
    </>
  );
}

/** Pick how the school teaches: a popover on desktop, a bottom sheet on a phone. */
function ApproachPicker({ onClose }: { onClose: () => void }) {
  const { D, P, setP } = useApp();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("button")?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const out = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node) && !(e.target as HTMLElement).closest?.(".blank.pink")) onClose(); };
    addEventListener("keydown", k); addEventListener("pointerdown", out);
    return () => { removeEventListener("keydown", k); removeEventListener("pointerdown", out); };
  }, [onClose]);
  const any = APRI.every(a => !P[a.k as `ap${number}`].m);
  const set = (k: `ap${number}`) => setP(p => { p[k].m = p[k].m ? 0 : 1; return p; });
  const clear = () => setP(p => { APRI.forEach(a => { p[a.k as `ap${number}`].m = 0; }); return p; });
  return (
    <div className="picker" role="dialog" aria-label="How the school teaches" ref={box}>
      <div className="picker-h"><b>How the school teaches</b><span className="small">from its own website, checked by a person</span></div>
      <button className="pick-row" aria-pressed={any} onClick={clear}><span className="tick" aria-hidden="true">{any ? "✓" : ""}</span><span>Any way of teaching</span><span /></button>
      {APRI.map((a, i) => { const on = P[a.k as `ap${number}`].m > 0; return (
        <button key={a.k} className="pick-row" aria-pressed={on} onClick={() => set(a.k as `ap${number}`)} title={CATS[i][2]}>
          <span className="tick" aria-hidden="true">{on ? "✓" : ""}</span>
          <span style={{ display: "flex", flexDirection: "column" }}><span>{CATS[i][1]}</span><span className="small" style={{ fontSize: 13 }}>{CATS[i][2]}</span></span>
          <span className="mono" style={{ fontSize: 11, color: "var(--muted)", whiteSpace: "nowrap" }}>{fmt(D.approachCounts[a.cat!] ?? 0)} schools</span>
        </button>); })}
      <div className="picker-f"><span className="small">You can make one a must-have later, in Refine.</span><button className="btn sm" onClick={onClose}>Done</button></div>
    </div>
  );
}
