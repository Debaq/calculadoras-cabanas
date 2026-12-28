/** Cantidades de cada proyecto guardado que sirven para organizar la obra. */
import { clon, lee, suma } from '../comun/util';
import * as A from '../casa-a/modelo.js';
import * as C from '../container/modelo.js';
import * as D from '../domo/modelo';
import * as E from '../escala/modelo';
import * as R from '../recta/modelo';
import * as Y from '../yurta/modelo';
import { CLAVE, Casa, casaR, guardadas } from '../confort/casas';
import { guardada } from '../huerta/datos';
import { NAT } from '../comun/natural';
import { obraCalor } from '../calor/datos';
import { fuenteDe } from '../calor/fuente';
import { CAM, DIAS, Datos, Est, Hu, LIM, aDia, aISO } from './calculo';
/** Apoyos, losa y pesos según la calculadora de cada casa. */
export function base(k: string, S0: any): Partial<Datos> {
  if (k == 'A') { const S = (A as any).completa(S0), M = (A as any).modelo(S, true); return { apoyos: M.npil, kg: M.cg.casa, kgF: M.cg.fund } }
  if (k == 'C') { const M = (C as any).modelo((C as any).completa(S0), true); return { apoyos: M.ap.length, losa: M.losa ? M.aLo : 0, kg: M.cg.casa - suma(M.mods, (m: any) => m.T.tara), kgF: M.cg.fund, cont: M.mods.length } }
  if (k == 'D') { const S = D.completa(S0), M = D.modelo(S), n = M.plat ? M.plat.pil.length : M.dado ? M.g.base.length : 0; return { apoyos: n, losa: M.losa?.area ?? 0, kg: M.casa, kgF: M.losa ? M.losa.vol * 2400 : M.pil ? M.pil.kg * n : (M.dado?.kg ?? 0) * n } }
  if (k == 'Y') { const M = Y.modelo(Y.completa(S0), true); return { apoyos: M.npil, kg: M.res.casa, kgF: M.res.fund } }
  const M = R.modelo(R.completa(S0), true); return { ...(M.aFor < M.aMuros ? { muro: M.aEst } : {}), apoyos: M.rue || M.losa ? 0 : M.arb ? M.arboles.length + M.npil : M.npil, losa: M.losa ? M.lo!.area : 0, kg: M.res.casa - (M.nat && NAT[M.nat.k].sitio ? M.nat.kg : 0), kgF: M.res.fund, ...(M.nat ? { nat: { n: M.nat.n, q: M.nat.ext, r: NAT[M.nat.k].hh, tapa: M.nat.tapa } } : {}) }; // la tierra sale del terreno: no viaja
}
export const deCasa = (k: string, c: Casa, b: Partial<Datos> = {}): Datos => { const s = (t: string) => c.sup.filter(x => x.t == t), v = suma(c.sup, x => x.vid + x.pta); return { k, n: c.n, tipo: c.tipo, ...(c.tab ? { tab: c.tab } : {}), piso: c.piso, muro: Math.max(0, suma(s('muro'), x => x.area - x.vid - x.pta)), techo: Math.max(0, suma(s('techo'), x => x.area - x.vid)), vanos: v, banos: c.banos, dorm: c.dorm, apoyos: Math.max(6, Math.ceil(c.piso / 3)), losa: 0, kg: c.piso * 180, kgF: c.piso * 90, ...b } };
export function obras(): Record<string, Datos> {
  const o: Record<string, Datos> = {}, g = guardadas(true); for (const k in g) try { const S = lee(CLAVE[k]).S; o[k] = deCasa(k, S.ant ? casaR(S, true) : g[k], base(k, S)) } catch { /* proyecto de otra versión */ }
  const s = lee('escala')?.S; if (s) try { const S = E.completa(s), M = E.modelo(S, true); o.E = { k: 'E', n: S.nombre, tipo: 'Escalera o terraza', piso: 0, muro: 0, techo: 0, vanos: 0, banos: 0, dorm: 0, apoyos: M.npil, losa: 0, kg: M.res.casa, kgF: M.res.fund, ter: M.aTer, pel: M.nC, bar: M.lBar } } catch { /* proyecto de otra versión */ }
  return o;
}
/** Cantidades de la huerta guardada y la casa a la que pertenece. */
export function huerta(): { casa: string; hu: Hu } | null {
  const g = guardada(); if (!g) return null; const { S, R } = g, hu: Hu = { llu: S.hace.llu && R.llu.A ? 1 : 0, hue: R.hue.area, inv: R.inv ? R.inv.w * R.inv.l : 0, gal: R.gal ? R.gal.w * R.gal.l : 0, mal: R.gal?.malla ?? 0, com: R.com?.n ?? 0, fru: R.nf, len: R.len?.l ?? 0 };
  return Object.values(hu).some(x => x > 0) ? { casa: S.casa, hu } : null;
}

