import { useEffect, useState } from "react";
import { loadData } from "./lib/db";
import { AppProvider, useApp } from "./lib/store";
import type { Data } from "./lib/types";
import { TopBar, useRoute } from "./components/ui";
import { Home } from "./pages/Home";
import { Find } from "./pages/Find";
import { School } from "./pages/School";
import { Compare } from "./pages/Compare";
import { Method } from "./pages/Method";
import { Data as DataPage } from "./pages/Data";
import { CMP_INK } from "./components/RisoMap";

export default function App() {
  const [D, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { loadData().then(setD).catch(e => { console.error(e); setErr(String(e?.message || e)); }); }, []);
  if (D) return <AppProvider D={D}><Shell /></AppProvider>;
  return (
    <>
      <TopBar view="home" n={0} />
      <div className="loading">
        {err ? <><h2>The school data didn’t load</h2><p>{err}</p><p className="small">The Parquet files should be in <code>public/data</code>.</p></>
          : <><span className="hand" style={{ fontSize: 34 }}>Opening the field guide…</span><span className="small">Starting DuckDB in your browser and reading all the schools.</span></>}
      </div>
    </>
  );
}

function Shell() {
  const r = useRoute();
  const { D, cmp, toastMsg } = useApp();
  const school = r.view === "school" ? D.byId.get(r.id!) : undefined;
  const view = r.view === "school" && !school ? "find" : r.view;
  useEffect(() => {
    document.title = school ? `${school.name} | Skolväg` : view === "find" ? "Schools near you | Skolväg" : view === "compare" ? "Compare | Skolväg" : view === "method" ? "How we check | Skolväg" : view === "data" ? "Data | Skolväg" : "Skolväg: schools in Stockholm county";
    if (view !== "find") scrollTo(0, 0);
  }, [view, school]);
  return (
    <>
      <TopBar view={view} n={cmp.length} />
      <main>
        {view === "home" && <Home />}
        {view === "find" && <Find />}
        {view === "school" && school && <School key={school.id} s={school} />}
        {view === "compare" && <Compare />}
        {view === "method" && <Method />}
        {view === "data" && <DataPage />}
      </main>
      {cmp.length > 0 && view !== "compare" && (
        <a href="#compare" style={{ position: "fixed", right: 20, bottom: 20, zIndex: 40, background: "var(--ink)", color: "var(--paper)", textDecoration: "none", padding: "12px 18px", display: "flex", gap: 10, alignItems: "center", boxShadow: "4px 4px 0 var(--pink)", fontWeight: 600 }}>
          <span style={{ display: "flex", gap: 4 }}>{cmp.map((id, i) => <i key={id} style={{ width: 12, height: 12, borderRadius: "50%", background: CMP_INK[i], display: "inline-block" }} />)}</span>
          {cmp.length === 1 ? "1 saved. Save one more to compare" : `Compare ${cmp.length} saved schools`}
        </a>
      )}
      {toastMsg && <div role="status" style={{ position: "fixed", left: "50%", bottom: 80, transform: "translateX(-50%)", zIndex: 60, background: "var(--card)", border: "1.5px solid var(--ink)", padding: "10px 16px", boxShadow: "4px 4px 0 var(--sun)" }}>{toastMsg}</div>}
    </>
  );
}
