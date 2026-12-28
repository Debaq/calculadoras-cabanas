/** Lee lo guardado: casa, capas y terreno. */
import { clon, graba, lee } from '../comun/util';
import { Fuente, calorDe, conFuente, esFuente, esPropia, fuenteDe, quema } from './fuente';
import { terreno } from '../comun/terreno';
import { elClima } from '../comun/clima';
import { VENT } from '../confort/base';
import { Casa, guardadas, manual } from '../confort/casas';
import { termica } from '../confort/termica';
import type { Dentro } from '../comun/calor3d';
import type { Fijo } from '../comun/muebles';
import { entreCasas, horizonte } from '../lugar/calculo';
import { bultos, sanaCosas } from '../lugar/cosas';
import { Amb, Clima, DEF, Est, LIM, APILA, MASA, NOM, OTR, Otr, Res, Sis, TIE, anual, calcula, lena } from './calculo';
export const G = guardadas(), ENTERO = ['pers', 'frente'];
const nu = (v: unknown, [a, b]: number[], d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, doce = (a: unknown, x: number, y: number): a is number[] => Array.isArray(a) && a.length == 12 && a.every(v => typeof v == 'number' && v >= x && v <= y);
const esClima = (c: any): c is Clima => !!c && doce(c.T, -60, 50) && doce(c.H, 0, 14) && typeof c.lat == 'number' && c.ano > 1900 && c.ano < 2200;
export const casaDe = (S: Est): Casa => S.casa == 'M' ? manual(S.man[0], S.man[1], S.man[2], [3, 3, 2, 1]) : G[S.casa];
/** Dónde quedó una casa en Mi terreno: la elegida o cualquiera de las otras. */
const puestaEn = (t: any, k: string): { c: [number, number]; az: number } | undefined => t?.listo ? [t, ...(Array.isArray(t.lote) ? t.lote : [])].find(u => u?.casa == k && Array.isArray(u.c)) : undefined;
/** Rumbo del frente: Clima y confort si es la misma casa; si no, el de Mi terreno. */
export function rumboDe(k: string): number { const t = puestaEn(lee('sitio'), k), c = k in G || k == 'M' ? termica(k, k == 'M' ? manual(8, 6, 2.5, [3, 3, 2, 1]) : G[k]).frente : null; return Math.round(c ?? (typeof t?.az == 'number' ? t.az : 0)) }
/** Lo guardado, con el lugar y el clima de Mi terreno. */
export function sano(g: any): Est { const o = sano0(g), c = elClima(o.clima); o.lugar = terreno()?.lugar || o.lugar; o.clima = c && { n: c.n, lat: c.lat, ano: c.ano, T: c.T, H: c.H }; return o }
function sano0(g: any): Est {
  const o = clon(DEF); o.casa = Object.keys(G)[0] ?? 'M'; o.lugar = terreno()?.lugar ?? ''; const I = lee('instal'); if (I?.pers > 0) o.pers = Math.min(20, Math.round(I.pers)); if (!g || typeof g != 'object') { o.frente = rumboDe(o.casa); return o }
  if (g.casa == 'M' || G[g.casa]) o.casa = g.casa; o.frente = rumboDe(o.casa); for (const k in LIM) (o as any)[k] = nu(g[k], LIM[k], (o as any)[k]); for (const k of ENTERO) (o as any)[k] = Math.round((o as any)[k]); if (Array.isArray(g.man) && g.man.length == 3) o.man = g.man.map((x: unknown, i: number) => nu(x, [1.5, 40], DEF.man[i])); if (typeof g.lugar == 'string') o.lugar = g.lugar.slice(0, 80);
  if (Object.hasOwn(MASA, g.mat)) o.mat = g.mat; if (g.vid == 'simple') o.vid = 'simple'; if (g.sel == 'selec') o.sel = 'selec'; if (g.cub == 'poli') o.cub = 'poli'; if (Array.isArray(g.hace)) o.hace = [...new Set(g.hace.filter((x: unknown) => typeof x == 'string' && Object.hasOwn(NOM, x)))] as Sis[]; if (['trombe', 'agua', 'aire', 'inver', 'piso'].includes(g.sol)) o.sol = g.sol; if (['cohete', 'chica', 'rusa', 'campana', 'cocina', 'masa'].includes(g.est)) o.est = g.est;
  if (typeof g.otr == 'string' && Object.hasOwn(OTR, g.otr)) o.otr = g.otr as Otr; if (typeof g.tie == 'string' && Object.hasOwn(TIE, g.tie)) o.tie = g.tie;
  { const u = esFuente(g.fu) ? g.fu : null; if (u && (!esPropia(u) || o.hace.includes(u as Sis))) o.fu = u } if (esClima(g.clima)) o.clima = { n: String(g.clima.n ?? '').slice(0, 80), lat: g.clima.lat, ano: g.clima.ano, T: g.clima.T, H: g.clima.H }; return o;
}
/** Lo que Mi terreno dibuja: medidas del campo de tubos y de la toma de aire, y lo que va pegado al muro del sol (sistema, ancho, alto y fondo). */
export interface Tam { casa: string; cam?: [number, number]; toa?: [number, number]; muro: [string, number, number, number][] }
export function tam(S: Est, r: Res): Tam {
  const o: Tam = { casa: S.casa, muro: [] }, d = r.dim, m1 = (x: number) => Math.round(x * 10) / 10; for (const s of r.sis) { if (s == 'geo') { const a = Math.sqrt(d.geo.area * 1.5); o.cam = [m1(a), m1(d.geo.area / a)] } else if (s == 'tubos') o.toa = [1, 1]; else if (s == 'trombe') o.muro.push([s, m1(d.trombe.l), d.trombe.h, d.trombe.e + .15]); else if (s == 'agua') o.muro.push([s, m1(d.agua.l), d.agua.h, .1]); else if (s == 'aire') o.muro.push([s, m1(d.aire.w), d.aire.h, d.aire.p + .05]); else if (s == 'inver') o.muro.push([s, m1(d.inver.l), d.inver.h0, d.inver.p]) } return o;
}
/** Lo que va adentro de la casa, con las medidas calculadas, para el 3D y la planta de su calculadora. */
export function dentro(S: Est, r: Res): Dentro {
  const d = r.dim, p: Fijo[] = [], q = (s: Sis, m: [number, number][], h: number) => { if (r.sis.includes(s)) p.push({ s, n: NOM[s], h: +h.toFixed(2), m: m.map(x => x.map(v => +v.toFixed(2)) as [number, number]) }) };
  q('cohete', [[d.cohete.largo, d.cohete.fondo], [d.cohete.largo / 2, 2 * d.cohete.fondo]], .95); q('rusa', [[d.rusa.l, d.rusa.an], [d.rusa.an, d.rusa.l]], d.rusa.h); q('campana', [[d.campana.w, d.campana.p]], d.campana.h); q('cocina', [[Math.max(.95, d.cocina.l), .98]], d.cocina.h); q('masa', [[Math.max(.7, d.masa.l), .85]], d.masa.h);
  { const x = Math.sqrt(d.serp.est / 1000 / (Math.PI / 4 * 1.5)) + .1; q('serp', [[x, x]], 1.6) } q('bomba', [[.85, .22]], 2.15); q('geo', [[.6, .65]], 1.8); return { p, losa: r.sis.includes('losa') ? d.losa.s : 0 };
}
/** Tareas para el calendario: cantidad de cada sistema elegido. */
export function obraCalor(k: string): { casa: string; ca: Partial<Record<Sis, number>> } | null {
  const g = calorDe(k); if (!g) return null; const S = sano(g); if (S.casa != k) return null; if (!S.hace.length) return null; const r = calcula(S, ambiente(S)), d = r.dim, ca: Partial<Record<Sis, number>> = {}, t = (k: number) => k / 1000;
  const q: Record<Sis, number> = { trombe: S.a, agua: d.agua.n, aire: S.a, inver: d.inver.piso, piso: S.ap, cohete: t(d.cohete.kg), chica: 1, rusa: t(d.rusa.kg), campana: t(d.campana.kg), cocina: t(d.cocina.kg), masa: t(d.masa.kg), tubos: S.tl, serp: 1, losa: d.losa.area, bomba: 1, geo: d.geo.area }; for (const s of r.sis) ca[s] = Math.round(q[s] * 10) / 10; return { casa: S.casa, ca };
}
/** Sombra de los cerros, si la casa está puesta en Mi terreno. */
export function sombra(k: string): ((az: number) => number) | undefined { const t = lee('sitio'), u = puestaEn(t, k); if (!u || !t.malla?.z || !Array.isArray(t.lejos)) return undefined; try { const h = entreCasas(horizonte(t.malla, t.lejos, t.des, u.c, t.arb ?? 0), t.malla, u.c, bultos(sanaCosas(t.cosas))); return Number.isFinite(h(0)) ? h : undefined } catch { return undefined } }
export function ambiente(S: Est, K = casaDe(S)): Amb { const t = termica(S.casa, K); return { K, H: t.H, Umuro: t.U.muro.U, Uven: VENT[t.ven].U, gven: VENT[t.ven].g, Te: t.Te, lat: S.clima?.lat ?? t.lat, tapa: sombra(S.casa) } }
/** Todo lo que se guarda de una casa. */
export function paquete(S: Est) { const R = calcula(S, ambiente(S)); return { ...S, tam: tam(S, R), dentro: dentro(S, R) } }
/** Parte con los datos de una casa: los suyos, o los de partida con el clima ya bajado. */
export function deCasa(k: string, g: any = lee('calor'), man?: number[]): Est {
  const x = calorDe(k, g), S = sano(x ?? { casa: k, clima: g?.clima, lugar: g?.lugar, tie: g?.tie, Ti: g?.Ti, man }); S.fu ??= fuenteDe(k, g) ?? undefined; if (!x) S.frente = rumboDe(k); return S;
}
/** Calor que falta al año en una casa, kWh. Es el mismo balance que muestra Calefacción, con su clima y sus sistemas. */
export function faltaDe(k: string, K: Casa): number { const S = deCasa(k); S.casa = k; return anual(calcula(S, ambiente(S, K)).bS) }
/** Leña apilada al año, m³; nada si no se ha decidido con qué calentar. */
export function lenaDe(k: string, K: Casa): number | null { const f = fuenteDe(k); return !f ? null : quema(f) ? lena(faltaDe(k, K)) / APILA : 0 }
/** Las casas que no se están mirando. */
export const otras = (g: any, k: string): Record<string, any> => { const o: Record<string, any> = {}; if (g?.por && typeof g.por == 'object' && !Array.isArray(g.por)) for (const c of Object.keys(g.por).slice(0, 40)) if (c != k && g.por[c] && typeof g.por[c] == 'object') o[c] = g.por[c]; if (typeof g?.casa == 'string' && g.casa && g.casa != k) { const { por: _, clima: _c, lugar: _l, ...x } = g; o[g.casa] = x } return o };
/** Decide la fuente desde otra página, sin cambiar la casa que se mira en Calefacción. */
export function decide(k: string, f: Fuente) {
  const g = lee('calor'), S = deCasa(k, g); if (S.casa != k) return; S.hace = conFuente(S.hace, S.fu, f); S.fu = f; const p = paquete(S);
  if (!g?.casa || g.casa == k) graba('calor', { ...p, por: otras(g, k) }); else { const { clima: _, lugar: _l, ...x } = p; graba('calor', { ...g, por: { ...g.por, [k]: x } }) }
}
