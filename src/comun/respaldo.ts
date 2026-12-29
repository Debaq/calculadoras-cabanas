/** Copia única de todo lo guardado en el equipo: casas y sus versiones, terreno, clima, instalaciones, huerta, obra y precios. */
import { graba, lee } from './util';
export const CASAS: Record<string, string> = { casaA: 'Casa en A', casaC: 'Container', domo: 'Domo', cabana: 'Cabaña rectangular', tiny: 'Tiny house', arbol: 'Casa en el árbol', palafito: 'Palafito', troncos: 'Casa de troncos', yurta: 'Yurta', bodega: 'Bodega', escala: 'Escalera o terraza', muebles: 'Mueble o altillo' };
export const OTROS: Record<string, string> = { terreno: 'Mi terreno', clima: 'Clima del terreno', sitio: 'Deslinde y casas en el mapa', confort: 'Clima y confort', instal: 'Agua, luz y estufa', huerta: 'Huerta, lluvia y gallinero', calor: 'Calefacción', obra: 'Organizar la obra', bitacora: 'Notas de la obra', gastos: 'Compras de la obra', cuidado: 'Cuidar la casa', elige: 'Qué casa me conviene', tengo: 'Lo que ya tengo', precios: 'Precios' };
export const APP = 'cabanas-todo', MAX = 2e7;
export type Copia = Record<string, any>;
export const CLAVES = [...Object.keys(CASAS).flatMap(k => [k, k + '-proy']), ...Object.keys(OTROS), 'actual', 'hogar', 'pasos', 'terrenos'];
/** Partes que pueden tener marcas y versiones: las claves y cada terreno. */
const esParte = (k: string) => CLAVES.includes(k) || /^t:\w{1,12}$/.test(k);
const obj = (x: unknown): x is Record<string, any> => !!x && typeof x == 'object' && !Array.isArray(x);
/** El archivo viene de afuera: sin signos que abran etiquetas o atributos, ni claves especiales. */
function limpio(x: any, n = 0): any {
  if (typeof x == 'string') return x.slice(0, 2000).replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”'); if (typeof x == 'number' || typeof x == 'boolean' || x === null) return x; if (n > 12) return null;
  if (Array.isArray(x)) return x.map(y => limpio(y, n + 1)); const o: Record<string, any> = {}; if (obj(x)) for (const k of Object.keys(x)) if (k != '__proto__' && k.length < 80) o[limpio(k)] = limpio(x[k], n + 1); return o;
}
export function junta(): Copia { const o: Copia = {}; for (const k of CLAVES) { const v = lee(k); if (v !== null) o[k] = v } return o }
/** Lo que acompaña a los datos: marcas de cada parte, cuándo cambió y versiones anteriores. Ver `versiones.ts`. */
export const APARTE = ['marcas', 'toques', 'versiones'];
export interface Marca { /** resumen del contenido */ h: string; /** revisiones por las que pasó, la última al final */ r: string[] }
export interface Version { id: string; /** parte */ p: string; n: string; /** segundos */ f: number; d: Copia }
export interface Paquete { d: Copia; m: Record<string, Marca>; t: Record<string, number>; vs: Version[] }
export const texto = (f: string, d = junta(), x: Partial<Paquete> = {}) => JSON.stringify({ app: APP, v: 1, f, d, m: x.m, t: x.t, vs: x.vs });
/** El dato de esa clave, revisado; nada si no sirve. */
function valida(k: string, v: unknown): any {
  if (k == 'precios') return obj(v) ? Object.fromEntries(Object.entries(v).filter(([n, p]) => n != '__proto__' && n.length < 200 && typeof p == 'number' && p > 0).slice(0, 2000)) : undefined;
  if (k.endsWith('-proy')) return Array.isArray(v) ? limpio(v.filter(p => obj(p) && obj(p.S) && /^\w{1,20}$/.test(String(p.id)))) : undefined;
  return obj(v) && (!(k in CASAS) || obj(v.S)) ? limpio(v) : undefined;
}
const datos = (g: any): Copia => { const d: Copia = {}; if (obj(g)) for (const k of CLAVES) { const v = Object.hasOwn(g, k) ? valida(k, g[k]) : undefined; if (v !== undefined) d[k] = v } return d };
/** Marcas, fechas y versiones que vengan bien escritas; lo demás se ignora. */
export function acompana(g: any): Omit<Paquete, 'd'> {
  const m: Paquete['m'] = {}, t: Paquete['t'] = {}, vs: Version[] = [];
  for (const [k, x] of Object.entries(obj(g?.m) ? g.m : {})) if (esParte(k) && obj(x) && Array.isArray(x.r)) m[k] = { h: String(x.h).slice(0, 20), r: x.r.filter((r: unknown) => typeof r == 'string' && /^\w{1,12}$/.test(r)).slice(-40) };
  for (const [k, s] of Object.entries(obj(g?.t) ? g.t : {})) if (esParte(k) && typeof s == 'number' && s >= 0 && s < 1e11) t[k] = Math.floor(s);
  for (const x of Array.isArray(g?.vs) ? g.vs.slice(0, 200) : []) if (obj(x) && /^\w{1,20}$/.test(String(x.id)) && esParte(String(x.p)) && typeof x.f == 'number' && x.f > 0 && x.f < 1e11) { const d = x.p.startsWith('t:') ? obj(x.d) && obj(x.d[x.p]) ? { [x.p]: limpio(x.d[x.p]) } : {} : datos(x.d); if (d[x.p] !== undefined) vs.push({ id: String(x.id), p: x.p, n: limpio(String(x.n ?? '')).slice(0, 60), f: x.f, d }) }
  return { m, t, vs };
}
/** Devuelve solo lo que esta aplicación conoce, o el motivo por el que no sirve. */
export function abre(t: string): Paquete & { f: string } | string {
  let g: any; try { g = JSON.parse(t) } catch { return 'Ese archivo no es un respaldo.' } if (g?.app != APP || !obj(g.d)) return obj(g) && typeof g.app == 'string' && obj(g.S) ? 'Esa copia es de una sola casa. Cárgala en Proyectos, dentro de su calculadora.' : 'Ese archivo no es un respaldo.';
  if (g.v > 1) return 'Ese respaldo es de una versión más nueva. Actualiza la app y prueba otra vez.'; const d = datos(g.d);
  return Object.keys(d).length ? { d, ...acompana(g), f: /^\d{4}-\d\d-\d\d$/.test(g.f) ? g.f : '' } : 'El respaldo está vacío.';
}
/** Todo lo guardado, con lo que lo acompaña. */
export const foto = (): Copia => { const o = junta(); for (const k of APARTE) { const v = lee(k); if (v !== null) o[k] = v } return o };
/** Escribe todo o nada. Lo de `APARTE` va al final: grabar un dato mueve su fecha. */
export function escribe(d: Copia, borra: string[] = []): boolean {
  const antes = foto(), pon = (o: Copia) => Object.entries(o).sort(([a], [b]) => +APARTE.includes(a) - +APARTE.includes(b)).every(([k, v]) => graba(k, v)); for (const k of borra) localStorage.removeItem(k); if (pon(d)) return true;
  for (const k of [...CLAVES, ...APARTE]) localStorage.removeItem(k); pon(antes); return false;
}
export function cuenta(d: Copia): string[] { return [...Object.keys(CASAS).flatMap(k => { const n = d[k + '-proy']?.length ?? 0; return d[k] || n ? [`${CASAS[k]}${d[k]?.S?.nombre ? `: ${d[k].S.nombre}` : ''}${n ? ` (${n} ${n == 1 ? 'versión guardada' : 'versiones guardadas'})` : ''}`] : [] }), ...Object.keys(OTROS).filter(k => d[k]).map(k => k == 'precios' ? `${Object.keys(d[k]).length} ${Object.keys(d[k]).length == 1 ? 'precio' : 'precios'}` : OTROS[k])] }
