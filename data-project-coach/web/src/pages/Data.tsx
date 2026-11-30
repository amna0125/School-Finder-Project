import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { fmt, fmtDate } from "../lib/format";
import { useApp } from "../lib/store";

/* lineage.json is written by dbt/scripts/export_lineage.py from dbt's manifest, run results and sqlglot. */
interface Col { name: string; kind: "passthrough" | "rename" | "computed" | "loaded"; expr: string | null; from: { node: string; col: string }[] }
interface Node {
  id: string; name: string; layer: string; kind: string; rows: number | null; depends_on: string[]; description: string; cols?: Col[];
  origins?: string[]; how?: string | null; fetched?: string | null;
}
interface Origin { key: string; title: string; url: string | null; note: string }
interface Lineage { generated: string; dbt_version: string; elapsed: number; nodes: Node[]; tests: { name: string; kind: string; status: string }[]; origins?: Origin[] }

const LAYERS: [string, string, string, string][] = [
  ["source", "Loaded tables", "#6E6880", "What dbt reads: tables loaded with dlt, saved files, the review tables and our lookup lists."],
  ["bronze", "Bronze", "#B8763A", "A copy of each source as it arrived, one table per source."],
  ["silver", "Silver", "#8A8398", "Cleaned and typed: one row per school, metric or answer, with clear names."],
  ["gold", "Gold (Parquet)", "#FFB511", "Shaped for the website and exported as Parquet files your browser reads."],
];
const layerOf = (n: Node) => (n.layer === "seed" ? "source" : n.layer);
const KIND: Record<Col["kind"], string> = { passthrough: "copied", rename: "renamed", computed: "calculated", loaded: "loaded" };

interface Edge { a: string; b: string; tone: 0 | 1 | 2 } // 0 faint, 1 shown, 2 the followed column
/** Curved lines between the boxes marked data-k inside a container, from the right edge of one to the left edge of the next. */
function Wires({ box, edges }: { box: RefObject<HTMLDivElement | null>; edges: Edge[] }) {
  const [paths, setPaths] = useState<{ d: string; tone: number }[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const draw = () => {
      const r = el.getBoundingClientRect();
      const at = (k: string) => { const n = el.querySelector<HTMLElement>(`[data-k="${CSS.escape(k)}"]`); if (!n) return null; const b = n.getBoundingClientRect(); return { l: b.left - r.left, r: b.right - r.left, y: b.top - r.top + b.height / 2 }; };
      const out: { d: string; tone: number }[] = [];
      for (const e of edges) {
        const a = at(e.a), b = at(e.b); if (!a || !b) continue;
        if (b.l > a.r - 2) { const dx = Math.max(16, (b.l - a.r) / 2); out.push({ d: `M${a.r} ${a.y}C${a.r + dx} ${a.y} ${b.l - dx} ${b.y} ${b.l} ${b.y}`, tone: e.tone }); }
        else { const x = Math.max(a.r, b.r), dx = 14 + Math.min(40, Math.abs(b.y - a.y) / 8); out.push({ d: `M${a.r} ${a.y}C${x + dx} ${a.y} ${x + dx} ${b.y} ${b.r} ${b.y}`, tone: e.tone }); } // same column
      }
      out.sort((p, q) => p.tone - q.tone);
      setPaths(out); setSize({ w: el.scrollWidth, h: el.scrollHeight });
    };
    draw();
    const ro = new ResizeObserver(draw); ro.observe(el);
    document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, [box, edges]);
  return (
    <svg className="wires" width={size.w} height={size.h} aria-hidden="true">
      <defs><marker id="wire-end" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#1D1B2E" /></marker></defs>
      {paths.map((p, i) => <path key={i} d={p.d} className={"t" + p.tone} markerEnd={p.tone === 2 ? "url(#wire-end)" : undefined} />)}
    </svg>
  );
}

