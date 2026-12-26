/** Compras de la obra contra el presupuesto: cuánto va, cuánto falta y en cuánto terminaría. Sin DOM. */
import { Grupo, Item, clave } from '../comun/precios';
import { Costos, EXTRAS, costos } from '../comun/presupuesto';
import { suma } from '../comun/util';
/** `k`: material (`nombre|unidad`), otro costo (`c:mo`) o vacío; `m`: total pagado; `c`: cantidad; `d`: dónde; `e`: etapa; `z`: con esto alcanza */
export interface Gasto { id: string; f: string; k: string; t: string; m: number; c?: number; d?: string; e?: string; z?: boolean }
export type Gastos = Record<string, Gasto[]>;
export interface Partida { k: string; t: string; g: string; u: string; /** cantidad y precio del presupuesto */ c: number; p: number; ref: boolean; plan: number; q: number; va: number; falta: number; fin: boolean }
const DIA = /^20\d\d-\d\d-\d\d$/, obj = (x: any): x is Record<string, any> => !!x && typeof x == 'object' && !Array.isArray(x), pos = (x: unknown): x is number => typeof x == 'number' && isFinite(x) && x > 0;
export function sana(g: any): Gastos {
  const o: Gastos = {}; if (!obj(g)) return o; for (const c of Object.keys(g)) { if (!/^\w{1,12}$/.test(c) || c == '__proto__' || !Array.isArray(g[c])) continue; const v = new Set<string>();
    o[c] = g[c].filter((x: any) => obj(x) && /^\w{1,20}$/.test(x.id) && !v.has(x.id) && v.add(x.id) && DIA.test(x.f) && pos(x.m) && typeof x.t == 'string').slice(0, 3000).map((x: any) => ({ id: x.id, f: x.f, k: typeof x.k == 'string' ? x.k.slice(0, 200) : '', t: x.t.slice(0, 200), m: Math.min(x.m, 1e12), ...(pos(x.c) ? { c: Math.min(x.c, 1e9) } : {}), ...(typeof x.d == 'string' && x.d ? { d: x.d.slice(0, 80) } : {}), ...(/^\w{1,12}$/.test(x.e) ? { e: x.e } : {}), ...(x.z === true ? { z: true } : {}) })) } return o;
}
export interface Cuenta { l: Partida[]; /** compras fuera de la lista */ otras: Gasto[]; total: number; imp: number; va: number; falta: number; termina: number; /** materiales con precio de referencia y sin precio */ ref: number; sin: number }
/** `propio`: precio que escribió la persona; `refe`: el de referencia, si no hay otro. */
export function cuenta(mat: Grupo[], area: number, B: Costos, G: Gasto[], propio: (x: Item) => number, refe: (x: Item) => number): Cuenta {
  const pr = (x: Item) => propio(x) || refe(x), T = costos(mat, area, B, pr), m = new Map<string, Partida>();
  for (const g of mat) for (const x of g.i) { if (x.own || !(x.c > 0)) continue; const k = clave(x), a = m.get(k), p = pr(x); if (a) { a.c += x.c; a.plan += x.c * p } else m.set(k, { k, t: x.nom, g: g.t, u: x.u, c: x.c, p, ref: !propio(x) && p > 0, plan: x.c * p, q: 0, va: 0, falta: 0, fin: false }) }
  for (const [k, t] of EXTRAS) { const v = k == 'mo' ? T.mo : B[k]; m.set('c:' + k, { k: 'c:' + k, t, g: 'Otros costos', u: '', c: 0, p: 0, ref: false, plan: v, q: 0, va: 0, falta: 0, fin: false }) }
  const otras: Gasto[] = [], sinC = new Set<string>(); for (const x of G) { const a = m.get(x.k); if (!a) { otras.push(x); continue } a.va += x.m; if (x.c) a.q += x.c; else sinC.add(a.k); if (x.z) a.fin = true }
  // lo que falta de un material se cuenta al precio pagado; si alguna compra no dice cantidad, por diferencia de plata
  for (const a of m.values()) a.falta = a.fin ? 0 : !a.u || sinC.has(a.k) ? Math.max(0, a.plan - a.va) : Math.max(0, a.c - a.q) * (a.q ? a.va / a.q : a.p);
  const l = [...m.values()], va = suma(G, x => x.m), falta = suma(l, a => a.falta) * (1 + B.tax / 100), M = l.filter(a => a.u);
  return { l, otras, total: T.total, imp: T.imp * (1 + B.tax / 100), va, falta, termina: va + falta, ref: M.filter(a => a.ref).length, sin: M.filter(a => !a.p).length };
}
export const csv = (G: Gasto[], etapa: (id: string) => string) => { const q = (v: string) => `"${(/^[=+\-@]/.test(v) ? "'" : '') + v.replace(/"/g, '""')}"`, n = (v?: number) => v ? String(+v.toFixed(2)).replace('.', ',') : ''; return '\ufeff' + ['Fecha;Compra;Cantidad;Unidad;Pagado;Dónde;Etapa', ...[...G].sort((a, b) => a.f.localeCompare(b.f)).map(x => [x.f, q(x.t), n(x.c), q(x.c ? x.k.split('|')[1] ?? '' : ''), n(x.m), q(x.d ?? ''), q(x.e ? etapa(x.e) : '')].join(';'))].join('\r\n') };
