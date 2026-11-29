import { useMemo, useState } from "react";
import { APRI, CATS, YL } from "../lib/constants";
import { fmt, fmtDate, store } from "../lib/format";
import { useApp } from "../lib/store";
import type { Fact, Mode, Prefs, School } from "../lib/types";
import { place, typical } from "../lib/county";
import { Emblem, Stamp, levelWords, monthYear } from "../components/ui";
import { PlaceInput } from "../components/PlaceInput";

/** Wishes in the letter map onto the same priorities as the first site. */
const WISHES: { t: string; k: keyof Prefs }[] = [
  { t: "time outdoors", k: "ap1" }, { t: "calm and support", k: "ap5" }, { t: "qualified teachers", k: "teach" }, { t: "happy parents", k: "happy" }, { t: "green surroundings", k: "green" },
];

export function Home() {
  const { D, P, setP, F, setF, home } = useApp();
  const [child, setChild] = useState(() => store.get("child", ""));
  const stats = useMemo(() => {
    const quotes = D.schools.reduce((n, s) => n + s.approach.length, 0);
    const unknown = D.schools.filter(s => s.label !== "Reviewed claim").length;
    const last = D.schools.flatMap(s => s.approach.map(a => a.date ?? "")).sort().pop();
    return { n: D.schools.length, muns: new Set(D.schools.map(s => s.mun)).size, quotes, unknown, last, noEv: D.schools.filter(s => s.label === "No clear evidence in scoped review").length, noWeb: D.schools.filter(s => s.label === "No usable public page").length };
  }, [D]);
  const olov = useMemo(() => D.schools.find(s => s.name === "Olovslundsskolan" && s.mun === "Stockholm"), [D]);
  const toggle = (k: keyof Prefs) => setP(p => { const o = p[k] as { m: Mode }; o.m = o.m ? 0 : 1; return p; });
  const go = (k?: keyof Prefs) => { if (k) setP(p => { const o = p[k] as { m: Mode }; if (!o.m) o.m = 1; return p; }); location.hash = "find"; };

  return (
    <>
      <section className="wrap hero">
        <svg className="art" viewBox="0 0 760 820" aria-hidden="true">
          <circle className="ink" cx="560" cy="170" r="120" fill="#FFB511" />
          <path className="ink" d="M0 420C120 360 210 470 340 420S560 300 760 360V820H0Z" fill="#2C56C8" opacity=".85" />
          <path className="ink" d="M90 330c60-50 170-60 230-20s40 110-40 130-210 0-230-40 0-50 40-70z" fill="#00A95C" opacity=".9" />
          <path className="ink" d="M420 470c70-40 190-40 250 10s10 120-80 130-200-20-210-60 0-60 40-80z" fill="#00A95C" opacity=".9" />
          <path className="ink" d="M130 760C190 640 260 600 330 520S430 380 520 300" stroke="#FF5DA2" strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray="3 18" />
          <g className="ink" fill="#1D1B2E"><path d="M110 760l40-34 40 34v44h-80z" /><path d="M490 270l50-38 50 38v60h-100z" /></g>
          <g className="ink" fill="#FF5DA2"><rect x="128" y="770" width="16" height="22" /><rect x="528" y="290" width="22" height="40" /></g>
        </svg>
        <div style={{ position: "relative", zIndex: 2, maxWidth: 780, display: "flex", flexDirection: "column", gap: 34 }}>
          <h1>Every school day begins with a <em style={{ fontWeight: 600, color: "var(--blue)", textShadow: "5px 4px 0 rgba(255,93,162,.55)" }}>walk.</em></h1>
          <p style={{ margin: 0, maxWidth: 560, fontSize: 21, lineHeight: 1.5 }}>Find the schools near you by how they really teach. Every claim is <b>quoted from the school’s own website, dated and checked by a person</b>, and kept apart from what we measured.</p>
          <div className="letter">
            <div className="stampbox"><span className="serif" style={{ fontWeight: 800, fontSize: 40, lineHeight: 1 }}>{stats.n}</span><span className="mono" style={{ fontSize: 10, letterSpacing: ".06em", lineHeight: 1.3 }}>SCHOOLS<br />{stats.muns} KOMMUNER</span></div>
            <p>
              Hej Skolväg,<br />
              our <input className="blank" aria-label="Your child’s name (optional)" placeholder="child" value={child} style={{ width: Math.max(4, child.length * 0.6 + 1) + "em" }} onChange={e => { setChild(e.target.value); store.set("child", e.target.value); }} />{" "}
              starts <select className="blank" aria-label="Which year your child starts in" value={F.start} onChange={e => setF(f => ({ ...f, start: e.target.value }))}>
                <option value="">some year</option>{YL.map((y, i) => <option key={y} value={String(i)}>{i === 0 ? "förskoleklass" : "year " + y}</option>)}
              </select>{" "}
              soon. We live near <PlaceInput id="letter-home" placeholder="our area" />, and we’d love a school with{" "}
              {WISHES.map((w, i) => { const on = (P[w.k] as { m: Mode }).m > 0; return (
                <button key={w.k} className="wish" aria-pressed={on} onClick={() => toggle(w.k)}>{i === WISHES.length - 1 ? "& " : ""}{w.t}{i < WISHES.length - 1 ? "," : "."}</button>); })}
            </p>
          </div>
          <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
            <button className="btn" onClick={() => go()}>{home ? "Show me the schools near us" : "Show me the schools"} <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg></button>
            <span className="hand" style={{ fontSize: 24 }}>tap the blue words to change them ↑</span>
          </div>
          <div className="proof">
            <div><b>{fmt(stats.n)}</b><span className="small">schools, one method, all {stats.muns} kommuner</span></div>
            <div><b>{fmt(stats.quotes)}</b><span className="small">teaching claims, each quoted, linked and dated</span></div>
            <div><b>{fmt(stats.unknown)}</b><span className="small">schools where we say “we don’t know”</span></div>
            <div><b>{monthYear(stats.last)}</b><span className="small">last checked against the schools’ websites</span></div>
          </div>
        </div>
      </section>

      <section className="dark"><div className="wrap sec row" style={{ alignItems: "start" }}>
        <div style={{ flex: "1 1 400px", display: "flex", flexDirection: "column", gap: 22 }}>
          <span className="eyebrow" style={{ color: "var(--sun)" }}>Two kinds of ink</span>
          <h2 style={{ fontSize: "clamp(40px, 5vw, 60px)" }}>What a school <em>says</em> is not what we <em>measured.</em></h2>
          <p style={{ margin: 0, fontSize: 19, lineHeight: 1.6, color: "#D9D2C3", maxWidth: 460 }}>A park nearby is not outdoor teaching. We print the two in different inks, so you always know which is which.</p>
          <div className="key" style={{ fontSize: 16 }}>
            <span><span className="sq" style={{ background: "#6E93F0", width: 18, height: 18 }} /><b>Measured</b> — official registers and map data</span>
            <span><span className="qm" style={{ color: "#FF8CBF", fontSize: 34, width: 18 }}>“</span><b>The school says</b> — quoted, linked, dated, checked by a person</span>
            <span><span className="ns" style={{ borderColor: "#B8B0A0" }} /><b>Not stated</b> — the website doesn’t say. It may still be true.</span>
          </div>
        </div>
        {olov && <Example s={olov} />}
      </div></section>

      <section className="wrap" style={{ paddingTop: 96, paddingBottom: 32 }}>
        <div className="grid3">
          {[["01 · Checkable", "var(--pink)", "Every claim has a quote and a date.", "Read on the school’s own website, quoted in Swedish with a link, and reviewed by a person under written rules."],
            ["02 · Fair", "var(--blue)", "Results compared with similar pupils.", "Raw grades mostly show how well-off an area is. Skolverket’s SALSA shows how a school does against what’s expected for its pupils."],
            ["03 · Honest", "var(--green)", "We say when we don’t know.", `${fmt(stats.noEv)} schools show no clear evidence of a profile; ${fmt(stats.noWeb)} have no usable website. We tell you, instead of filling the gap.`]].map(([k, c, t, d]) => (
            <div key={k} style={{ borderTop: `6px solid ${c}`, paddingTop: 22, display: "flex", flexDirection: "column", gap: 12 }}>
              <span className="eyebrow">{k}</span><span className="serif" style={{ fontSize: 30, lineHeight: 1.08, letterSpacing: "-0.02em" }}>{t}</span><span className="small" style={{ fontSize: 16 }}>{d}</span>
            </div>))}
        </div>
        <p className="hand" style={{ margin: "48px 0 0", fontSize: 30, textAlign: "center" }}>No combined score. No paid placement. No unchecked AI text. <a href="#method" style={{ fontFamily: "var(--sans)", fontSize: 17 }}>How we check →</a></p>
      </section>

      <section className="wrap" style={{ paddingTop: 72, paddingBottom: 104 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 24, flexWrap: "wrap", marginBottom: 36 }}>
          <h2 style={{ fontSize: "clamp(40px, 5vw, 60px)", maxWidth: 720 }}>Or browse by <em>how they teach.</em></h2>
          <p className="small" style={{ margin: 0, maxWidth: 360, fontSize: 17 }}>Counted only where the school’s own website says so, and checked.</p>
        </div>
        <div className="tiles">
          {APRI.map((a, i) => (
            <a key={a.k} href="#find" onClick={e => { e.preventDefault(); go(a.k as keyof Prefs); }}>
              <Emblem id={a.cat!} size={72} />
              <span style={{ display: "flex", flexDirection: "column", gap: 4 }}><span className="serif" style={{ fontSize: 25, lineHeight: 1.05 }}>{CATS[i][1]}</span><span className="tiny">{fmt(D.approachCounts[a.cat!] ?? 0)} schools say so</span></span>
            </a>))}
        </div>
      </section>

      <footer className="wrap mono" style={{ borderTop: "1.5px solid var(--ink)", padding: "36px 40px 56px", display: "flex", gap: 32, flexWrap: "wrap", fontSize: 12, lineHeight: 1.8 }}>
        <span style={{ flex: "0 0 160px", letterSpacing: ".1em" }}>COLOPHON</span>
        <span style={{ flex: "1 1 600px" }}>Teachers and pupils: Skolverket {D.periods.teachers}. Results compared with similar pupils: Skolverket SALSA. National tests: Skolverket {D.periods.np6}. What families say: Skolverket school survey, spring 2026. Teaching profiles: each school’s own website, read and checked {monthYear(stats.last)}. Green: Naturvårdsverket land cover within 300 m. Map © OpenStreetMap contributors, tiles by OpenFreeMap, address search by Photon.</span>
      </footer>
    </>
  );
}

