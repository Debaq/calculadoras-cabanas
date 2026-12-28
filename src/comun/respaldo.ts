/** Copia única de todo lo guardado en el equipo: casas y sus versiones, terreno, clima, instalaciones, huerta, obra y precios. */
import { graba, lee } from './util';
export const CASAS: Record<string, string> = { casaA: 'Casa en A', casaC: 'Container', domo: 'Domo', cabana: 'Cabaña rectangular', tiny: 'Tiny house', arbol: 'Casa en el árbol', palafito: 'Palafito', troncos: 'Casa de troncos', yurta: 'Yurta', bodega: 'Bodega', escala: 'Escalera o terraza', muebles: 'Mueble o altillo' };
export const OTROS: Record<string, string> = { terreno: 'Mi terreno', clima: 'Clima del terreno', sitio: 'Deslinde y casas en el mapa', confort: 'Clima y confort', instal: 'Agua, luz y estufa', huerta: 'Huerta, lluvia y gallinero', calor: 'Calefacción', obra: 'Organizar la obra', bitacora: 'Notas de la obra', gastos: 'Compras de la obra', cuidado: 'Cuidar la casa', elige: 'Qué casa me conviene', tengo: 'Lo que ya tengo', precios: 'Precios' };
export const APP = 'cabanas-todo', MAX = 2e7;
export type Copia = Record<string, any>;
export const CLAVES = [...Object.keys(CASAS).flatMap(k => [k, k + '-proy']), ...Object.keys(OTROS), 'actual', 'hogar', 'pasos'];
const obj = (x: unknown): x is Record<string, any> => !!x && typeof x == 'object' && !Array.isArray(x);
/** El archivo viene de afuera: sin signos que abran etiquetas o atributos, ni claves especiales. */
function limpio(x: any, n = 0): any {
  if (typeof x == 'string') return x.slice(0, 2000).replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”'); if (typeof x == 'number' || typeof x == 'boolean' || x === null) return x; if (n > 12) return null;
  if (Array.isArray(x)) return x.map(y => limpio(y, n + 1)); const o: Record<string, any> = {}; if (obj(x)) for (const k of Object.keys(x)) if (k != '__proto__' && k.length < 80) o[limpio(k)] = limpio(x[k], n + 1); return o;
}
export function junta(): Copia { const o: Copia = {}; for (const k of CLAVES) { const v = lee(k); if (v !== null) o[k] = v } return o }
export const texto = (f: string, d = junta()) => JSON.stringify({ app: APP, v: 1, f, d });
/** Devuelve solo lo que esta aplicación conoce, o el motivo por el que no sirve. */
export function abre(t: string): { d: Copia; f: string } | string {
  let g: any; try { g = JSON.parse(t) } catch { return 'Ese archivo no es un respaldo.' } if (g?.app != APP || !obj(g.d)) return obj(g) && typeof g.app == 'string' && obj(g.S) ? 'Esa copia es de una sola casa. Cárgala en Proyectos, dentro de su calculadora.' : 'Ese archivo no es un respaldo.';
  if (g.v > 1) return 'Ese respaldo es de una versión más nueva. Actualiza la app y prueba otra vez.'; const d: Copia = {};
  for (const k of CLAVES) { const v = g.d[k]; if (k == 'precios') { if (obj(v)) d[k] = Object.fromEntries(Object.entries(v).filter(([n, p]) => n != '__proto__' && n.length < 200 && typeof p == 'number' && p > 0).slice(0, 2000)) } else if (k.endsWith('-proy')) { if (Array.isArray(v)) d[k] = limpio(v.filter(p => obj(p) && obj(p.S) && /^\w{1,20}$/.test(String(p.id)))) } else if (obj(v) && (!(k in CASAS) || obj(v.S))) d[k] = limpio(v) }
  return Object.keys(d).length ? { d, f: /^\d{4}-\d\d-\d\d$/.test(g.f) ? g.f : '' } : 'El respaldo está vacío.';
}
/** Lo del archivo manda. Las versiones guardadas y los precios que solo están en el equipo se conservan. */
export function funde(hay: Copia, d: Copia): Copia {
  const o: Copia = { ...d }; for (const k in d) if (k.endsWith('-proy') && Array.isArray(hay[k])) { const ids = new Set(d[k].map((p: any) => p.id)); o[k] = [...d[k], ...hay[k].filter((p: any) => !ids.has(p?.id))] } else if (k == 'precios' && obj(hay[k])) o[k] = { ...hay[k], ...d[k] }; return o;
}
/** Escribe todo o nada. */
export function escribe(d: Copia, borra: string[] = []): boolean {
  const antes = junta(); for (const k of borra) localStorage.removeItem(k); if (Object.entries(d).every(([k, v]) => graba(k, v))) return true;
  for (const k of CLAVES) localStorage.removeItem(k); for (const k in antes) graba(k, antes[k]); return false;
}
export function cuenta(d: Copia): string[] { return [...Object.keys(CASAS).flatMap(k => { const n = d[k + '-proy']?.length ?? 0; return d[k] || n ? [`${CASAS[k]}${d[k]?.S?.nombre ? `: ${d[k].S.nombre}` : ''}${n ? ` (${n} ${n == 1 ? 'versión guardada' : 'versiones guardadas'})` : ''}`] : [] }), ...Object.keys(OTROS).filter(k => d[k]).map(k => k == 'precios' ? `${Object.keys(d[k]).length} ${Object.keys(d[k]).length == 1 ? 'precio' : 'precios'}` : OTROS[k])] }
