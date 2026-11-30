import { useLayoutEffect, useRef, useState } from "react";
import { SVT, SVWHO } from "../lib/constants";
import { cap, fmt, fmtDate, km, store } from "../lib/format";
import { useApp } from "../lib/store";
import type { Fact, School as S } from "../lib/types";
import { place, tripText, typical, values, type Travel } from "../lib/county";
import { BAND, gapText, schoolYear } from "../components/Salsa";
import { Emblem, NoProfile, QuoteBlock, RulerRow, Spark, Stamp, levelWords } from "../components/ui";

const fact = (s: S, k: string) => s.set[k] as Fact | undefined;
/** Website facts (the school says), each with its quote. */
const SAYS: [string, string][] = [["food_cooked_on_site", "Food cooked on site"], ["food_sustainable_or_vegetarian_focus", "Sustainable or vegetarian food focus"], ["facility_sports_hall", "Sports hall"],
  ["facility_arts_or_science_rooms", "Arts or science rooms"], ["nature_nearby_stated", "Nature close by"], ["schoolyard_described", "Schoolyard"], ["premises_new_or_renovated", "New or renovated building"]];

function summary(D: ReturnType<typeof useApp>["D"], s: S): string {
  const bits: string[] = [];
  const t = place(D, s, "teachers");
  const TW: Record<string, string> = { "higher than most": "more qualified teachers than most schools", "a bit above typical": "a few more qualified teachers than typical",
    "about typical": "a typical share of qualified teachers", "a bit below typical": "a few fewer qualified teachers than typical", "lower than most": "fewer qualified teachers than most schools" };
  if (t) bits.push(TW[t.words]);
  const r = place(D, s, "salsa"); if (r) bits.push(`year 9 results ${r.words} for the county, compared with similar pupils`);
  const p = place(D, s, "sv:parents:sat"); if (p) bits.push(`parents ${p.words === "about typical" ? "about as satisfied as at most schools" : p.tone === "hi" ? "more satisfied than at most schools" : "less satisfied than at most schools"}`);
  return bits.length ? cap(bits.join("; ")) + "." : "Few figures are published for this school.";
}

/** The school's name as large as it can be without breaking a word: it may wrap between words, never inside one. */
function FitTitle({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => {
      let size = Math.min(140, Math.max(48, innerWidth * 0.1));
      el.style.fontSize = size + "px";
      while (size > 28 && el.scrollWidth > el.clientWidth + 1) { size = Math.floor(size * 0.94); el.style.fontSize = size + "px"; }
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit); ro.observe(el.parentElement!);
    return () => ro.disconnect();
  }, [text]);
  return <h1 ref={ref}>{text}</h1>;
}

