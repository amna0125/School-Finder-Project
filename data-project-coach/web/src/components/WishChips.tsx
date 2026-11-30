/**
 * The parent's wishes, shown as chips above the results. Each chip opens its own small menu right
 * where it sits (a bottom sheet on a phone), the same way the underlined words work in the letter
 * on the main page. Every change re-runs the search at once, so the map, chart and count react live.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { APRI, CATS, YL } from "../lib/constants";
import { cap, fmt } from "../lib/format";
import { useApp } from "../lib/store";
import type { Mode, Prefs } from "../lib/types";
import { typical } from "../lib/county";
import { PlaceInput } from "./PlaceInput";
import { Choice } from "./Choice";

/** How each approach reads inside "teaches with …", as in the letter. */
export const AP_WORDS = ["arts and making", "time outdoors", "a different pedagogy", "projects", "languages", "calm and support", "another profile"];
export const joinAnd = (a: string[]) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " & " + a[a.length - 1]);

type MKey = "teach" | "res" | "happy" | "green" | "near";
const MEAS: { k: MKey; t: string }[] = [
  { k: "teach", t: "Qualified teachers" }, { k: "res", t: "Strong results" }, { k: "happy", t: "Happy parents" }, { k: "green", t: "Green surroundings" }, { k: "near", t: "Close to home" },
];
const RES_WORDS: Record<Prefs["res"]["yr"], string> = { salsa: "year 9, with similar pupils", auto: "year 6, or 9 if no year 6", "6": "year 6 tests", "9": "year 9 tests" };

/** Nice to have or must have, for a wish that is on. */
function Strength({ m, set, ink, label }: { m: Mode; set: (m: Mode) => void; ink: "pink" | "blue"; label: string }) {
  return (
    <span className={"strength " + ink} role="radiogroup" aria-label={`How much ${label} matters`}>
      <button role="radio" aria-checked={m === 1} onClick={() => set(1)}>Nice to have</button>
      <button role="radio" aria-checked={m === 2} onClick={() => set(2)}>Must have</button>
    </span>
  );
}

/** A small menu anchored to its chip. Closes on Escape or a tap outside. */
function Menu({ label, onClose, anchor, children }: { label: string; onClose: () => void; anchor: HTMLElement | null; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [right, setRight] = useState(false);
  useLayoutEffect(() => { if (anchor) setRight(anchor.getBoundingClientRect().left + 460 > innerWidth); }, [anchor]);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("button, select, input")?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { onClose(); anchor?.focus(); } };
    const out = (e: PointerEvent) => { const t = e.target as Node; if (box.current && !box.current.contains(t) && !anchor?.contains(t)) onClose(); };
    addEventListener("keydown", k); addEventListener("pointerdown", out);
    return () => { removeEventListener("keydown", k); removeEventListener("pointerdown", out); };
  }, [onClose, anchor]);
  return <div className={"picker" + (right ? " right" : "")} role="dialog" aria-label={label} ref={box}>{children}</div>;
}

function MenuHead({ title, note, ink }: { title: string; note?: string; ink?: "pink" | "blue" }) {
  return <div className="picker-h"><b style={ink ? { color: ink === "pink" ? "var(--pink-ink)" : "var(--blue)" } : undefined}>{title}</b>{note && <span className="small">{note}</span>}</div>;
}
function MenuFoot({ onClose, extra }: { onClose: () => void; extra?: ReactNode }) {
  return <div className="picker-f">{extra ?? <span />}<button className="btn sm" onClick={onClose}>Done</button></div>;
}

