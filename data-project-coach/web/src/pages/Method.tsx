import { useMemo } from "react";
import { fmt, fmtDate } from "../lib/format";
import { useApp } from "../lib/store";
import type { Fact, School } from "../lib/types";
import { place, typical } from "../lib/county";
import { Emblem, Stamp, levelWords } from "../components/ui";

const RULES: [string, string][] = [
  ["A park nearby is not outdoor teaching.", "Nearby nature is shown separately, and measured from map data."],
  ["Staff training alone isn’t a teaching approach.", "A course the teachers took doesn’t make a profile."],
  ["Support needs a named group at that school.", "Duties every school has by law, like extra adaptations, don’t count."],
  ["A sports hall counts only if it’s at the school.", "Not one shared across town."],
  ["The claim must be about this school.", "Not the owner’s group of schools, not a sister school."],
  ["“Not stated” never means “doesn’t have it”.", "It means the website doesn’t say."],
];

export function Method() {
  const { D } = useApp();
  const c = useMemo(() => {
    const n = D.schools.length, rev = D.schools.filter(s => s.label === "Reviewed claim").length;
    const noEv = D.schools.filter(s => s.label === "No clear evidence in scoped review").length, noWeb = D.schools.filter(s => s.label === "No usable public page").length;
    return { n, rev, noEv, noWeb, muns: new Set(D.schools.map(s => s.mun)).size, quotes: D.schools.reduce((k, s) => k + s.approach.length, 0) };
  }, [D]);
  const pc = (v: number) => (100 * v) / c.n + "%";
  const olov = useMemo(() => D.schools.find(s => s.name === "Olovslundsskolan" && s.mun === "Stockholm"), [D]);
  return (
    <>
      <section className="wrap" style={{ paddingTop: 72, paddingBottom: 48, display: "flex", flexDirection: "column", gap: 22 }}>
        <h1 style={{ fontSize: "clamp(52px, 7vw, 96px)", maxWidth: 1100 }}>How we check <em style={{ color: "var(--blue)" }}>what schools say</em></h1>
        <p style={{ margin: 0, fontSize: 21, lineHeight: 1.5, maxWidth: 660 }}>How a teaching claim gets onto this site, the rules we apply to every school, and what we leave out.</p>
      </section>
      <section className="wrap" style={{ paddingBottom: 88 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 28, borderTop: "2px solid var(--ink)" }}>
          {[["01", "We read the school’s own website", "Every page about the school, in a real browser."], ["02", "We quote it, word for word", "Only what the school writes. Kept in Swedish, linked, with the date we read it."],
            ["03", "A person reviews every claim", "Against written rules. Each is marked as stated outright or only suggested by the website."], ["04", "We re-check", "Claims that disappear are removed. Every claim shows the date it was last checked."]].map(([n, t, d]) => (
            <div key={n} style={{ paddingTop: 26, display: "flex", flexDirection: "column", gap: 14 }}>
              <Emblem id={"step" + n} size={90} />
              <span className="serif" style={{ fontSize: 30, lineHeight: 1.04, letterSpacing: "-0.02em" }}>{+n}. {t}</span><span className="small" style={{ fontSize: 16 }}>{d}</span>
            </div>))}
        </div>
      </section>
      <section className="band"><div className="wrap sec row">
        <div style={{ flex: "1 1 340px", display: "flex", flexDirection: "column", gap: 14 }}>
          <h2>The rules, <em>in plain words</em></h2>
          <p className="small" style={{ margin: 0, fontSize: 17 }}>Written down before we started, and applied the same way to all {fmt(c.n)} schools in all {c.muns} kommuner.</p>
        </div>
        <ol style={{ flex: "1.6 1 560px", margin: 0, padding: 0, listStyle: "none" }}>
          {RULES.map(([a, b]) => <li key={a} className="grid2" style={{ gap: 24, padding: "18px 0", borderBottom: "1.5px dashed var(--rule)", alignItems: "baseline" }}><span className="serif" style={{ fontSize: 22, lineHeight: 1.3 }}>{a}</span><span className="small" style={{ fontSize: 16 }}>{b}</span></li>)}
        </ol>
      </div></section>
      {olov && <section className="wrap sec row" style={{ alignItems: "start" }}>
        <div style={{ flex: "1 1 340px", display: "flex", flexDirection: "column", gap: 14 }}>
          <h2>An example: <em>a park is not a profile</em></h2>
          <p className="small" style={{ margin: 0, fontSize: 17 }}>Olovslundsskolan has a lot of nature nearby, and its website says so. It never says it teaches outdoors, so we don’t list it as an outdoor school. The nature shows up as a measured figure instead.</p>
        </div>
        <Example s={olov} />
      </section>}
      <section className="band"><div className="wrap sec row">
        <div style={{ flex: "1 1 380px", display: "flex", flexDirection: "column", gap: 18 }}>
          <h2>Where every school <em>stands</em></h2>
          <div style={{ display: "flex", height: 56, border: "2px solid var(--ink)" }} role="img" aria-label={`${c.rev} schools with a checked profile, ${c.noEv} with no clear evidence, ${c.noWeb} with no usable website`}>
            <span className="ink" style={{ width: pc(c.rev), background: "var(--blue)" }} /><span style={{ width: pc(c.noEv), background: "repeating-linear-gradient(45deg, #FFB511 0 8px, #F3EEE4 8px 12px)" }} /><span style={{ flex: 1, background: "var(--ink)" }} />
          </div>
          <div className="key" style={{ fontSize: 16 }}>
            <span><span className="sq" style={{ width: 16, height: 16 }} /><b>{fmt(c.rev)}</b> have a checked teaching profile ({fmt(c.quotes)} claims)</span>
            <span><span style={{ width: 16, height: 16, background: "repeating-linear-gradient(45deg, #FFB511 0 4px, #F3EEE4 4px 6px)", border: "1px solid var(--ink)" }} /><b>{fmt(c.noEv)}</b> show no clear profile, and we say so</span>
            <span><span style={{ width: 16, height: 16, background: "var(--ink)" }} /><b>{fmt(c.noWeb)}</b> have no usable website</span>
          </div>
        </div>
        <div className="dark" style={{ flex: "1 1 460px", padding: "34px 38px", display: "flex", flexDirection: "column", gap: 20, transform: "rotate(-.6deg)" }}>
          <h3 className="serif" style={{ fontSize: 32, color: "var(--sun)" }}>What we leave out</h3>
          {[["No combined score", "Teachers, results and wellbeing stay separate. You decide what matters."], ["No paid placement", "Schools will be able to add material in their own box. They can’t pay to rank higher."],
            ["No unchecked AI text", "Machines help us find pages. A person decides what a school claims."], ["No raw grades as the headline", "We lead with results compared with similar pupils, so wealthy areas don’t win by default."]].map(([t, d]) => (
            <div key={t} style={{ display: "flex", gap: 16, alignItems: "baseline" }}><span className="serif" style={{ fontSize: 26, color: "#FF8CBF" }}>✕</span><span style={{ display: "flex", flexDirection: "column", gap: 4 }}><span className="serif" style={{ fontSize: 25 }}>{t}</span><span style={{ fontSize: 15, color: "#D9D2C3" }}>{d}</span></span></div>))}
        </div>
      </div></section>
      <footer className="wrap" style={{ borderTop: "1.5px solid var(--ink)", paddingTop: 32, paddingBottom: 56, display: "flex", gap: 24, flexWrap: "wrap", alignItems: "baseline" }}>
        <span className="hand" style={{ fontSize: 30, flex: "1 1 480px" }}>Spotted something out of date? Tell us, and it goes into the next re-check.</span>
        <a href="#data">The data and the pipeline</a>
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
    <div style={{ flex: "1.3 1 540px", minWidth: 0, background: "var(--card)", border: "1.5px solid var(--ink)", padding: "30px 34px", display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
        <a href={"#school-" + s.id} className="serif" style={{ fontSize: 34, color: "var(--ink)", textDecoration: "none" }}>{s.name}</a><span className="small">{s.addr.split(",").pop()?.trim()}</span>
      </div>
      {s.set.greenPct != null && <div style={{ display: "flex", gap: 14, alignItems: "start" }}><span className="sq" style={{ width: 16, height: 16, marginTop: 5 }} /><span style={{ display: "flex", flexDirection: "column", gap: 4 }}><b style={{ fontSize: 19 }}>{g?.words ? g.words[0].toUpperCase() + g.words.slice(1) : ""}: {s.set.greenPct} % green within 300 m (county {fmt(typical(D, "green"))} %)</b><span className="tiny">Measured from Naturvårdsverket land cover</span></span></div>}
      {nature?.q && <div style={{ display: "flex", gap: 14, alignItems: "start" }}><span className="qm" style={{ width: 16 }}>“</span><span style={{ display: "flex", flexDirection: "column", gap: 6 }}><span lang="sv" className="serif" style={{ fontSize: 20, lineHeight: 1.35, fontStyle: "italic" }}>{nature.q}</span><span className="tiny">The school says this about nearby nature. It is not a claim about teaching.</span></span></div>}
      {a && <div style={{ display: "flex", gap: 14, alignItems: "start" }}><span className="qm" style={{ width: 16 }}>“</span><span style={{ display: "flex", flexDirection: "column", gap: 6 }}><span lang="sv" className="serif" style={{ fontSize: 20, lineHeight: 1.35, fontStyle: "italic" }}>{a.q}</span><span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><span className="tiny">How it teaches: {(a.sub ?? "").toLowerCase()}, {levelWords(a.lvl)}.</span>{a.date && <Stamp>Checked {fmtDate(a.date)}</Stamp>}</span></span></div>}
      <span className="hand" style={{ fontSize: 28, color: "var(--blue)", lineHeight: 1.1 }}>Lovely nature nearby. Not an outdoor school: it never says it is.</span>
    </div>
  );
}
