/** La calefacción elegida en Calefacción natural, para dibujarla dentro de la casa. Sin DOM. */
import { lee } from './util';
import type { V3 } from './tres';
import type { Fijo, Mueble, Rect } from './muebles';
export interface Dentro { p: Fijo[]; /** separación de los tubos del piso radiante, en metros; 0 sin piso */ losa: number }
const NADA: Dentro = { p: [], losa: 0 }, TIPOS = ['cohete', 'rusa', 'campana', 'cocina', 'masa', 'serp', 'bomba', 'geo'];
export function limpia(d: any): Dentro {
  if (!d || typeof d != 'object') return NADA; const n = (x: unknown, a: number, b: number): x is number => typeof x == 'number' && x >= a && x <= b;
  return { losa: n(d.losa, .08, .4) ? d.losa : 0, p: (Array.isArray(d.p) ? d.p : []).slice(0, 8).filter((x: any) => x && TIPOS.includes(x.s) && typeof x.n == 'string' && n(x.h, .2, 3) && Array.isArray(x.m) && x.m.length && x.m.length < 4 && x.m.every((q: any) => Array.isArray(q) && q.length == 2 && q.every(v => n(v, .1, 12)))).map((x: any): Fijo => ({ s: x.s, n: x.n.slice(0, 60), m: x.m, h: x.h })) };
}
/** Lo elegido para esta casa. `k`: letra de la calculadora. */
export function calorEn(k: string): Dentro { try { const g = lee('calor'); return g?.casa === k ? limpia(g.dentro) : NADA } catch { return NADA } }
/** Nombre corto para la planta. */
export const CORTO: Record<string, string> = { cohete: 'Estufa cohete', rusa: 'Estufa rusa', campana: 'Campana', cocina: 'Cocina a leña', masa: 'Estufa', serp: 'Agua', bomba: '', geo: 'Bomba' };
/** Con otro sistema elegido, la estufa de ejemplo sobra. El agua caliente necesita la estufa. */
export const sinEstufa = (d: Dentro) => d.losa > 0 || d.p.some(x => x.s != 'serp');
let nota: { va: string[]; no: string[]; piso: boolean } | null = null;
/** Se llama al ubicar los muebles: anota qué cupo, para decirlo bajo el dibujo. */
export function anota(d: Dentro, M: Mueble[]) { const va = d.p.filter(x => M.some(m => m.s == x.s)).map(x => x.n), no = d.p.filter(x => !M.some(m => m.s == x.s)).map(x => x.n); nota = va.length || no.length || d.losa ? { va, no, piso: d.losa > 0 } : null }
export const textoCalor = () => { if (!nota) return ''; const l = [...nota.va, ...(nota.piso ? ['Piso radiante con agua'] : [])]; return `${l.length ? `Con la calefacción que elegiste: ${l.join(', ').toLowerCase()}. ` : ''}${nota.no.length ? `No cabe con sus medidas en un lugar libre: ${nota.no.join(', ').toLowerCase()}.` : ''}`.trim() };
export const olvidaCalor = () => { nota = null };
/** Tubos del piso radiante en un rectángulo, o en un círculo de radio `r`. */
export function tubos(R: Rect, s: number, z: number, r = 0): { a: V3; b: V3 }[] {
  const o: { a: V3; b: V3 }[] = [], m = .15, n = Math.floor((R.y1 - R.y0 - 2 * m) / s + 1e-9), y0 = (R.y0 + R.y1) / 2 - n * s / 2; let ant: V3 | null = null; for (let i = 0; i <= n; i++) { const y = y0 + i * s, c = r ? Math.sqrt(Math.max(0, (r - m) ** 2 - y * y)) : 0, x0 = r ? -c : R.x0 + m, x1 = r ? c : R.x1 - m; if (x1 - x0 < .2) continue; const p: V3 = [i % 2 ? x1 : x0, y, z], q: V3 = [i % 2 ? x0 : x1, y, z]; if (ant) o.push({ a: ant, b: p }); o.push({ a: p, b: q }); ant = q } return o;
}
export const TUBO: [number, number, number] = [206, 96, 64];
