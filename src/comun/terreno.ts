/** Datos del terreno, compartidos por todas las calculadoras. */
import { graba, lee } from './util';
import { SUELOS } from './suelo';
import { SS } from './lateral';
import { zonaSismica } from './sismo';
export interface Terreno { lugar: string; zona: string; lat: number; suelo: string; qSuelo: number; viento: number; nieve: number; zsis: string; tsis: string }
export const CARGAS = ['suelo', 'qSuelo', 'viento', 'nieve', 'zsis', 'tsis'] as const;
export type Cargas = Pick<Terreno, typeof CARGAS[number]>;
export const LIMT = { qSuelo: [0, 1000], viento: [.2, 3], nieve: [0, 8] };
const n = (v: unknown, a: number, b: number, d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
export function terreno(): Terreno | null {
  const g = lee('terreno'); if (!g || typeof g != 'object') return null;
  return { lugar: String(g.lugar ?? '').slice(0, 80), zona: /^[A-I]$/.test(g.zona) ? g.zona : '', lat: n(g.lat, -66, 66, 0), suelo: g.suelo in SUELOS ? g.suelo : 'nose', qSuelo: n(g.qSuelo, 0, 1000, 0), viento: n(g.viento, .2, 3, .7), nieve: n(g.nieve, 0, 8, .5), zsis: /^[123]$/.test(g.zsis) ? g.zsis : g.lugar ? zonaSismica(String(g.lugar)) : '3', tsis: g.tsis in SS ? g.tsis : 'E' };
}
export const ponTerreno = (t: Partial<Terreno>) => graba('terreno', { ...terreno() ?? { lugar: '', zona: '', lat: 0, suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E' }, ...t });
export const distinto = (S: Cargas, t: Terreno) => CARGAS.filter(k => S[k] !== t[k]);
export const copiaCargas = <T extends Cargas>(S: T, t: Terreno | null): T => { if (t) for (const k of CARGAS) (S as Record<string, unknown>)[k] = t[k]; return S };
