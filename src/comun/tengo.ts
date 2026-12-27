/** Lo que la persona ya tiene: maderas y tubos por largo, puertas, ventanas y tableros. Se usa primero y sale de la compra. Sin DOM. */
import type { Compra } from './cortes';
import type { Grupo, Item } from './precios';
import { f, suma } from './util';
export interface Palo0 { s: string; l: number; n: number }
export interface Otro { k: 'puerta' | 'ventana' | 't11' | 't18'; w: number; h: number; n: number }
export const OTRO: Record<Otro['k'], string> = { puerta: 'Puerta', ventana: 'Ventana', t11: 'Tablero estructural de 11 mm', t18: 'Tablero de piso de 18 mm' };
const nu = (v: unknown, a: number, b: number, d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
export const sanaStock = (x: unknown, vale: (s: string) => boolean): Palo0[] => (Array.isArray(x) ? x : []).filter(o => o && typeof o.s == 'string' && vale(o.s)).slice(0, 30).map(o => ({ s: o.s, l: nu(o.l, .3, 15, 3.2), n: Math.round(nu(o.n, 0, 999, 0)) }));
export const sanaOtros = (x: unknown): Otro[] => (Array.isArray(x) ? x : []).filter(o => o && typeof o.k == 'string' && Object.hasOwn(OTRO, o.k)).slice(0, 30).map(o => ({ k: o.k, w: nu(o.w, .3, 4, 1), h: nu(o.h, .3, 3, 1), n: Math.round(nu(o.n, 0, 999, 0)) }));
/** Largos sueltos por sección, del más corto al más largo. */
export function propias(st: Palo0[] = []): Record<string, number[]> { const o: Record<string, number[]> = {}; for (const x of st) (o[x.s] ??= []).push(...Array(Math.max(0, x.n | 0)).fill(x.l)); Object.values(o).forEach(a => a.sort((p, q) => p - q)); return o }
/** Aparta `n` piezas propias de al menos `l`; si no alcanzan todas, ninguna. */
export function aparta(a: number[] | undefined, l: number, n: number): boolean { if (!a) return false; const i = a.findIndex(v => v >= l - 1e-6); if (i < 0 || a.length - i < n) return false; a.splice(i, n); return true }
export const cuantas = (S: { stock: Palo0[]; otros: Otro[] }) => suma(S.stock, x => x.n) + suma(S.otros, x => x.n);
export const notaTengo = (S: { stock: Palo0[]; otros: Otro[] }) => { const n = cuantas(S); return n ? `<h3>Lo que ya tienes</h3><p class="nota">${n} ${n == 1 ? 'pieza que se descuenta' : 'piezas que se descuentan'} de la compra.</p><div class="botones"><button type="button" class="boton" data-sintengo>Dejar de descontarlas</button></div>` : '' };
/** Pasa a «Ya lo tienes» las tiras propias del plan de cortes y las aberturas y tableros que calzan. */
export function conPropias(g: Grupo[], compra: Record<string, Compra> | null, otros: Otro[] = [], nom: (s: string) => string = s => s): Grupo[] {
  const o: Item[] = [], ya = 'Ya lo tienes, no se compra';
  if (compra) for (const s in compra) { const b = compra[s].bs.filter(q => q.own); for (const l of [...new Set(b.map(q => q.cap))].sort((x, y) => x - y)) o.push({ id: `o${s}-${l}`, nom: `${nom(s)} de ${f(l, Math.abs(l * 10 - Math.round(l * 10)) > 1e-6 ? 2 : 1)} m`, c: b.filter(q => q.cap == l).length, u: 'un', det: ya, own: true }) }
  otros.forEach((x, i) => { let q = x.n; for (const r of g.flatMap(z => z.i)) { if (q <= 0) break; if (r.own || !(r.c > 0) || r.u != 'un' || !(x.k == 't11' ? /^Tablero estructural 11/ : x.k == 't18' ? /^Tablero (estructural )?de piso 18/ : new RegExp(`^${x.k}-${x.w}-${x.h}$`)).test(x.k[0] == 't' ? r.nom : r.id)) continue; const c = Math.min(q, r.c); r.c -= c; q -= c; o.push({ ...r, id: `o${i}-${r.id}`, c, det: ya, own: true }) } });
  const r = g.map(z => ({ ...z, i: z.i.filter(x => x.c > 0) })).filter(z => z.i.length); return o.length ? [...r, { t: 'Ya lo tienes', i: o }] : r;
}
