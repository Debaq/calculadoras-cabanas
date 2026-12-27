/** Modo obra: qué etapa toca, qué piezas lleva y la bitácora. Sin DOM. */
import type { Grupo } from '../comun/precios';
import type { Plan, Prog } from '../obra/calculo';
import { aDia, aISO } from '../obra/calculo';
import { CORTES, MATER } from './pasos';
export interface Nota { f: string; t: string }
/** `ok`: casillas marcadas (p0, r2…); `n`: notas; `fin`: día en que se terminó */
export interface Hoja { ok: string[]; n: Nota[]; fin?: string; /** horas trabajadas: día, personas y horas de cada una */ hr?: Jornada[] }
export interface Jornada { f: string; p: number; h: number }
export type Bitacora = Record<string, Record<string, Hoja>>;
const DIA = /^20\d\d-\d\d-\d\d$/, ID = /^\w{1,12}$/, obj = (x: any): x is Record<string, any> => !!x && typeof x == 'object' && !Array.isArray(x);
export function sana(g: any): Bitacora {
  const o: Bitacora = {}; if (!obj(g)) return o; for (const c of Object.keys(g)) if (ID.test(c) && obj(g[c])) { o[c] = {}; for (const t of Object.keys(g[c])) { const h = g[c][t]; if (!ID.test(t) || !obj(h)) continue;
    o[c][t] = { ok: Array.isArray(h.ok) ? h.ok.filter((x: unknown) => typeof x == 'string' && /^[pr]\d{1,2}$/.test(x)) : [], n: Array.isArray(h.n) ? h.n.filter((x: any) => obj(x) && typeof x.t == 'string' && DIA.test(x.f)).slice(0, 200).map((x: any) => ({ f: x.f, t: x.t.slice(0, 1000) })) : [], ...(DIA.test(h.fin) ? { fin: h.fin } : {}), ...(Array.isArray(h.hr) ? { hr: h.hr.filter((x: any) => obj(x) && DIA.test(x.f) && x.p >= 1 && x.p <= 30 && x.h > 0 && x.h <= 24).slice(0, 400).map((x: any) => ({ f: x.f, p: Math.round(+x.p), h: +x.h })) } : {}) } } } return o;
}
/** Etapas sin terminar cuyas anteriores ya están listas, en orden de calendario. */
export const listas = (P: Plan, hecho: string[]): Prog[] => P.T.filter(t => !hecho.includes(t.id) && t.dep.every(d => hecho.includes(d) || !P.T.some(x => x.id == d))).sort((a, b) => a.a - b.a);
export const faltan = (P: Plan, t: Prog, hecho: string[]) => t.dep.flatMap(d => P.T.filter(x => x.id == d && !hecho.includes(d)));
/** Día en que el hormigón de una etapa anterior se puede cargar, si todavía no llega. */
export function espera(P: Plan, t: Prog, h: Record<string, Hoja>, hoy: number): number | null { const m = Math.max(0, ...t.dep.flatMap(d => { const x = P.T.find(q => q.id == d), f = h[d]?.fin; return x?.cura && f ? [aDia(f) + x.cura] : [] })); return m > hoy ? m : null }
export const cuando = (t: Prog, hoy: number): string => hoy > t.fin ? `Atrasada ${hoy - t.fin} ${hoy - t.fin == 1 ? 'día' : 'días'} según el calendario` : hoy < t.ini ? 'Adelantada según el calendario' : t.fin == hoy ? 'Termina hoy según el calendario' : 'Dentro del calendario';
export interface Pz { nom: string; s: string; n: number; l: number; corte?: string }
/** Cortes de la etapa, juntando los iguales. */
export function cortes(id: string, pz: Pz[], nom: (s: string) => string): { t: string; n: number; c: string }[] {
  const re = CORTES[id], m = new Map<string, { t: string; n: number; c: string; l: number }>(); if (!re) return []; for (const p of pz) { if (!re.test(p.nom)) continue; const l = Math.round(p.l * 1000) / 1000, k = `${p.nom}|${p.s}|${l}|${p.corte ?? ''}`, o = m.get(k); if (o) o.n += p.n; else m.set(k, { t: `${p.nom}${nom(p.s)}`, n: p.n, c: p.corte && p.corte != 'Recto' ? p.corte : '', l }) }
  return [...m.values()].sort((a, b) => a.t.localeCompare(b.t) || b.l - a.l).map(x => ({ t: `${x.t}: ${x.l.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} m`, n: x.n, c: x.c }));
}
export const materiales = (id: string, mat: Grupo[]) => { const re = MATER[id]; return re ? mat.flatMap(g => g.i.filter(x => re.test(`${g.t}|${x.nom}`))) : [] };
export const horas = (h?: Hoja) => (h?.hr ?? []).reduce((s, x) => s + x.p * x.h, 0);
/** Etapas terminadas con horas anotadas: lo real contra lo previsto. */
export const medidas = (P: Plan, hecho: string[], b: Record<string, Hoja>) => P.T.filter(t => hecho.includes(t.id) && t.hh > 0 && horas(b[t.id]) > 0).map(t => ({ t, real: horas(b[t.id]) }));
export const ritmo = (m: { t: Prog; real: number }[]) => m.length ? m.reduce((s, x) => s + x.real, 0) / m.reduce((s, x) => s + x.t.hh, 0) : 1;
/** Horas por unidad según lo medido: las terminadas quedan con lo suyo y las que faltan cambian en la misma proporción. */
export function ajusta(P: Plan, hecho: string[], b: Record<string, Hoja>, r: Record<string, number>): Record<string, number> { const m = medidas(P, hecho, b), k = ritmo(m), o = { ...r }, n = (v: number) => Math.min(2000, Math.round(v * 1000) / 1000); for (const x of m) o[x.t.id] = n(x.real / x.t.q); for (const t of P.T) if (!hecho.includes(t.id)) o[t.id] = n(t.r * k); return o }
export { aISO };