export function WishChips({ child }: { child?: string }) {
  const { D, P, setP, F, setF, home } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const muns = useMemo(() => [...new Set(D.schools.map(s => s.mun))].sort((a, b) => a.localeCompare(b, "sv")), [D]);
  const mode = (k: keyof Prefs) => (P[k] as { m: Mode }).m;
  const setMode = (k: keyof Prefs, m: Mode) => setP(p => { (p[k] as { m: Mode }).m = m; return p; });
  const close = () => setOpen(null);
  const toggle = (k: string) => setOpen(o => (o === k ? null : k));

  const aps = APRI.map((a, i) => ({ k: a.k as keyof Prefs, i, m: mode(a.k as keyof Prefs) })).filter(x => x.m > 0);
  const meas = MEAS.filter(w => mode(w.k) > 0);
  const unpicked = MEAS.filter(w => !mode(w.k));
  const basics = [F.start !== "" && (F.start === "0" ? "Starts in förskoleklass" : "Starts in year " + YL[+F.start]), F.mun, F.org && cap(F.org) + " only", F.stay9 && "Stays to year 9", F.fritids && "Has fritidshem", F.q && `Name contains “${F.q}”`].filter(Boolean) as string[];

  const strengthWord = (ms: Mode[]) => (ms.every(m => m === 2) ? "must" : ms.some(m => m === 2) ? "some must" : "nice to have");
  const apText = aps.length ? "Teaches with " + (aps.length > 2 ? AP_WORDS[aps[0].i] + ", " + AP_WORDS[aps[1].i] + ` + ${aps.length - 2} more` : joinAnd(aps.map(x => AP_WORDS[x.i]))) : "Any way of teaching";
  const measText = (k: MKey) => k === "teach" ? `Qualified teachers, ${P.teach.min} %+` : k === "res" ? (P.res.yr === "auto" ? "Strong results" : P.res.yr === "salsa" ? "Strong results vs similar pupils" : `Strong results, year ${P.res.yr}`) : k === "happy" ? `Happy parents, ${P.happy.min} %+`
    : k === "green" ? (P.green.lvl === "greener" ? "Greener than most" : "Green, typical or more") : home ? `Within ${P.near.km} km of home` : "Close to home: set your home";

  const chip = (key: string, cls: string, content: ReactNode, aria: string) => (
    <span className="place" key={key}>
      <button ref={el => { refs.current[key] = el; }} className={"chip " + cls} aria-haspopup="dialog" aria-expanded={open === key} aria-label={aria} onClick={() => toggle(key)}>{content}</button>
      {open === key && menuFor(key)}
    </span>
  );

  function measSetting(k: MKey): ReactNode {
    if (k === "teach") return <span className="say">At least <Choice label="Share of fully qualified teachers" value={String(P.teach.min)} options={[60, 70, 75, 80, 85, 90].map(v => ({ v: String(v), l: v + " %" }))} onChange={v => setP(p => { p.teach.min = +v; return p; })} /> fully qualified</span>;
    if (k === "res") return <>
      <span className="say">Compare <Choice label="Compare results by" value={P.res.yr} options={(Object.keys(RES_WORDS) as Prefs["res"]["yr"][]).map(v => ({ v, l: RES_WORDS[v], note: v === "salsa" ? "Takes pupils’ backgrounds into account" : "Not adjusted for background" }))} onChange={v => setP(p => { p.res.yr = v as Prefs["res"]["yr"]; return p; })} /></span>
      <span className="small">{P.res.yr === "salsa" ? "Skolverket compares each school’s year 9 results with what is expected for its pupils’ backgrounds." : "Raw test results are not adjusted for background, and mostly mirror how well-off an area is."}</span>
    </>;
    if (k === "happy") return <span className="say">At least <Choice label="Share of parents satisfied" value={String(P.happy.min)} options={[70, 75, 80, 85, 90].map(v => ({ v: String(v), l: v + " %" }))} onChange={v => setP(p => { p.happy.min = +v; return p; })} /> of parents satisfied</span>;
    if (k === "green") return <span className="say"><Choice label="How green" value={P.green.lvl} options={[{ v: "typical", l: "Typical or greener" }, { v: "greener", l: "Greener than most" }]} onChange={v => setP(p => { p.green.lvl = v as Prefs["green"]["lvl"]; return p; })} /> within 300 m</span>;
    return home ? <span className="say">Within <Choice label="Distance from home" value={String(P.near.km)} options={[1, 2, 3, 5, 10, 20].map(v => ({ v: String(v), l: v + " km" }))} onChange={v => setP(p => { p.near.km = +v; return p; })} /> of {home.label}</span>
      : <span className="say">We live near <PlaceInput id="chip-home" placeholder="our area" /></span>;
  }
  const measNote = (k: MKey) => k === "teach" ? `County ${fmt(typical(D, "teachers"))} %. Skolverket.` : k === "res" ? "Skolverket national tests and SALSA." : k === "happy" ? `County ${fmt(D.svMedian)} %. Skolverket school survey.` : k === "green" ? `County ${fmt(typical(D, "green"))} % green. Naturvårdsverket land cover.` : "Straight-line distance from your home.";

  function menuFor(key: string): ReactNode {
    const anchor = refs.current[key] ?? null;
    if (key === "ap") return (
      <Menu label="How the school teaches" onClose={close} anchor={anchor}>
        <MenuHead title="How it teaches" note="From each school’s own website, checked by a person." ink="pink" />
        <button className="pick-row" aria-pressed={!aps.length} onClick={() => setP(p => { APRI.forEach(a => { p[a.k as `ap${number}`].m = 0; }); return p; })}><span className="tick" aria-hidden="true">{aps.length ? "" : "✓"}</span><span>Any way of teaching</span><span /></button>
        {APRI.map((a, i) => { const k = a.k as keyof Prefs, m = mode(k); return (
          <div key={a.k} className="wish-item pink">
            <button className="pick-row" aria-pressed={m > 0} onClick={() => setMode(k, m ? 0 : 1)} title={CATS[i][2]}>
              <span className="tick" aria-hidden="true">{m ? "✓" : ""}</span>
              <span style={{ display: "flex", flexDirection: "column" }}><span>{CATS[i][1]}</span><span className="small" style={{ fontSize: 13 }}>{CATS[i][2]}</span></span>
              <span className="small" style={{ fontSize: 12, whiteSpace: "nowrap" }}>{fmt(D.approachCounts[a.cat!] ?? 0)} schools</span>
            </button>
            {m > 0 && <div className="wish-more"><Strength m={m} set={v => setMode(k, v)} ink="pink" label={CATS[i][1]} /></div>}
          </div>); })}
        <MenuFoot onClose={close} />
      </Menu>
    );
    const w = MEAS.find(x => x.k === key);
    if (w) return (
      <Menu label={w.t} onClose={close} anchor={anchor}>
        <MenuHead title={w.t} note={measNote(w.k)} ink="blue" />
        <div className="menu-body">{measSetting(w.k)}<Strength m={mode(w.k)} set={v => setMode(w.k, v)} ink="blue" label={w.t.toLowerCase()} /></div>
        <MenuFoot onClose={close} extra={<button className="linkbtn" onClick={() => { setMode(w.k, 0); close(); }}>Remove</button>} />
      </Menu>
    );
    if (key === "add") return (
      <Menu label="Add a wish" onClose={close} anchor={anchor}>
        <MenuHead title="Add a wish" note="Measured from Skolverket figures and map data." ink="blue" />
        {unpicked.map(u => <button key={u.k} className="pick-row add" onClick={() => { setMode(u.k, 1); setOpen(u.k); }}><span className="tick" aria-hidden="true">+</span><span style={{ display: "flex", flexDirection: "column" }}><span>{u.t}</span><span className="small" style={{ fontSize: 13 }}>{measNote(u.k)}</span></span><span /></button>)}
        <MenuFoot onClose={close} />
      </Menu>
    );
    if (key === "more" || key.startsWith("more:")) return (
      <Menu label="More filters" onClose={close} anchor={anchor}>
        <MenuHead title="More filters" />
        <div className="menu-body basics">
          <span className="say">Starts in <Choice label="Starts in" value={F.start} options={[{ v: "", l: "any year" }, ...YL.map((y, i) => ({ v: String(i), l: i === 0 ? "förskoleklass" : "year " + y }))]} onChange={v => setF(f => ({ ...f, start: v }))} /></span>
          <span className="say">In <Choice label="Kommun" value={F.mun} options={[{ v: "", l: "all of Stockholm county" }, ...muns.map(m => ({ v: m, l: m }))]} onChange={v => setF(f => ({ ...f, mun: v }))} /></span>
          <span className="say">Run by <Choice label="Run by" value={F.org} options={[{ v: "", l: "anyone" }, { v: "municipal", l: "the municipality" }, { v: "independent", l: "an independent organiser" }]} onChange={v => setF(f => ({ ...f, org: v }))} /></span>
          <label className="check"><input type="checkbox" checked={F.stay9} onChange={e => setF(f => ({ ...f, stay9: e.target.checked }))} /> Can stay until year 9</label>
          <label className="check"><input type="checkbox" checked={F.fritids} onChange={e => setF(f => ({ ...f, fritids: e.target.checked }))} /> Has fritidshem</label>
          <span className="say">Name contains <input className="blank sm" type="search" placeholder="e.g. Maria" value={F.q} onChange={e => setF(f => ({ ...f, q: e.target.value }))} style={{ width: Math.max(5, F.q.length * 0.6 + 1) + "em" }} /></span>
        </div>
        <MenuFoot onClose={close} extra={basics.length ? <button className="linkbtn" onClick={() => setF(f => ({ ...f, start: "", mun: "", org: "", stay9: false, fritids: false, q: "" }))}>Clear these</button> : undefined} />
      </Menu>
    );
    return null;
  }

  return (
    <div className="wishchips" aria-label={child ? `What matters for ${child}` : "What matters"}>
      {chip("ap", !aps.length ? "ghost says" : aps.every(x => x.m === 2) ? "must says" : "nice says", <><span className="qm-s" aria-hidden="true">“</span>{apText}{aps.length > 0 && <small>{strengthWord(aps.map(x => x.m))}</small>}<span className="caret" aria-hidden="true">▾</span></>, "How the school teaches: " + apText)}
      {meas.map(w => chip(w.k, (mode(w.k) === 2 ? "must" : "nice") + " measured", <><span className="sq" aria-hidden="true" />{measText(w.k)}<small>{mode(w.k) === 2 ? "must" : "nice to have"}</small><span className="caret" aria-hidden="true">▾</span></>, "Change " + w.t))}
      {unpicked.length > 0 && chip("add", "ghost add", <>+ Add a wish</>, "Add a wish")}
      {basics.map(b => chip("more:" + b, "ghost basic", <>{b}<span className="caret" aria-hidden="true">▾</span></>, "Change " + b))}
      {chip("more", "ghost add", <>{basics.length ? "Filters" : "More filters"}<span className="caret" aria-hidden="true">▾</span></>, "More filters")}
    </div>
  );
}
