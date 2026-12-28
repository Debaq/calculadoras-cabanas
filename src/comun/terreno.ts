/** Datos del terreno. Se escriben solo en Mi terreno y los usa toda la app. */
import { LETRAS } from './actual';
import { graba, lee } from './util';
import { SUELOS } from './suelo';
import { SS } from './lateral';
import { zonaSismica } from './sismo';
/** De dónde sale la pendiente: el mapa en el punto marcado o bajo la casa, las alturas medidas en las esquinas, o escrita. Vacío: dato antiguo, sin medir. */
export type OrigenP = '' | 'punto' | 'centro' | 'casa' | 'medida' | 'mano';
export type Arboles = 'no' | 'borde' | 'todo';
export type Acceso = 'camion' | 'cta' | 'pie';
export const ARB: Record<Arboles, string> = { no: 'No hay', borde: 'Solo en el deslinde', todo: 'También donde quiero construir' };
export const ORIP: Record<OrigenP, string> = { '': 'Aproximada, sin medir.', punto: 'Según el mapa, en 80 m alrededor del punto marcado. Puede errar hasta unos 9 puntos: si la conoces, corrígela. Con el deslinde cerrado se mide donde va la casa.', centro: 'Según el mapa, en 80 m alrededor del centro del terreno. Puede errar hasta unos 9 puntos: si la conoces, corrígela.', casa: 'Según el mapa, en 80 m alrededor de la casa. Puede errar hasta unos 9 puntos: si la conoces, corrígela.', medida: 'Según las alturas que mediste en las esquinas de la casa.', mano: 'Escrita por ti. Bórrala para volver a la del mapa.' };
export const ACC: Record<Acceso, string> = { camion: 'Entra un camión grande', cta: 'Solo camioneta o camión chico', pie: 'Se llega a pie o en lancha' };
/** `lon` y `alt` (m sobre el mar) solo están si se marcó el punto en el mapa. */
export interface Terreno { lugar: string; zona: string; lat: number; lon: number | null; alt: number | null; /** pendiente en %, y hacia qué rumbo baja */ pend: number | null; baja: number | null; pd: OrigenP; arboles: Arboles; /** alto en m, 0 si no se sabe */ alto: number; /** orilla o se inunda */ agua: boolean; otras: string; acc: Acceso; suelo: string; qSuelo: number; viento: number; nieve: number; zsis: string; tsis: string }
export const NADA: Terreno = { lugar: '', zona: '', lat: 0, lon: null, alt: null, pend: null, baja: null, pd: '', arboles: 'no', alto: 0, agua: false, otras: '', acc: 'camion', suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E' };
export const CARGAS = ['suelo', 'qSuelo', 'viento', 'nieve', 'zsis', 'tsis'] as const;
export type Cargas = Pick<Terreno, typeof CARGAS[number]>;
export const LIMT = { qSuelo: [0, 1000], viento: [.2, 3], nieve: [0, 8], pend: [0, 200], alto: [0, 50] };
const n = (v: unknown, a: number, b: number, d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, nn = (v: unknown, a: number, b: number) => typeof v == 'number' && isFinite(v) && v >= a && v <= b ? v : null, uno = <T extends object>(o: T, k: unknown): k is keyof T => typeof k == 'string' && Object.hasOwn(o, k);
export function terreno(): Terreno | null {
  const g = lee('terreno'), e = lee('elige'); if (!g || typeof g != 'object') return null;
  // antes se elegía una sola cosa (plano, cerro, agua o bosque), aquí o en «¿Qué casa me conviene?», y el alto de los árboles iba con la casa
  const ter = g.arboles === undefined ? g.ter ?? e?.ter : '', as = g.arboles === undefined ? n(lee('sitio')?.arb, 0, 50, 0) : 0, pend = g.pend === undefined ? ter == 'cerro' ? 15 : null : nn(g.pend, 0, 200);
  return { lugar: String(g.lugar ?? '').slice(0, 80), zona: /^[A-I]$/.test(g.zona) ? g.zona : '', lat: n(g.lat, -66, 66, 0), lon: nn(g.lon, -180, 180), alt: nn(g.alt, -100, 7000), pend, baja: pend === null ? null : nn(g.baja, 0, 360), pd: uno(ORIP, g.pd) ? g.pd : '', arboles: uno(ARB, g.arboles) ? g.arboles : ter == 'bosque' ? 'todo' : as > 0 ? 'borde' : 'no', alto: n(g.alto, 0, 50, as), agua: typeof g.agua == 'boolean' ? g.agua : ter == 'agua', otras: String(g.otras ?? '').slice(0, 600), acc: uno(ACC, g.acc) ? g.acc : uno(ACC, e?.acc) ? e.acc : 'camion', suelo: uno(SUELOS, g.suelo) ? g.suelo : 'nose', qSuelo: n(g.qSuelo, 0, 1000, 0), viento: n(g.viento, .2, 3, .7), nieve: n(g.nieve, 0, 8, .5), zsis: /^[123]$/.test(g.zsis) ? g.zsis : g.lugar ? zonaSismica(String(g.lugar)) : '3', tsis: uno(SS, g.tsis) ? g.tsis : 'E' };
}
/** Hay un lugar: comuna o punto en el mapa. */
export const hayLugar = (t = terreno()) => !!t && (!!t.lugar || t.lon !== null);
/** Guarda y lleva el cambio a las casas que seguían al terreno. La que tenía otro valor puesto a mano lo conserva. Devuelve cuántas casas cambiaron. */
export function ponTerreno(t: Partial<Terreno>): number {
  const a = terreno() ?? NADA, b: Terreno = { ...a, ...t }; if (!graba('terreno', b)) return 0; const ks = CARGAS.filter(k => a[k] !== b[k]); let c = 0; if (!ks.length) return 0;
  for (const [clave] of Object.values(LETRAS)) { const g = lee(clave), S = g?.S, q = S && typeof S == 'object' ? ks.filter(k => S[k] === a[k]) : []; if (q.length && graba(clave, { ...g, S: { ...S, ...Object.fromEntries(q.map(k => [k, b[k]])) } })) c++ } return c;
}
/** Desde aquí los apoyos quedan de distinto alto y se nota en la obra. */
export const CERRO = 12;
const RUM = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
export const cuesta = (p: number | null, baja: number | null = null) => p === null ? 'Pendiente sin medir' : `${p < 5 ? 'Casi plano' : p <= CERRO ? 'Pendiente suave' : p <= 30 ? 'En pendiente' : 'Pendiente fuerte'}, ${Math.round(p)} %${baja === null || p < 2 ? '' : `, baja al ${RUM[Math.round(baja / 45) % 8]}`}`;
/** El terreno en una línea. */
export const describe = (t: Pick<Terreno, 'pend' | 'baja' | 'arboles' | 'agua'>) => [cuesta(t.pend, t.baja), ...(t.arboles == 'no' ? [] : [t.arboles == 'todo' ? 'Con árboles grandes' : 'Con árboles en el deslinde']), ...(t.agua ? ['Orilla o zona que se inunda'] : [])].join('. ');
/** Alto de los árboles que dan sombra desde el deslinde. */
export const altoArb = (t = terreno()) => t && t.arboles != 'no' ? t.alto : 0;
/** Nieve que obliga a reforzar, en kPa. Bajo 1 kPa los modelos ya traen la suya. */
export const nieveT = () => { const v = terreno()?.nieve ?? 0; return v >= 1 ? v : 0 };
export const distinto = (S: Cargas, t: Terreno) => CARGAS.filter(k => S[k] !== t[k]);
export const copiaCargas = <T extends Cargas>(S: T, t: Terreno | null): T => { if (t) for (const k of CARGAS) (S as Record<string, unknown>)[k] = t[k]; return S };