export function School({ s }: { s: S }) {
  const { D, home, cmp, toggleCmp } = useApp();
  const [who, setWho] = useState<"parents" | "ak5" | "ak8">(s.sv?.parents ? "parents" : s.sv?.ak5 ? "ak5" : "ak8");
  const travel = store.get<Travel>("travel", "walk");
  const d = km(home, s), inCmp = cmp.includes(s.id);
  const lastCheck = s.approach.map(a => a.date).filter(Boolean).sort().pop();
  const x = s.salsa;
  const g = s.sv?.[who];
  const salsaPers = x && s.h.salsa_act ? Object.keys(s.h.salsa_act).filter(p => s.h.salsa_exp?.[p] != null).sort() : [];

  return (
    <>
      <section className="wrap sch-hero">
        <div style={{ flex: "1.3 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
          <span className="meta">{s.addr}, {s.mun}. {cap(s.org)} school, {s.grades}.</span>
          <FitTitle text={s.name} />
          <p className="serif" style={{ margin: 0, fontSize: "clamp(20px, 2.2vw, 27px)", lineHeight: 1.35, maxWidth: 680 }}>{summary(D, s)}</p>
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", paddingTop: 8 }}>
            <button className={"btn" + (inCmp ? " dark" : "")} onClick={() => toggleCmp(s.id)} aria-pressed={inCmp}>{inCmp ? "✓ Saved" : "+ Save this school"}</button>
            {cmp.length > 1 && <a className="btn line" href="#compare">Compare {cmp.length}</a>}
            {s.web && <a href={s.web} target="_blank" rel="noreferrer">School website ↗</a>}
            {d != null && <span className="hand" style={{ fontSize: 30, color: "var(--pink-ink)" }}>{tripText(d, travel)} from {home?.label}</span>}
          </div>
        </div>
        <div style={{ flex: "1 1 360px", minWidth: 0, position: "relative", display: "flex", justifyContent: "center" }}>
          <Emblem id={s.id} size={340} />
          {lastCheck && <div className="bigstamp" aria-label={`Profile checked ${fmtDate(lastCheck)} by a person`}><span>Profile</span><b>checked</b><span>{fmtDate(lastCheck)}</span><span>by a person</span></div>}
        </div>
      </section>

      <section className="band"><div className="wrap sec row" style={{ paddingTop: 64, paddingBottom: 64 }}>
        <div style={{ flex: "1 1 320px", display: "flex", flexDirection: "column", gap: 14 }}>
          <h2>How it <em>teaches</em></h2>
          <p className="small" style={{ margin: 0, fontSize: 16 }}>{s.approach.length ? <>What the school says on its own website, quoted in Swedish and checked by a person. “Stated outright” means the school names it. “Suggested by the website” means the website describes it without naming it.</> : "We read the school’s website and found no particular teaching profile described."}</p>
        </div>
        <div style={{ flex: "1.5 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: 22 }}>
          {s.approach.length ? s.approach.map((a, i) => (
            <figure className="fig" key={i} style={{ margin: 0, borderLeft: "6px solid var(--pink)", paddingLeft: 28, display: "flex", flexDirection: "column", gap: 12 }}>
              <blockquote lang="sv">“{a.q}”</blockquote>
              <figcaption style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", fontSize: 14 }}>
                <b>{a.sub}</b><span className="small">{cap(levelWords(a.lvl))}</span>
                {a.url && <a href={a.url} target="_blank" rel="noreferrer">source ↗</a>}
                {a.date && <Stamp>Checked {fmtDate(a.date)}</Stamp>}
              </figcaption>
            </figure>
          )) : <NoProfile s={s} />}
        </div>
      </div></section>

      <section className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 16 }}>
          <h2>How it <em>compares</em></h2>
          <span className="small" style={{ display: "flex", gap: 18, flexWrap: "wrap" }}><span>▬ middle half of schools</span><span>│ county typical</span><span style={{ color: "var(--blue)" }}>● {s.name}</span></span>
        </div>
        <div style={{ borderTop: "1.5px solid var(--ink)" }}>
          {["teachers", "ptr", ...(s.g.includes(9) ? ["salsa"] : []), ...(s.g.includes(6) ? ["np6"] : []), ...(s.g.includes(9) ? ["np9", "pass9"] : []), "sv:parents:sat", "green"].map(k => <RulerRow key={k} D={D} s={s} k={k} />)}
        </div>
        <p className="small" style={{ margin: 0, maxWidth: 820 }}>Compared with the other {fmt(D.schools.length - 1)} schools in the county. The words say where the school sits among schools with that figure, from the lowest fifth to the top fifth. The exact figure and the county’s typical value are beside them.</p>
      </section>

      {s.g.includes(9) && <section className="band"><div className="wrap sec row" style={{ alignItems: "start" }}>
        <div style={{ flex: "1 1 380px", display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontSize: 34 }}>Year 9 results, <em>compared with similar pupils</em></h2>
          {x ? <>
            <span className="serif" style={{ fontSize: 110, lineHeight: .85, letterSpacing: "-0.05em", color: "var(--blue)" }}>{gapText(x.r3)}</span>
            <span className="serif" style={{ fontSize: 24, lineHeight: 1.25 }}>merit points {x.r3 >= 0 ? "above" : "below"} what Skolverket expects for these pupils in year 9 ({BAND[x.band].toLowerCase()}).</span>
            <span className="hand" style={{ fontSize: 27, lineHeight: 1.1, color: "var(--pink-ink)" }}>Most Stockholm schools beat that expectation. The county’s typical school is {gapText(typical(D, "salsa"))}, so this is {place(D, s, "salsa")!.words} here.</span>
            <span className="small">{x.years === 1 ? schoolYear(x.year) + " only." : `Average of ${schoolYear(x.first)} to ${schoolYear(x.year)}.`} {x.n >= 5 ? `Number ${x.rank} of ${x.n} year 9 schools in ${s.mun}.` : `Above ${fmt(x.pctBelow)} % of year 9 schools in the county.`}{x.act != null && x.exp != null ? ` In ${schoolYear(x.year)} the merit value was ${fmt(x.act)}, against ${fmt(x.exp)} expected.` : ""} Skolverket’s SALSA model takes parents’ education, newly arrived pupils and the share of boys into account.</span>
          </> : <p className="serif" style={{ fontSize: 22 }}>Not published for this school. Skolverket only calculates it for schools with at least 15 pupils in year 9 and background data for most of them.</p>}
        </div>
        {salsaPers.length > 1 && <div style={{ flex: "1.3 1 520px", minWidth: 0 }}><SalsaChart s={s} pers={salsaPers} /></div>}
      </div></section>}

      {s.sv && <section className="dark"><div className="wrap sec row">
        <div style={{ flex: "1 1 320px", display: "flex", flexDirection: "column", gap: 16 }}>
          <h2>What families <em>told Skolverket</em></h2>
          <p style={{ margin: 0, color: "#D9D2C3" }}>School survey, spring 2026. Share who agreed. The white tick is the county’s typical school for the same group.</p>
          <div className="seg" role="tablist" aria-label="Whose answers" style={{ borderColor: "var(--paper)" }}>
            {(Object.keys(SVWHO) as (keyof typeof SVWHO)[]).map(k => <button key={k} role="tab" aria-selected={who === k} disabled={!s.sv?.[k]} onClick={() => setWho(k)} style={{ background: who === k ? "var(--paper)" : "transparent", color: who === k ? "var(--ink)" : "var(--paper)", borderColor: "var(--paper)" }}>{SVWHO[k]}</button>)}
          </div>
          {g && <span style={{ fontSize: 14, color: "#B8B0A0" }}>{fmt(Math.max(...Object.values(g).map(t => t?.n ?? 0)))} answers</span>}
        </div>
        <div style={{ flex: "2 1 600px", display: "flex", flexDirection: "column", gap: 18 }}>
          {g ? SVT.map(([k, l]) => { const t = g[k as "sat"]; if (!t) return null; const m = typical(D, `sv:${who}:${k}`); return (
            <div className="svrow" key={k}>
              <span className="serif" style={{ fontSize: 20 }}>{l}</span>
              <span className="svbar" role="img" aria-label={`${t.pos}% agree, county typical ${fmt(m)}%`}>
                <span style={{ width: t.pos + "%", background: "var(--green)" }} /><span style={{ width: t.mid + "%", background: "#8A8398" }} /><span style={{ width: t.neg + "%", background: "var(--pink)" }} />
                <span className="tick" style={{ left: m + "%" }} />
              </span>
              <span style={{ display: "flex", flexDirection: "column" }}><span className="hand" style={{ fontSize: 28, lineHeight: 1 }}>{t.pos}%</span><span style={{ fontSize: 12, color: "#D9D2C3" }}>county {fmt(m)}%</span></span>
            </div>); }) : <p>Not published for this group.</p>}
          <span style={{ display: "flex", gap: 20, fontSize: 13, color: "#D9D2C3", flexWrap: "wrap" }}><span>■ <span style={{ color: "var(--green)" }}>Agree</span></span><span>■ In between / don’t know</span><span>■ <span style={{ color: "var(--pink)" }}>Disagree</span></span></span>
        </div>
      </div></section>}

      <section className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 16 }}>
          <h2>Everyday <em>life</em></h2>
        </div>
        <div className="grid2" style={{ borderTop: "1.5px solid var(--ink)" }}>
          <div style={{ padding: "26px 32px 26px 0", borderRight: "1.5px solid var(--rule)", display: "flex", flexDirection: "column", gap: 18 }}>
            <span className="eyebrow" style={{ color: "var(--pink-ink)" }}>What the website says</span>
            {SAYS.map(([k, l]) => { const f = fact(s, k); return f ? (
              <div key={k} style={{ display: "flex", flexDirection: "column", gap: 4 }}><b>{l}{k === "schoolyard_described" ? ": " + f.v.replace(/\//g, ", ") : f.v === "yes" ? "" : ": " + f.v}</b>{f.q && <span lang="sv" className="serif" style={{ fontSize: 18, lineHeight: 1.4, fontStyle: "italic" }}>“{f.q}”</span>}</div>
            ) : null; })}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {SAYS.filter(([k]) => !fact(s, k)).map(([k, l]) => <span key={k} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 15 }}><span className="ns" /><span><b>{l}:</b> not stated</span></span>)}
              <span className="small">Not stated means the website doesn’t say. The school may still have it.</span>
            </div>
          </div>
          <div style={{ padding: "26px 0 26px 32px", display: "flex", flexDirection: "column", gap: 22 }}>
            <span className="eyebrow" style={{ color: "var(--blue)" }}>From official records and maps</span>
            {s.set.greenPct != null && <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <b>Green within 300 m: {s.set.greenPct} %, {s.set.green} (county {fmt(typical(D, "green"))} %)</b>
              <div style={{ position: "relative", display: "flex", height: 34, border: "2px solid var(--ink)" }}><span className="ink" style={{ width: s.set.greenPct + "%", background: "var(--green)" }} /><span style={{ flex: 1, background: "repeating-linear-gradient(45deg, transparent 0 6px, rgba(29,27,46,.18) 6px 7px)" }} /><span style={{ position: "absolute", left: typical(D, "green") + "%", top: -8, width: 3, height: 46, background: "var(--ink)" }} /></div>
              <span className="tiny">Naturvårdsverket land cover. The black tick is the county’s typical school.</span>
            </div>}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}><b>Fritidshem (after-school care): {(() => { const v = fact(s, "fritidshem_registered")?.v; return v === "yes" ? "yes" : v ? (v.startsWith("not applicable") ? "no years F–5 here" : "not registered at this school unit (may be run by a sister unit)") : "not reported"; })()}</b><span className="tiny">Skolverket school register</span></div>
          </div>
        </div>
      </section>

      <section className="band" id="figures"><div className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 16 }}>
          <h2>All <em>figures</em></h2>
          <span className="small" style={{ maxWidth: 460 }}>Everything we hold for this school, with the county’s typical value. Raw results are not adjusted for pupils’ backgrounds.</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 24 }}>
          {([["teachers", "Qualified teachers"], ["np6", "National tests, year 6"], ["np9", "National tests, year 9"], ["merit9", "Merit rating, year 9"], ["pass9", "Passed all subjects, year 9"]] as const).filter(([k]) => s.h[k]).map(([k, l]) => {
            const h = s.h[k], ps = Object.keys(h).sort(), a = h[ps[0]], b = h[ps[ps.length - 1]], dd = b - a;
            return (<div key={k} style={{ borderTop: "1.5px solid var(--ink)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
              <b style={{ fontSize: 14 }}>{l}</b><span className="small" style={{ fontSize: 13 }}>{ps[0]} to {ps[ps.length - 1]}: {Math.abs(dd) < 0.05 ? "unchanged" : (dd > 0 ? "up " : "down ") + fmt(Math.abs(dd), k.startsWith("np") ? 1 : 0)}</span>
              <Spark series={h} median={D.county[k]} label={l} />
              <span className="tiny" style={{ display: "flex", justifyContent: "space-between" }}><span>{ps[0]}</span><span>{ps[ps.length - 1]}</span></span>
            </div>);
          })}
        </div>
        <span className="small">Dashed line: the county’s typical value today.</span>
        <div className="grid3">
          <FigTable title="National tests by subject" src="Skolverket. Grade points, where A is 20. Dashed line: the county’s typical school." rows={[["ma6", "Maths, year 6", 1], ["sv6", "Swedish, year 6", 1], ["en6", "English, year 6", 1], ["ma9", "Maths, year 9", 1], ["sv9", "Swedish, year 9", 1], ["en9", "English, year 9", 1]]} s={s} />
          <FigTable title="Outcomes" src="Skolverket. Dashed line: the county’s typical school." rows={[["pass6", "Passed all subjects, year 6", 0, " %"], ["pass9", "Passed all subjects, year 9", 0, " %"], ["merit9", "Merit rating, year 9", 0], ["elig", "Eligible for upper secondary", 0, " %"]]} s={s} />
          <FigTable title="Teachers and support" src="Skolverket" rows={[["teachers", "Fully qualified teachers", 0, " %"], ["ptr", "Pupils per teacher", 1], ["spec", "Special educators (specialpedagoger)", 1], ["stp", "Special teachers, full-time posts", 1]]} s={s} />
        </div>
      </div></section>

      <section className="wrap" style={{ paddingTop: 56, paddingBottom: 24 }}>
        <div className="school-box">
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 760 }}>
            <b>From the school (not checked by us)</b>
            <span>{s.name} hasn’t added anything yet. Schools will be able to add photos and open-house dates here. It always sits in this box, apart from what we checked, and no school can pay to rank higher.</span>
          </div>
          <a href="#method" style={{ fontWeight: 600 }}>How we check</a>
        </div>
      </section>
      <footer className="wrap foot">
        <b>Sources</b>
        <span>Skolverket statistics ({D.periods.teachers}), SALSA and national tests ({D.periods.np6}). Skolverket school survey, spring 2026. Profile and everyday life: the school’s website{lastCheck ? `, read ${fmtDate(lastCheck)}` : ""}. Green: Naturvårdsverket. School unit code {s.id}. Every figure is read with SQL in your browser: <a href="#data">see how</a>.</span>
      </footer>
    </>
  );
}

