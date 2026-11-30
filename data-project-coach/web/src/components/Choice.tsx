/**
 * A dropdown that looks like the rest of the site: the handwritten underlined word, and a small list of
 * tick rows (the same rows as the approach picker) instead of the browser's own grey list.
 * Arrow keys move, Enter or Space picks, Escape closes just this list.
 */
import { useEffect, useId, useRef, useState } from "react";

export interface Opt { v: string; l: string; note?: string }

export function Choice({ value, options, onChange, label, size = "sm", ink = "blue", plain = false }: {
  value: string; options: Opt[]; onChange: (v: string) => void; label: string; size?: "sm" | "lg"; ink?: "blue" | "pink"; plain?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const [right, setRight] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const cur = options.find(o => o.v === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    setHi(Math.max(0, options.findIndex(o => o.v === value)));
    if (wrap.current) setRight(wrap.current.getBoundingClientRect().left + 370 > innerWidth);
    const out = (e: PointerEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    addEventListener("pointerdown", out);
    return () => removeEventListener("pointerdown", out);
  }, [open]);
  useEffect(() => { if (open) list.current?.querySelector<HTMLElement>(`[data-i="${hi}"]`)?.scrollIntoView({ block: "nearest" }); }, [hi, open]);

  const pick = (v: string) => { onChange(v); setOpen(false); btn.current?.focus(); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setOpen(false); btn.current?.focus(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!open) { setOpen(true); return; } setHi(h => (h + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length); }
    if ((e.key === "Enter" || e.key === " ") && open) { e.preventDefault(); pick(options[hi].v); }
  };

  return (
    <span className="choice" ref={wrap} onKeyDown={key}>
      <button ref={btn} type="button" className={(plain ? "choice-plain" : "blank " + (size === "sm" ? "sm" : "")) + (ink === "pink" ? " pink" : "")} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-label={`${label}: ${cur?.l}`} onClick={() => setOpen(o => !o)}>
        {cur?.l} <span className="caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className={"picker mini" + (right ? " right" : "")} role="listbox" id={id} aria-label={label} ref={list}>
          <div className="picker-h mini-h"><b>{label}</b></div>
          {options.map((o, i) => (
            <button key={o.v} type="button" role="option" aria-selected={o.v === value} data-i={i} className={"pick-row" + (i === hi ? " hi" : "")} aria-pressed={o.v === value}
              onMouseEnter={() => setHi(i)} onClick={() => pick(o.v)}>
              <span className="tick" aria-hidden="true">{o.v === value ? "✓" : ""}</span>
              <span style={{ display: "flex", flexDirection: "column" }}><span>{o.l}</span>{o.note && <span className="small" style={{ fontSize: 13 }}>{o.note}</span>}</span>
              <span />
            </button>))}
        </div>
      )}
    </span>
  );
}
