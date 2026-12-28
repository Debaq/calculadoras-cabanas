/** La casa en que se está trabajando y el orden de las etapas. Todas las páginas parten con la misma casa. */
import { fuenteDe } from '../calor/fuente';
import { graba, lee } from './util';
/** Letra de cada construcción: dónde se guarda, su página y su nombre. */
export const LETRAS: Record<string, [string, string, string]> = { A: ['casaA', 'casa-en-A', 'Casa en A'], C: ['casaC', 'casa-container', 'Casa container'], D: ['domo', 'domo', 'Domo'], R: ['cabana', 'cabana', 'Cabaña rectangular'], T: ['tiny', 'tiny', 'Tiny house'], B: ['arbol', 'arbol', 'Casa en el árbol'], P: ['palafito', 'palafito', 'Palafito'], K: ['troncos', 'troncos', 'Casa de troncos'], Y: ['yurta', 'yurta', 'Yurta'], G: ['bodega', 'bodega', 'Bodega'], E: ['escala', 'escaleras', 'Escalera o terraza'] };
const nom = (k: string): string | null => { const [l, v] = k.split(':'), c = Object.hasOwn(LETRAS, l) ? LETRAS[l][0] : ''; if (!c) return null; if (!v) { const g = lee(c); return g?.S ? String(g.S.nombre || LETRAS[l][2]) : null } const p = lee(c + '-proy'); const x = Array.isArray(p) ? p.find((q: any) => q?.id == v) : null; return x ? String(x.n) : null };
/** Nombre de una casa guardada, o nada si ya no está. */
export const nombre = (k: string) => k == 'M' ? 'Casa con medidas a mano' : nom(k);
/** La que eligió la persona; antes de elegir, la de Organizar la obra. */
export function actual(): string | null { for (const k of [lee('actual')?.k, lee('obra')?.casa]) if (typeof k == 'string' && nombre(k)) return k; return null }
export const ponActual = (k: string) => graba('actual', { k });
/** La actual, si la página puede usarla; si no, la que tenía. */
export function sigue(k: string, hay: Record<string, unknown>): string { const a = actual(); return a && (a == 'M' || Object.hasOwn(hay, a)) ? a : k }
export const casas = () => Object.keys(LETRAS).filter(k => k != 'E' && nom(k));

export interface Paso { p: string; n: string; /** se puede saltar */ op?: true; /** no sirve para una bodega */ casa?: true }
export const ETAPAS: { n: string; l: Paso[] }[] = [
  { n: 'Elegir la casa', l: [{ p: 'elige', n: '¿Qué casa me conviene?', op: true }, { p: 'con-lo-que-hay', n: 'Construir con lo que hay', op: true }, { p: 'casa', n: 'Diseñar la casa' }] },
  { n: 'El terreno', l: [{ p: 'lugar', n: 'Mi terreno' }] },
  { n: 'Completar la casa', l: [{ p: 'confort', n: 'Clima y confort', casa: true }, { p: 'calefaccion', n: 'Calefacción', casa: true }, { p: 'instalaciones', n: 'Agua, luz y estufa', casa: true }, { p: 'escaleras', n: 'Escaleras y terrazas', op: true }, { p: 'muebles', n: 'Muebles y altillos', op: true }, { p: 'huerta', n: 'Huerta, lluvia y gallinero', op: true, casa: true }] },
  { n: 'Construir y cuidar', l: [{ p: 'obra', n: 'Organizar la obra' }, { p: 'modo-obra', n: 'Modo obra' }, { p: 'mantencion', n: 'Cuidar la casa', casa: true }] }
];
const sirve = (x: Paso, k: string | null) => !(x.casa && k == 'G');
export const etapas = (k: string | null) => ETAPAS.map(e => ({ n: e.n, l: e.l.filter(x => sirve(x, k)) }));
/** Dirección de un paso; sin casa, «Diseñar la casa» lleva a elegir una. */
export const ruta = (p: string, k: string | null) => p != 'casa' ? `./${p}.html` : k && k != 'M' && Object.hasOwn(LETRAS, k[0]) ? `./${LETRAS[k[0]][1]}.html` : './#casas';
/** El paso que viene, saltando los que se pueden omitir. */
export function siguiente(p: string, k: string | null): Paso | null { const l = ETAPAS.flatMap(e => e.l), i = l.findIndex(x => x.p == p); return i < 0 ? null : l.slice(i + 1).find(x => !x.op && sirve(x, k)) ?? null }
/** Primer paso que todavía no tiene datos de esta casa; con todos, el modo obra. */
export function pendiente(k: string): Paso {
  const con = (g: any) => !!g && (g.casa == k || !!g.por && typeof g.por == 'object' && Object.hasOwn(g.por, k)), hecho: Record<string, () => boolean> = { lugar: () => !!lee('sitio')?.listo, confort: () => con(lee('confort')), calefaccion: () => !!fuenteDe(k), instalaciones: () => con(lee('instal')), obra: () => con(lee('obra')) };
  const l = etapas(k).flatMap(e => e.l); return l.find(x => hecho[x.p] && !hecho[x.p]()) ?? l.find(x => x.p == 'modo-obra')!;
}
/** Lo que vale para toda la casa y se escribe una vez: personas que viven y rumbo del frente. */
type Hogar = { pers?: number; frente?: number };
const HOGAR: Record<keyof Hogar, [number, number]> = { pers: [1, 20], frente: [0, 359] };
export function hogar(k: string): Hogar { const g = lee('hogar'), h = g && typeof g == 'object' && Object.hasOwn(g, k) ? g[k] : null, o: Hogar = {}; for (const c of Object.keys(HOGAR) as (keyof Hogar)[]) { const v = h?.[c], [a, b] = HOGAR[c]; if (typeof v == 'number' && v >= a && v <= b) o[c] = Math.round(v) } return o }
export const ponHogar = (k: string, x: Hogar) => { const g = lee('hogar'); return graba('hogar', { ...(g && typeof g == 'object' ? g : {}), [k]: { ...hogar(k), ...x } }) };
/** Une esos campos del estado de una página con los de la casa. `trae` al abrir o cambiar de casa; `guarda` al guardar: solo pasa lo que la persona cambió. */
export function comparte(S: () => any, ...ks: (keyof Hogar)[]) {
  let casa = '', a: Hogar = {}; const foto = () => { const s = S(); casa = s.casa; a = Object.fromEntries(ks.map(k => [k, s[k]])) };
  return { trae() { const s = S(), h = hogar(s.casa); for (const k of ks) if (h[k] !== undefined) s[k] = h[k]; foto() }, guarda() { const s = S(); if (s.casa == casa) { const c = Object.fromEntries(ks.filter(k => s[k] !== a[k]).map(k => [k, s[k]])); if (Object.keys(c).length) ponHogar(casa, c) } foto() } };
}
