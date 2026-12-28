/** Lista de precios única: un precio escrito en una calculadora sirve en todas. */
import { graba, lee } from './util';
export interface Item { id: string; nom: string; c: number; u: string; det: string; own?: boolean }
export interface Grupo { t: string; i: Item[] }
export type Viejos = Record<string, number>;
/** El nombre incluye la medida y la unidad distingue, por ejemplo, un tablero por plancha de otro por m². */
export const clave = (x: Item) => `${x.nom}|${x.u}`;
type Lista = Record<string, number>;
const K = 'precios'; let T: Lista = {};
export function relee() { const g = lee(K); T = {}; if (g && typeof g == 'object') for (const k in g) if (g[k] > 0) T[k] = +g[k] }
relee();
/** Precio común; si no hay, el que el proyecto guardó antes de existir la lista (por identificador). */
export const precio = (x: Item, viejos: Viejos): number => T[clave(x)] ?? viejos[x.id] ?? 0;
export function ponPrecio(x: Item, v: number, viejos: Viejos) { relee(); if (v > 0) T[clave(x)] = v; else { delete T[clave(x)]; delete viejos[x.id] } return graba(K, T) }
/** Sube a la lista los precios antiguos de los materiales presentes. Con `manda`, reemplazan a los que haya. */
export function adopta(mat: Grupo[], viejos: Viejos, manda = false) { let n = 0; for (const g of mat) for (const x of g.i) if (!x.own && viejos[x.id] > 0 && (manda || !(clave(x) in T))) { T[clave(x)] = viejos[x.id]; n++ } if (n) graba(K, T) }
export const todos = (): Lista => ({ ...T });
export function mezcla(p: unknown) { if (!p || typeof p != 'object') return; relee(); for (const [k, v] of Object.entries(p).slice(0, 2000)) if (k.length < 200 && k.includes('|') && typeof v == 'number' && v > 0) T[k] = v; graba(K, T) }
/** Precio de referencia. `l`: tienda donde se vio; vacío si es un cálculo propio. `f`: fecha, en día-mes-año. */
export interface Refe { p: number; l: string; f: string }
/** Todo precio de referencia es estimativo: se dice siempre, con su lugar y su fecha. */
export const origen = (r: Refe) => `Precio estimativo: ${r.l || 'cálculo propio, no de tienda'}, ${r.f}`;
