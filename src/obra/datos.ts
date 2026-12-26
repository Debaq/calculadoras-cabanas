/** Cantidades de cada proyecto guardado que sirven para organizar la obra. */
import { lee, suma } from '../comun/util';
import * as A from '../casa-a/modelo.js';
import * as C from '../container/modelo.js';
import * as D from '../domo/modelo';
import * as E from '../escala/modelo';
import * as R from '../recta/modelo';
import * as Y from '../yurta/modelo';
import { CLAVE, Casa } from '../confort/casas';
import { G, guardada } from '../huerta/datos';
import type { Datos, Hu } from './calculo';
/** Apoyos, losa y pesos según la calculadora de cada casa. */
function base(k: string, S0: any): Partial<Datos> {
  if (k == 'A') { const S = (A as any).completa(S0), M = (A as any).modelo(S, true); return { apoyos: M.npil, kg: M.cg.casa, kgF: M.cg.fund } }
  if (k == 'C') { const M = (C as any).modelo((C as any).completa(S0), true); return { apoyos: M.ap.length, losa: M.losa ? M.aLo : 0, kg: M.cg.casa - suma(M.mods, (m: any) => m.T.tara), kgF: M.cg.fund, cont: M.mods.length } }
  if (k == 'D') { const S = D.completa(S0), M = D.modelo(S), n = M.plat ? M.plat.pil.length : M.dado ? M.g.base.length : 0; return { apoyos: n, losa: M.losa?.area ?? 0, kg: M.casa, kgF: M.losa ? M.losa.vol * 2400 : M.pil ? M.pil.kg * n : (M.dado?.kg ?? 0) * n } }
  if (k == 'Y') { const M = Y.modelo(Y.completa(S0), true); return { apoyos: M.npil, kg: M.res.casa, kgF: M.res.fund } }
  const M = R.modelo(R.completa(S0), true); return { apoyos: M.rue || M.losa ? 0 : M.arb ? M.arboles.length + M.npil : M.npil, losa: M.losa ? (M.W * (M.L + M.T)) : 0, kg: M.res.casa, kgF: M.res.fund };
}
export const deCasa = (k: string, c: Casa, b: Partial<Datos> = {}): Datos => { const s = (t: string) => c.sup.filter(x => x.t == t), v = suma(c.sup, x => x.vid + x.pta); return { k, n: c.n, tipo: c.tipo, piso: c.piso, muro: Math.max(0, suma(s('muro'), x => x.area - x.vid - x.pta)), techo: Math.max(0, suma(s('techo'), x => x.area - x.vid)), vanos: v, banos: c.banos, dorm: c.dorm, apoyos: Math.max(6, Math.ceil(c.piso / 3)), losa: 0, kg: c.piso * 180, kgF: c.piso * 90, ...b } };
export function obras(): Record<string, Datos> {
  const o: Record<string, Datos> = {}, g = G; for (const k in g) try { o[k] = deCasa(k, g[k], base(k, lee(CLAVE[k]).S)) } catch { /* proyecto de otra versión */ }
  const s = lee('escala')?.S; if (s) try { const S = E.completa(s), M = E.modelo(S, true); o.E = { k: 'E', n: S.nombre, tipo: 'Escalera o terraza', piso: 0, muro: 0, techo: 0, vanos: 0, banos: 0, dorm: 0, apoyos: M.npil, losa: 0, kg: M.res.casa, kgF: M.res.fund, ter: M.aTer, pel: M.nC, bar: M.lBar } } catch { /* proyecto de otra versión */ }
  return o;
}
/** Cantidades de la huerta guardada y la casa a la que pertenece. */
export function huerta(): { casa: string; hu: Hu } | null {
  const g = guardada(); if (!g) return null; const { S, R } = g, hu: Hu = { llu: S.hace.llu && R.llu.A ? 1 : 0, hue: R.hue.area, inv: R.inv ? R.inv.w * R.inv.l : 0, gal: R.gal ? R.gal.w * R.gal.l : 0, mal: R.gal?.malla ?? 0, com: R.com?.n ?? 0, fru: R.nf, len: R.len?.l ?? 0 };
  return Object.values(hu).some(x => x > 0) ? { casa: S.casa, hu } : null;
}