/** Every column a column is built from, all the way back to the sources. */
function trace(byId: Map<string, Node>, id: string, col: string) {
  const seen = new Map<string, { n: Node; c: Col }>();
  const walk = (nid: string, cname: string) => {
    const key = nid + "." + cname; if (seen.has(key)) return;
    const n = byId.get(nid); if (!n) return;
    const c = n.cols?.find(x => x.name.toLowerCase() === cname.toLowerCase()) ?? { name: cname, kind: "loaded", expr: null, from: [] };
    seen.set(key, { n, c });
    c.from.forEach(f => walk(f.node, f.col));
  };
  walk(id, col);
  return [...seen.values()];
}

export function Data() {
  const { D, sql, sum } = useApp();
  const [L, setL] = useState<Lineage | null>(null);
  const [sel, setSel] = useState<string | null>("model.school_finder.school_card");
  const [pick, setPick] = useState<{ node: string; col: string } | null>(null);
  useEffect(() => { fetch(new URL("data/lineage.json", document.baseURI).href).then(r => r.json()).then(setL).catch(() => setL(null)); }, []);
  const byId = useMemo(() => new Map((L?.nodes ?? []).map(n => [n.id, n])), [L]);
  const models = useMemo(() => (L?.nodes ?? []).filter(n => n.kind === "model" && n.cols?.length), [L]);
  const selNode = sel ? byId.get(sel) : undefined;
  // The selected table and every table it is built from open up, showing the columns involved.
  const open = useMemo(() => {
    const m = new Map<string, Map<string, Col>>();
    for (const c of selNode?.cols ?? []) for (const st of trace(byId, selNode!.id, c.name)) {
      if (!m.has(st.n.id)) m.set(st.n.id, new Map());
      m.get(st.n.id)!.set(st.c.name, st.c);
    }
    return m;
  }, [byId, selNode]);
  const colsOf = (n: Node) => [...open.get(n.id)!.values()].sort((x, y) => x.name.localeCompare(y.name, "sv"));
  // A tapped column is followed back to its sources.
  const chain = useMemo(() => new Set(pick ? trace(byId, pick.node, pick.col).map(st => st.n.id + "." + st.c.name) : []), [byId, pick]);
  const nodeOf = (k: string) => k.slice(0, k.lastIndexOf("."));
  const chainNodes = new Set([...chain].map(nodeOf));
  const chainOrigins = new Set([...chainNodes].flatMap(id => byId.get(id)?.origins ?? []));
  const openOrigins = new Set([...open.keys()].flatMap(id => byId.get(id)?.origins ?? []));
  const loaded = (L?.nodes ?? []).filter(n => n.kind === "source" || n.kind === "seed");
  const origins = L?.origins ?? [];
  const linRef = useRef<HTMLDivElement>(null);
  const edges = useMemo<Edge[]>(() => [
    // Table to table (and origin to loaded table), except between two open tables, which are joined column to column.
    ...(L?.nodes ?? []).flatMap(n => [
      ...(n.origins ?? []).map(o => ({ a: "o:" + o, b: n.id, tone: (chainOrigins.has(o) && chainNodes.has(n.id) ? 2 : open.has(n.id) && !pick ? 1 : 0) as Edge["tone"] })),
      ...n.depends_on.filter(d => byId.has(d) && !(open.has(d) && open.has(n.id))).map(d => ({ a: d, b: n.id, tone: 0 as const })),
    ]),
    ...[...open].flatMap(([id, cols]) => [...cols.values()].flatMap(c => c.from.filter(f => open.get(f.node)?.has(f.col)).map(f => {
      const a = f.node + "." + f.col, b = id + "." + c.name;
      return { a, b, tone: (chain.has(a) && chain.has(b) ? 2 : pick ? 0 : 1) as Edge["tone"] };
    }))),
  ], [L, open, chain]);
  const choose = (id: string) => { setSel(s0 => (s0 === id ? null : id)); setPick(null); };
  const nModels = models.length, pass = L ? L.tests.filter(t => t.status === "pass").length : 0;
  const allCols = models.flatMap(n => n.cols ?? []), traced = allCols.filter(c => c.from.length || c.kind === "computed").length;

  return (
    <>
      <section className="wrap" style={{ paddingTop: 64, paddingBottom: 36, display: "flex", flexDirection: "column", gap: 24 }}>
        <h1 style={{ fontSize: "clamp(52px, 7vw, 88px)", maxWidth: 1000 }}>Where the numbers <em>come from</em></h1>
        <p style={{ margin: 0, fontSize: 19, lineHeight: 1.55, maxWidth: 740 }}>Public sources are loaded with dlt into DuckDB, shaped with dbt in three layers and tested, then exported as Parquet. Your browser runs DuckDB itself, so every filter and figure on this site is a SQL query you can read below.</p>
        <div className="proof" style={{ maxWidth: "none" }}>
          <div><b>{fmt(D.schools.length)}</b><span className="small">school units, Stockholm county F–9</span></div>
          <div><b>{L ? origins.length : "…"}</b><span className="small">places the data comes from</span></div>
          <div><b>{L ? nModels : "…"}</b><span className="small">dbt models in three layers</span></div>
          <div><b>{L ? `${traced}/${allCols.length}` : "…"}</b><span className="small">columns traced to their sources</span></div>
          <div><b style={{ color: "var(--green-ink)" }}>{L ? `${pass}/${L.tests.length}` : "…"}</b><span className="small">data tests passed{L ? `, build ${L.generated.slice(0, 10)}` : ""}</span></div>
        </div>
      </section>

      {L && <section className="band"><div className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <h2>Where it <em>comes from</em></h2>
        <div className="srcgrid">
          {origins.map(o => (
            <div key={o.key} className="src">
              <span className="serif" style={{ fontSize: 22, lineHeight: 1.15 }}>{o.title}</span>
              <span className="small">{o.note}</span>
              {o.url && <a href={o.url} target="_blank" rel="noreferrer" className="small">{new URL(o.url).host} ↗</a>}
              <div className="src-tables">
                {loaded.filter(n => n.origins?.includes(o.key)).map(n => (
                  <div key={n.id}><code>{n.name}</code><span className="tiny">{n.how}{n.rows != null ? `. ${fmt(n.rows)} rows` : ""}{n.fetched ? `, fetched ${fmtDate(n.fetched.slice(0, 10))}` : ""}.</span></div>))}
              </div>
            </div>))}
        </div>
      </div></section>}

      {L && <section className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <h2>How it is <em>shaped</em></h2>
        <div className="layer-notes"><div style={{ borderTop: "4px solid var(--blue)" }}><b>Where it comes from</b><span className="small">The systems and people the data comes from: Skolverket, Naturvårdsverket, school websites.</span></div>{LAYERS.map(([k, l, c, d]) => <div key={k} style={{ borderTop: `4px solid ${c}` }}><b>{l}</b><span className="small">{d}</span></div>)}</div>
        <div style={{ overflowX: "auto" }}><div className="lin" ref={linRef}>
          <Wires box={linRef} edges={edges} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="eyebrow" style={{ borderBottom: "3px solid var(--blue)", paddingBottom: 6 }}>Where it comes from</span>
            {origins.map(o => <div key={o.key} data-k={"o:" + o.key} className={"node origin" + (chainOrigins.has(o.key) || (!pick && openOrigins.has(o.key)) ? " on" : "")}><span>{o.title}</span></div>)}
          </div>
          {LAYERS.map(([k, l, c]) => (
            <div key={k} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span className="eyebrow" style={{ borderBottom: `3px solid ${c}`, paddingBottom: 6 }}>{l}</span>
              {L.nodes.filter(n => layerOf(n) === k).map(n => open.has(n.id) ? (
                <div key={n.id} className={"exp-box" + (n.id === sel ? " sel" : "")}>
                  <button data-k={n.id} type="button" className="exp-h" onClick={() => n.kind === "model" && choose(n.id)} title={n.description}><span>{n.name}</span><span>{n.rows != null ? fmt(n.rows) : ""}</span></button>
                  {colsOf(n).map(cc => { const key = n.id + "." + cc.name, on = chain.has(key), me = pick?.node === n.id && pick.col === cc.name; return (
                    <div key={cc.name}>
                      <button data-k={key} type="button" className={"ncol" + (on ? " on" : "") + (me ? " me" : "")} onClick={() => setPick(me ? null : { node: n.id, col: cc.name })} title={KIND[cc.kind] + (cc.expr ? ": " + cc.expr : "")}>
                        <span>{cc.name}</span><i className={"kd k-" + cc.kind} aria-label={KIND[cc.kind]} />
                      </button>
                      {on && cc.expr && <pre className="expr sm">{cc.expr}</pre>}
                    </div>); })}
                </div>
              ) : (
                <button key={n.id} data-k={n.id} type="button" className="node" onClick={() => choose(n.id)} disabled={n.kind !== "model"} title={n.description}>
                  <span>{n.name}</span><span style={{ color: "var(--muted)" }}>{n.rows != null ? fmt(n.rows) : ""}</span>
                </button>))}
            </div>))}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="eyebrow" style={{ borderBottom: "3px solid var(--blue)", paddingBottom: 6 }}>Your browser</span>
            <div className="node on"><span>DuckDB-WASM</span><span>SQL</span></div><div className="node on"><span>This page</span><span>React</span></div>
          </div>
        </div></div>
        <div className="lin-key small">
          <span>Tap a table to open it, and every table it is built from, column by column. Tap a column to follow it back to where it comes from.</span>
          <span><i className="kd k-passthrough" />copied</span><span><i className="kd k-rename" />renamed</span><span><i className="kd k-computed" />calculated (formula shown when followed)</span><span><i className="kd k-loaded" />loaded</span>
        </div>
      </section>}

      <section className="dark"><div className="wrap sec row">
        <div style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: 18 }}>
          <h2>How your wishes <em>become one query</em></h2>
          <ol style={{ margin: 0, paddingLeft: 22, display: "flex", flexDirection: "column", gap: 12, fontSize: 16, lineHeight: 1.55, color: "#D9D2C3" }}>
            <li>Filters keep or drop a school: area, starting year, who runs it, name.</li>
            <li>Each wish gives a verdict per school: <b style={{ color: "var(--paper)" }}>yes</b>, <b style={{ color: "var(--paper)" }}>no</b> or <b style={{ color: "var(--paper)" }}>not published</b>.</li>
            <li>A “no” on a must-have hides the school. A must-have that isn’t published keeps it, shown faded.</li>
            <li>This is the exact query that ran for your current answers ({fmt(sum.ms, 0)} ms).</li>
          </ol>
          <span style={{ fontSize: 16, color: "var(--sun)" }}>Change a wish on the map and this query changes with it.</span>
        </div>
        <pre className="sql" style={{ flex: "1.5 1 600px" }}>{sql || "-- run a search on the map first"}</pre>
      </div></section>

      <section className="wrap sec" style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 900 }}>
        <h2 style={{ fontSize: 40 }}>Tests</h2>
        {L && <span className="small">dbt {L.dbt_version}, built in {fmt(L.elapsed, 1)} s</span>}
        <div style={{ borderTop: "1.5px solid var(--ink)", maxHeight: 320, overflowY: "auto" }}>
          {L?.tests.map(t => <div key={t.name} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderBottom: "1px solid var(--rule)" }}><span className="mono" style={{ fontSize: 12.5 }}>{t.name}</span><span style={{ fontSize: 13, color: t.status === "pass" ? "var(--green-ink)" : "var(--pink-ink)", fontWeight: 600 }}>{t.status === "pass" ? "✓" : "✕"} {t.kind}</span></div>)}
        </div>
      </section>
    </>
  );
}