/** Sistemas de Calefacción elegidos para una casa. */
export const calor = (k: string) => { try { return obraCalor(k) } catch { return null } };
/** Lo anotado en huerta y calefacción para esta casa. */
export function extras(S: Est, HU: ReturnType<typeof huerta>, CA: ReturnType<typeof calor>): Partial<Datos> { return { ...(S.hue && HU?.casa == S.casa ? { hu: HU.hu } : {}), ...(S.cal && CA?.casa == S.casa ? { ca: CA.ca } : {}), ...(!['lena', 'pellet', null].includes(fuenteDe(S.casa)) ? { sinEst: true as const } : {}) } }
/** Hoy, como día desde 1970, en la hora del equipo. */
export const hoy = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 };
export const DEF: Est = { casa: '', man: [8, 6, 2.5], ini: aISO(hoy() + 14), gente: 3, hora: 7, dias: 'lv', lluvia: 20, plazo: 7, valor: 0, camion: 'tres', r: {}, no: [], hecho: [], listo: [], hue: true, cal: true };
const txt = (v: unknown, m: number) => Array.isArray(v) ? v.filter(x => typeof x == 'string' && x.length < 80).slice(0, m) : [];
export function sana(g: any): Est { // los datos guardados pueden venir de otra versión
  const o = clon(DEF); if (!g || typeof g != 'object') return o; for (const k in LIM) if (typeof g[k] == 'number' && isFinite(g[k])) (o as any)[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], g[k]));
  if (g.dias in DIAS) o.dias = g.dias; if (g.camion in CAM) o.camion = g.camion; if (typeof g.casa == 'string') o.casa = g.casa; if (/^20\d\d-\d\d-\d\d$/.test(g.ini) && isFinite(aDia(g.ini))) o.ini = aISO(aDia(g.ini)); if (Array.isArray(g.man) && g.man.length == 3 && g.man.every((x: unknown) => typeof x == 'number' && x >= 1.5 && x <= 40)) o.man = g.man;
  if (g.r && typeof g.r == 'object') for (const k of Object.keys(g.r).slice(0, 60)) if (typeof g.r[k] == 'number' && g.r[k] >= 0 && g.r[k] <= 2000) o.r[k] = g.r[k]; if (g.hue === false) o.hue = false; if (g.cal === false) o.cal = false; o.no = txt(g.no, 60); o.hecho = txt(g.hecho, 60); o.listo = txt(g.listo, 200);
  if (g.por && typeof g.por == 'object') { o.por = {}; for (const k of Object.keys(g.por).slice(0, 20)) if (/^[A-Z]$/.test(k)) o.por[k] = { hecho: txt(g.por[k]?.hecho, 60), no: txt(g.por[k]?.no, 60) } } return o;
}
/** Cambia de casa sin perder lo marcado en la anterior. */
export function cambiaCasa(S: Est, k: string) { if (k == S.casa) return; const por = S.por ??= {}; if (S.casa) por[S.casa] = { hecho: S.hecho, no: S.no }; S.hecho = por[k]?.hecho ?? []; S.no = por[k]?.no ?? []; delete por[k]; S.casa = k }
