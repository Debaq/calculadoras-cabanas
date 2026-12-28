/** Datos del terreno. Se escriben solo en Mi terreno y los usa toda la app. */
import { LETRAS } from './actual';
import { graba, lee } from './util';
import { SUELOS } from './suelo';
import { SS } from './lateral';
import { zonaSismica } from './sismo';
export type Terr = 'plano' | 'cerro' | 'agua' | 'bosque';
export type Acceso = 'camion' | 'cta' | 'pie';
export const TER: Record<Terr, string> = { plano: 'Plano o casi plano', cerro: 'En pendiente', agua: 'Orilla o zona que se inunda', bosque: 'Con árboles grandes' };
export const ACC: Record<Acceso, string> = { camion: 'Entra un camión grande', cta: 'Solo camioneta o camión chico', pie: 'Se llega a pie o en lancha' };
/** `lon` y `alt` (m sobre el mar) solo están si se marcó el punto en el mapa. */
export interface Terreno { lugar: string; zona: string; lat: number; lon: number | null; alt: number | null; ter: Terr; acc: Acceso; suelo: string; qSuelo: number; viento: number; nieve: number; zsis: string; tsis: string }
export const NADA: Terreno = { lugar: '', zona: '', lat: 0, lon: null, alt: null, ter: 'plano', acc: 'camion', suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E' };
export const CARGAS = ['suelo', 'qSuelo', 'viento', 'nieve', 'zsis', 'tsis'] as const;
export type Cargas = Pick<Terreno, typeof CARGAS[number]>;
export const LIMT = { qSuelo: [0, 1000], viento: [.2, 3], nieve: [0, 8] };
const n = (v: unknown, a: number, b: number, d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, nn = (v: unknown, a: number, b: number) => typeof v == 'number' && isFinite(v) && v >= a && v <= b ? v : null, uno = <T extends object>(o: T, k: unknown): k is keyof T => typeof k == 'string' && Object.hasOwn(o, k);
export function terreno(): Terreno | null {
  const g = lee('terreno'), e = lee('elige'); if (!g || typeof g != 'object') return null;
  // antes el tipo de terreno y el acceso se preguntaban en «¿Qué casa me conviene?»
  return { lugar: String(g.lugar ?? '').slice(0, 80), zona: /^[A-I]$/.test(g.zona) ? g.zona : '', lat: n(g.lat, -66, 66, 0), lon: nn(g.lon, -180, 180), alt: nn(g.alt, -100, 7000), ter: uno(TER, g.ter) ? g.ter : uno(TER, e?.ter) ? e.ter : 'plano', acc: uno(ACC, g.acc) ? g.acc : uno(ACC, e?.acc) ? e.acc : 'camion', suelo: uno(SUELOS, g.suelo) ? g.suelo : 'nose', qSuelo: n(g.qSuelo, 0, 1000, 0), viento: n(g.viento, .2, 3, .7), nieve: n(g.nieve, 0, 8, .5), zsis: /^[123]$/.test(g.zsis) ? g.zsis : g.lugar ? zonaSismica(String(g.lugar)) : '3', tsis: uno(SS, g.tsis) ? g.tsis : 'E' };
}
/** Hay un lugar: comuna o punto en el mapa. */
export const hayLugar = (t = terreno()) => !!t && (!!t.lugar || t.lon !== null);
/** Guarda y lleva el cambio a las casas que seguían al terreno. La que tenía otro valor puesto a mano lo conserva. Devuelve cuántas casas cambiaron. */
export function ponTerreno(t: Partial<Terreno>): number {
  const a = terreno() ?? NADA, b: Terreno = { ...a, ...t }; if (!graba('terreno', b)) return 0; const ks = CARGAS.filter(k => a[k] !== b[k]); let c = 0; if (!ks.length) return 0;
  for (const [clave] of Object.values(LETRAS)) { const g = lee(clave), S = g?.S, q = S && typeof S == 'object' ? ks.filter(k => S[k] === a[k]) : []; if (q.length && graba(clave, { ...g, S: { ...S, ...Object.fromEntries(q.map(k => [k, b[k]])) } })) c++ } return c;
}
/** Nieve que obliga a reforzar, en kPa. Bajo 1 kPa los modelos ya traen la suya. */
export const nieveT = () => { const v = terreno()?.nieve ?? 0; return v >= 1 ? v : 0 };
export const distinto = (S: Cargas, t: Terreno) => CARGAS.filter(k => S[k] !== t[k]);
export const copiaCargas = <T extends Cargas>(S: T, t: Terreno | null): T => { if (t) for (const k of CARGAS) (S as Record<string, unknown>)[k] = t[k]; return S };
