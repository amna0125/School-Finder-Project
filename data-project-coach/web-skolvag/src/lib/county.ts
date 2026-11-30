/**
 * Plain-language comparison with the rest of Stockholm county.
 * Every figure is read from the same Data object the first site uses (loadData in db.ts);
 * this file only adds where a school sits among all schools with that figure.
 */
import { fmt } from "./format";
import type { Data, School } from "./types";

export type Tone = "lo" | "blo" | "mid" | "hi" | "warn";
export interface Place { p: number; words: string; tone: Tone }

type Getter = (s: School) => number | null | undefined;
export const GET: Record<string, Getter> = {
  salsa: s => s.salsa?.r3,
  green: s => s.set.greenPct,
  "sv:parents:sat": s => s.sv?.parents?.sat?.pos,
};
export const getVal = (s: School, key: string): number | null => {
  const g = GET[key] ?? GET[key.replace(/^sv:(\w+):(\w+)$/, "sv:$1:$2")];
  if (g) return g(s) ?? null;
  const sv = key.match(/^sv:(parents|ak5|ak8):(sat|safe|sup|insp|calm)$/);
  if (sv) return s.sv?.[sv[1] as "parents"]?.[sv[2] as "sat"]?.pos ?? null;
  return s.m[key]?.v ?? null;
};

const cache = new WeakMap<Data, Map<string, number[]>>();
/** All non-missing values of one figure across the county, sorted low to high. */
export function values(D: Data, key: string): number[] {
  let c = cache.get(D); if (!c) { c = new Map(); cache.set(D, c); }
  let v = c.get(key);
  if (!v) { v = D.schools.map(s => getVal(s, key)).filter((x): x is number => x != null && isFinite(x)).sort((a, b) => a - b); c.set(key, v); }
  return v;
}
/** Where a school sits among the other schools, 0 to 100: the share with a lower value, counting ties as half.
 *  Ties matter for survey shares, where many schools report the same figure (often 100 %). */
export function pctRank(D: Data, key: string, v: number): number {
  const a = values(D, key); if (a.length < 2) return 50;
  const first = (pred: (x: number) => boolean) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pred(a[m])) lo = m + 1; else hi = m; } return lo; };
  const below = first(x => x < v), atOrBelow = first(x => x <= v);
  const tiedOthers = Math.max(0, atOrBelow - below - 1);
  return Math.round((100 * (below + tiedOthers / 2)) / (a.length - 1));
}
const med = (a: number[]) => (a.length ? (a.length % 2 ? a[a.length >> 1] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : NaN);
/** The county's typical value. Uses the published county medians where the first site does. */
export function typical(D: Data, key: string): number {
  if (key === "sv:parents:sat") return D.svMedian;
  if (D.county[key] != null) return D.county[key];
  return med(values(D, key));
}

export function wordsFor(p: number, kind: "normal" | "groups" = "normal"): { words: string; tone: Tone } {
  if (kind === "groups") return p > 80 ? { words: "larger groups than most", tone: "warn" } : p > 60 ? { words: "a bit larger than typical", tone: "warn" }
    : p >= 40 ? { words: "about typical", tone: "mid" } : p >= 20 ? { words: "a bit smaller than typical", tone: "hi" } : { words: "smaller groups than most", tone: "hi" };
  return p < 20 ? { words: "lower than most", tone: "lo" } : p < 40 ? { words: "a bit below typical", tone: "blo" }
    : p <= 60 ? { words: "about typical", tone: "mid" } : p <= 80 ? { words: "a bit above typical", tone: "hi" } : { words: "higher than most", tone: "hi" };
}
export function place(D: Data, s: School, key: string): Place | null {
  const v = getVal(s, key); if (v == null) return null;
  if (key === "salsa" && s.salsa) { const p = Math.round(s.salsa.pctBelow); return { p, ...wordsFor(p) }; }
  const p = pctRank(D, key, v);
  if (key === "green" && s.set.green) {
    const g = s.set.green; return { p, words: g, tone: g === "greener than most" ? "hi" : g === "less green than most" ? "blo" : "mid" };
  }
  return { p, ...wordsFor(p, key === "ptr" ? "groups" : "normal") };
}

/** Figures shown with a ruler: label, source, how to print the value. */
export interface Fig { key: string; label: string; src: string; show: (v: number) => string }
export const FIGS: Record<string, Fig> = {
  teachers: { key: "teachers", label: "Fully qualified teachers", src: "Skolverket", show: v => fmt(v) + " %" },
  ptr: { key: "ptr", label: "Pupils per teacher", src: "Skolverket", show: v => fmt(v, 1) },
  salsa: { key: "salsa", label: "Year 9 vs similar pupils", src: "Skolverket SALSA, 3-year average", show: v => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v)) },
  np6: { key: "np6", label: "National tests, year 6", src: "Not adjusted for background", show: v => fmt(v, 1) },
  np9: { key: "np9", label: "National tests, year 9", src: "Not adjusted for background", show: v => fmt(v, 1) },
  pass9: { key: "pass9", label: "Passed every subject, year 9", src: "Not adjusted for background", show: v => fmt(v) + " %" },
  "sv:parents:sat": { key: "sv:parents:sat", label: "Parents satisfied", src: "Skolverket school survey", show: v => fmt(v) + " %" },
  green: { key: "green", label: "Green within 300 m", src: "Naturvårdsverket land cover", show: v => fmt(v) + " %" },
};

/** Walking and cycling time from straight-line distance (a little extra for corners). */
export type Travel = "walk" | "bike" | "dist";
export function tripText(km: number | null, t: Travel): string {
  if (km == null) return "";
  const road = km * 1.3;
  if (t === "walk") { const m = Math.max(1, Math.round((road / 5) * 60)); return m >= 60 ? `≈ ${fmt(m / 60, 1)} h walk` : `≈ ${m} min walk`; }
  if (t === "bike") return `≈ ${Math.max(1, Math.round((road / 15) * 60))} min by bike`;
  return `${fmt(km, 1)} km`;
}
export const kmToTrip = (km: number, t: Travel) => (t === "dist" ? `${fmt(km, 1)} km` : t === "walk" ? `${Math.round(((km * 1.3) / 5) * 60)} min` : `${Math.round(((km * 1.3) / 15) * 60)} min`);