/** Year 6 and year 9 figures are grouped, each group in its own ink. */
const groupOf = (k: string) => (/6$/.test(k) ? "Year 6" : /9$/.test(k) || k === "elig" ? "Year 9" : null);
const INK: Record<string, string> = { "Year 6": "#9FB8F5", "Year 9": "#2C56C8" }; // two blues: both are measured figures

/** Figures as bars on a fixed scale, with the county's typical school as a dashed line. */
function FigTable({ title, src, rows, s }: { title: string; src: string; rows: [string, string, number, string?][]; s: S }) {
  const { D } = useApp();
  const shown = rows.filter(([k]) => s.m[k]);
  if (!shown.length) return null;
  const scale = (k: string, u: string, v: number | null, c: number | undefined) =>
    u === " %" ? 100 : /^(ma|sv|en)[69]$/.test(k) ? 20 : k === "merit9" ? 340 : Math.max(v ?? 0, c ?? 0) * 1.3 || 1;
  return (
    <div className="figcol">
      <span className="serif" style={{ fontSize: 24 }}>{title}</span><span className="tiny">{src}</span>
      <div className="figbars">
        {shown.map(([k, l, dec, u = ""], i) => {
          const m = s.m[k], c = D.county[k] ?? undefined, max = scale(k, u, m.v, c);
          const g = groupOf(k), prev = i ? groupOf(shown[i - 1][0]) : null;
          return (
            <div key={k} className="figbar">
              {g && g !== prev && <span className={"figgroup" + (i ? " sep" : "")}><i style={{ background: INK[g] }} />{g}</span>}
              <span className="small" style={{ color: "var(--ink)" }}>{g ? l.replace(/, year [69]$/, "") : l}{k === "ptr" ? <span className="tiny"> (shorter bar: smaller groups)</span> : null}</span>
              <span className={"hbar" + (m.v == null ? " hatch" : "")} role="img" aria-label={`${l}: ${m.v == null ? "not published" : fmt(m.v, dec) + u}${c != null ? `, county ${fmt(c, dec)}${u}` : ""}`}>
                {m.v != null && <b style={{ width: Math.min(100, (m.v / max) * 100) + "%", background: g ? INK[g] : "#6E93F0" }} />}
                {c != null && <i style={{ left: Math.min(100, (c / max) * 100) + "%" }} />}
                <em>{m.v == null ? (m.st === "few" ? "Too few pupils" : "Not reported") : fmt(m.v, dec) + u}</em>
              </span>
              {c != null && <span className="tiny">county {fmt(c, dec)}{u}</span>}
            </div>);
        })}
      </div>
    </div>
  );
}