function Example({ s }: { s: School }) {
  const { D } = useApp();
  const nature = s.set.nature_nearby_stated as Fact | undefined;
  const a = s.approach[0];
  const g = place(D, s, "green");
  return (
    <div style={{ flex: "1.3 1 540px", minWidth: 0, background: "var(--paper)", color: "var(--ink)", padding: "30px 34px", display: "flex", flexDirection: "column", gap: 20, transform: "rotate(.6deg)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
        <a href={"#school-" + s.id} className="serif" style={{ fontSize: 34, color: "var(--ink)", textDecoration: "none" }}>{s.name}</a><span className="tiny" style={{ color: "var(--ink)" }}>{s.addr.split(",").pop()?.trim()} · a real example</span>
      </div>
      <div style={{ display: "flex", gap: 14, alignItems: "baseline", paddingBottom: 16, borderBottom: "1.5px dashed var(--rule)", flexWrap: "wrap" }}>
        <span className="tiny" style={{ flex: "0 0 130px", color: "var(--ink)" }}>Elsewhere online</span>
        <span className="serif" style={{ fontSize: 22, textDecoration: "line-through", textDecorationColor: "var(--pink)", textDecorationThickness: 3 }}>“Outdoor pedagogy”</span>
      </div>
      {s.set.greenPct != null && <div style={{ display: "flex", gap: 14, alignItems: "start" }}><span className="sq" style={{ width: 18, height: 18, marginTop: 5 }} /><span style={{ display: "flex", flexDirection: "column", gap: 4 }}><b style={{ fontSize: 19 }}>{g?.words ? g.words[0].toUpperCase() + g.words.slice(1) : ""}: {s.set.greenPct} % green within 300 m (typical {fmt(typical(D, "green"))} %)</b><span className="tiny">Measured · Naturvårdsverket land cover</span></span></div>}
      {nature?.q && <div style={{ display: "flex", gap: 14, alignItems: "start" }}><span className="qm" style={{ width: 18 }}>“</span><span style={{ display: "flex", flexDirection: "column", gap: 6 }}><span lang="sv" className="serif" style={{ fontSize: 20, lineHeight: 1.35, fontStyle: "italic" }}>{nature.q}</span><span className="tiny">School says · nearby nature, not a claim about teaching</span></span></div>}
      {a && <div style={{ display: "flex", gap: 14, alignItems: "start" }}><span className="qm" style={{ width: 18 }}>“</span><span style={{ display: "flex", flexDirection: "column", gap: 6 }}><span lang="sv" className="serif" style={{ fontSize: 20, lineHeight: 1.35, fontStyle: "italic" }}>{a.q}</span><span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><span className="tiny">How it teaches: {a.sub} · {levelWords(a.lvl)}</span>{a.date && <Stamp>Checked {fmtDate(a.date)}</Stamp>}</span></span></div>}
      <span className="hand" style={{ fontSize: 28, color: "var(--blue)", lineHeight: 1.1 }}>Lovely nature nearby. Not an outdoor school: it never says it is.</span>
    </div>
  );
}
