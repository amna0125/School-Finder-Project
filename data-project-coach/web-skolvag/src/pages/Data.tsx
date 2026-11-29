import { useEffect, useState } from "react";
import { fmt } from "../lib/format";
import { useApp } from "../lib/store";

interface Node { id: string; name: string; layer: string; rows: number | null; depends_on: string[] }
interface Lineage { generated: string; dbt_version: string; elapsed: number; nodes: Node[]; tests: { name: string; kind: string; status: string }[] }
const LAYERS: [string, string, string][] = [["source", "Sources", "#6E6880"], ["bronze", "Bronze", "#B8763A"], ["silver", "Silver", "#8A8398"], ["gold", "Gold · Parquet", "#FFB511"]];

export function Data() {
  const { D, sql, sum } = useApp();
  const [L, setL] = useState<Lineage | null>(null);
  useEffect(() => { fetch(new URL("data/lineage.json", document.baseURI).href).then(r => r.json()).then(setL).catch(() => setL(null)); }, []);
  const up = new Set<string>();
  if (L) { const by = new Map(L.nodes.map(n => [n.id, n])); const walk = (id: string) => { if (up.has(id)) return; up.add(id); by.get(id)?.depends_on.forEach(walk); }; const sc = L.nodes.find(n => n.name === "school_card"); if (sc) walk(sc.id); }
  const models = L ? L.nodes.filter(n => ["bronze", "silver", "gold"].includes(n.layer)).length : 0;
  const pass = L ? L.tests.filter(t => t.status === "pass").length : 0;
  return (
    <>
      <section className="wrap" style={{ paddingTop: 64, paddingBottom: 36, display: "flex", flexDirection: "column", gap: 24 }}>
        <span className="eyebrow">Data and pipeline · for the curious, and for examiners</span>
        <h1 style={{ fontSize: "clamp(56px, 7vw, 96px)", maxWidth: 1000 }}>How every number <em>gets here.</em></h1>
        <p style={{ margin: 0, fontSize: 19, lineHeight: 1.55, maxWidth: 740 }}>Public sources are loaded with dlt into DuckDB, modelled with dbt in three layers and tested, then exported as Parquet. Your browser runs DuckDB itself: every filter and figure on this site is a SQL query you can read below.</p>
        <div className="proof" style={{ maxWidth: "none" }}>
          <div><b>{fmt(D.schools.length)}</b><span className="small">school units, Stockholm county F–9</span></div>
          <div><b>{L ? models : "…"}</b><span className="small">dbt models in three layers</span></div>
          <div><b style={{ color: "var(--green-ink)" }}>{L ? `${pass}/${L.tests.length}` : "…"}</b><span className="small">data tests passed{L ? `, build ${L.generated.slice(0, 10)}` : ""}</span></div>
          <div><b style={{ color: "var(--blue)" }}>0</b><span className="small">servers: it all runs in your browser</span></div>
        </div>
      </section>

      {L && <section className="wrap" style={{ paddingBottom: 64, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 12 }}>
          <h2 style={{ fontSize: 44 }}>Lineage</h2><span className="small">Highlighted: everything that feeds <b>school_card</b>, the table the search runs on.</span>
        </div>
        <div style={{ overflowX: "auto" }}><div className="lin">
          {LAYERS.map(([k, l, c]) => (
            <div key={k} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span className="eyebrow" style={{ borderBottom: `3px solid ${c}`, paddingBottom: 6 }}>{l} →</span>
              {L.nodes.filter(n => n.layer === k).map(n => <div key={n.id} className={"node" + (n.name === "school_card" ? " hot" : up.has(n.id) ? " on" : "")}><span>{n.name}</span><span style={{ color: "var(--muted)" }}>{n.rows != null ? fmt(n.rows) : ""}</span></div>)}
            </div>))}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="eyebrow" style={{ borderBottom: "3px solid var(--blue)", paddingBottom: 6 }}>Your browser</span>
            <div className="node on"><span>DuckDB-WASM</span><span>SQL</span></div><div className="node on"><span>This page</span><span>React</span></div>
          </div>
        </div></div>
      </section>}

      <section className="dark"><div className="wrap sec row">
        <div style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: 18 }}>
          <span className="eyebrow" style={{ color: "var(--sun)" }}>How this is calculated</span>
          <h2>Your wishes, <em>as one query</em></h2>
          <ol style={{ margin: 0, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 12, fontSize: 16, lineHeight: 1.55, color: "#D9D2C3" }}>
            <li>Filters keep or drop a school: area, starting year, who runs it, name.</li>
            <li>Each wish gives a verdict per school: <b style={{ color: "var(--paper)" }}>yes</b>, <b style={{ color: "var(--paper)" }}>no</b> or <b style={{ color: "var(--paper)" }}>not published</b>.</li>
            <li>A “no” on a must-have hides the school. A must-have that isn’t published keeps it, shown faded.</li>
            <li>This is the exact query that ran for your current answers ({fmt(sum.ms, 0)} ms). It is the same query as on the first site.</li>
          </ol>
          <span className="hand" style={{ fontSize: 26, color: "var(--sun)" }}>Change a wish on the map and this changes with it.</span>
        </div>
        <pre className="sql" style={{ flex: "1.5 1 600px" }}>{sql || "-- run a search on the map first"}</pre>
      </div></section>

      <section className="wrap sec row">
        <div style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontSize: 40 }}>Tests</h2>
          {L && <span className="small">dbt {L.dbt_version} · {fmt(L.elapsed, 1)} s build</span>}
          <div style={{ borderTop: "1.5px solid var(--ink)", maxHeight: 320, overflowY: "auto" }}>
            {L?.tests.map(t => <div key={t.name} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderBottom: "1px solid var(--rule)" }}><span className="mono" style={{ fontSize: 12.5 }}>{t.name}</span><span style={{ fontSize: 13, color: t.status === "pass" ? "var(--green-ink)" : "var(--pink-ink)", fontWeight: 600 }}>{t.status === "pass" ? "✓" : "✕"} {t.kind}</span></div>)}
          </div>
        </div>
        <div style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontSize: 40 }}>What’s in it</h2>
          <div style={{ borderTop: "1.5px solid var(--ink)" }}>
            {[["School register and statistics", `Skolverket · ${D.periods.teachers}`], ["Results vs similar pupils (SALSA)", "Skolverket"], ["School survey", "Skolverket · spring 2026"],
              ["Teaching profiles", `${fmt(D.schools.reduce((n, s) => n + s.approach.length, 0))} quoted claims · school websites`], ["Everyday life and setting", "School websites + register"],
              ["Green within 300 m", "Naturvårdsverket land cover"], ["County medians", "Gold model county_medians"]].map(([k, v]) => <div key={k} className="ft" style={{ gridTemplateColumns: "1.4fr 1fr" }}><span>{k}</span><span style={{ textAlign: "right" }}>{v}</span></div>)}
          </div>
        </div>
      </section>
    </>
  );
}