function SalsaChart({ s, pers }: { s: S; pers: string[] }) {
  const a = pers.map(p => s.h.salsa_act[p]), e = pers.map(p => s.h.salsa_exp[p]);
  let lo = Math.min(...a, ...e), hi = Math.max(...a, ...e); const pad = (hi - lo) * 0.15 || 5; lo -= pad; hi += pad;
  const X = (i: number) => 50 + (i * 540) / (pers.length - 1), Y = (v: number) => 20 + (1 - (v - lo) / (hi - lo)) * 160;
  const ap = a.map((v, i) => `${X(i)},${Y(v)}`), ep = e.map((v, i) => `${X(i)},${Y(v)}`);
  const above = a.filter((v, i) => v > e[i]).length;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <span className="serif" style={{ fontSize: 22 }}>Actual vs expected, year 9</span>
      <svg viewBox="0 0 600 215" style={{ width: "100%", height: "auto" }} role="img" aria-label={`Merit value against expected, ${pers[0]} to ${pers[pers.length - 1]}: above expected in ${above} of ${pers.length} years.`}>
        {[lo + pad, (lo + hi) / 2, hi - pad].map((v, i) => <g key={i}><line x1={40} x2={590} y1={Y(v)} y2={Y(v)} stroke="#E4DCCB" /><text x={34} y={Y(v) + 3.5} textAnchor="end" fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">{fmt(v)}</text></g>)}
        <polygon points={[...ap, ...[...ep].reverse()].join(" ")} fill="#00A95C" opacity={0.16} />
        <polyline points={ep.join(" ")} fill="none" stroke="#6E6880" strokeWidth={2.5} strokeDasharray="6 5" />
        <polyline points={ap.join(" ")} fill="none" stroke="#2C56C8" strokeWidth={3.5} strokeLinejoin="round" />
        {pers.map((p, i) => (pers.length <= 6 || (pers.length - 1 - i) % 2 === 0) && <text key={p} x={X(i)} y={208} textAnchor="middle" fontSize={10} fill="#4A4658" fontFamily="JetBrains Mono, monospace">{p.slice(2, 4)}/{p.slice(7, 9) || p.slice(5, 7)}</text>)}
      </svg>
      <span className="small" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}><span style={{ color: "var(--blue)" }}>━ Merit value</span><span>╍ Expected for these pupils</span><span>Above expected in {above} of {pers.length} years</span></span>
    </div>
  );
}
