/** Lee lo guardado: casa, capas y terreno. */
import { clon, lee } from '../comun/util';
import { terreno } from '../comun/terreno';
import { VENT } from '../confort/base';
import { Casa, guardadas, manual } from '../confort/casas';
import { termica } from '../confort/termica';
import { horizonte } from '../lugar/calculo';
import { Amb, Clima, DEF, Est, LIM, MASA, NOM, Sis } from './calculo';
export const G = guardadas(), ENTERO = ['pers', 'frente'];
const nu = (v: unknown, [a, b]: number[], d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, doce = (a: unknown, x: number, y: number): a is number[] => Array.isArray(a) && a.length == 12 && a.every(v => typeof v == 'number' && v >= x && v <= y);
const esClima = (c: any): c is Clima => !!c && doce(c.T, -60, 50) && doce(c.H, 0, 14) && typeof c.lat == 'number' && c.ano > 1900 && c.ano < 2200;
export const casaDe = (S: Est): Casa => S.casa == 'M' ? manual(S.man[0], S.man[1], S.man[2], [3, 3, 2, 1]) : G[S.casa];
/** Rumbo del frente: Clima y confort si es la misma casa; si no, el de Mi terreno. */
export function rumboDe(k: string): number { const t = lee('sitio'), c = k in G || k == 'M' ? termica(k, k == 'M' ? manual(8, 6, 2.5, [3, 3, 2, 1]) : G[k]).frente : null; return Math.round(c ?? (t?.listo && t.c && t.casa == k && typeof t.az == 'number' ? t.az : 0)) }
export function sano(g: any): Est {
  const o = clon(DEF); o.casa = Object.keys(G)[0] ?? 'M'; o.lugar = terreno()?.lugar ?? ''; const I = lee('instal'); if (I?.pers > 0) o.pers = Math.min(20, Math.round(I.pers)); if (!g || typeof g != 'object') { o.frente = rumboDe(o.casa); return o }
  if (g.casa == 'M' || G[g.casa]) o.casa = g.casa; o.frente = rumboDe(o.casa); for (const k in LIM) (o as any)[k] = nu(g[k], LIM[k], (o as any)[k]); for (const k of ENTERO) (o as any)[k] = Math.round((o as any)[k]); if (Array.isArray(g.man) && g.man.length == 3) o.man = g.man.map((x: unknown, i: number) => nu(x, [1.5, 40], DEF.man[i])); if (typeof g.lugar == 'string') o.lugar = g.lugar.slice(0, 80);
  if (Object.hasOwn(MASA, g.mat)) o.mat = g.mat; if (g.vid == 'simple') o.vid = 'simple'; if (g.sel == 'selec') o.sel = 'selec'; if (g.cub == 'poli') o.cub = 'poli'; if (Array.isArray(g.hace)) o.hace = [...new Set(g.hace.filter((x: unknown) => typeof x == 'string' && Object.hasOwn(NOM, x)))] as Sis[]; if (['trombe', 'agua', 'aire', 'inver', 'piso'].includes(g.sol)) o.sol = g.sol; if (['cohete', 'chica', 'rusa', 'campana', 'cocina', 'masa'].includes(g.est)) o.est = g.est;
  if (esClima(g.clima)) o.clima = { n: String(g.clima.n ?? '').slice(0, 80), lat: g.clima.lat, ano: g.clima.ano, T: g.clima.T, H: g.clima.H }; return o;
}
/** Sombra de los cerros, si la casa está puesta en Mi terreno. */
export function sombra(k: string): ((az: number) => number) | undefined { const t = lee('sitio'); if (!t?.listo || t.casa != k || !t.malla?.z || !Array.isArray(t.c) || !Array.isArray(t.lejos)) return undefined; try { const h = horizonte(t.malla, t.lejos, t.des, t.c, t.arb ?? 0); return Number.isFinite(h(0)) ? h : undefined } catch { return undefined } }
export function ambiente(S: Est): Amb { const K = casaDe(S), t = termica(S.casa, K); return { K, H: t.H, Umuro: t.U.muro.U, Uven: VENT[t.ven].U, gven: VENT[t.ven].g, Te: t.Te, lat: S.clima?.lat ?? t.lat, tapa: sombra(S.casa) } }
