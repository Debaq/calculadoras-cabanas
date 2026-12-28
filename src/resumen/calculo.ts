/** Reúne lo que cada página guardó de una casa: avance, costos y lo que falta. Sin DOM. */
import { Grupo, Item, precio } from '../comun/precios';
import { BDEF, Costos, EXTRAS, costos } from '../comun/presupuesto';
import { LETRAS, conLugar, etapas, puesta, visto } from '../comun/actual';
import { lee, suma } from '../comun/util';
import type { Casa } from '../confort/casas';
import { K, arma } from '../elige/casas';
import { calcula as calculaI, materiales as matI } from '../instal/calculo';
import { instalDe, obraDe } from '../instal/guardado';
import { casaDe as casaHu, sano as sanoHu } from '../huerta/datos';
import { calcula as calculaH, materiales as matH } from '../huerta/calculo';
import { ambiente, sano as sanoCa } from '../calor/datos';
import { calcula as calculaC } from '../calor/calculo';
import { materiales as matC } from '../calor/fichas';
import { Plan, programa } from '../obra/calculo';
import { refe } from '../elige/precios';
import { refeIn } from '../instal/precios';
import { refeCa } from '../calor/precios';
import { refeHu } from '../huerta/precios';
import { Precio, lista } from './precios';
import { FUE, calorDe, fuenteDe } from '../calor/fuente';
import { calor, extras, huerta, obras, sana } from '../obra/datos';
export type Ext = 'ins' | 'hue' | 'cal' | 'mo';
/** `v`: lo que da hoy su página; `puesto`: lo que está sumado en la casa; `sin`: materiales sin precio */
export interface Parte { k: Ext; n: string; p: string; v: number; puesto: number; sin: number; tot: number }
export interface Resumen { k: string; n: string; tipo: string; piso: number; mon: string; mal: number; mat: number; sin: number; tot: number; total: number; l: [string, number][]; partes: Parte[]; /** todos los materiales, sin repetir */ pre: Precio[]; /** total si a lo que falta se le pone el precio de referencia y se suman las partes al día; nada si no hace falta o la moneda no es el peso */ est: number | null; obra: Plan | null; pasos: { p: string; n: string; e: number; op?: true; ok: boolean; d: string }[] }
const prueba = <T>(g: () => T): T | null => { try { return g() } catch { return null } }, it = (m: Grupo[]) => m.flatMap(g => g.i).filter(x => !x.own && x.c > 0);
const parte = (k: Ext, n: string, p: string, m: Grupo[] | null, B: Costos): Parte | null => { if (!m) return null; const l = it(m), pr = (x: Item) => precio(x, {}); return { k, n, p, v: Math.round(suma(l, x => x.c * pr(x))), puesto: B[k], sin: l.filter(x => !pr(x)).length, tot: l.length } };
/** Dónde está guardada una casa: proyecto en curso o versión. */
export function guardado(k: string): any { const [l, v] = k.split(':'); if (!Object.hasOwn(LETRAS, l) || l == 'E') return null; if (!v) return lee(LETRAS[l][0]); const p = lee(LETRAS[l][0] + '-proy'); return Array.isArray(p) ? p.find(x => x?.id == v) ?? null : null }
export function reune(k: string): Resumen | null {
  const g = guardado(k); if (!g?.S) return null; const a = prueba(() => arma(k[0] as K, g.S, false)); if (!a) return null;
  const casa: Casa = a.K, B: Costos = { ...BDEF, ...g.B }, P = g.P ?? {}, area = a.M.g?.aBase ?? a.M.aPiso + (a.M.aAlt ?? 0), l = it(a.mat), bod = k[0] == 'G', T = costos(a.mat, area, B, x => precio(x, P));
  const I = bod ? null : instalDe(k), H = lee('huerta'), C = bod ? null : calorDe(k), fu = bod ? null : fuenteDe(k), O = lee('obra');
  const mI = I?.art ? prueba(() => { const o = obraDe(k, casa); return matI(I, o, calculaI(I, o)) }) : null, mH = !bod && H?.casa == k ? prueba(() => { const s = sanoHu(H), m = matH(s, calculaH(s, casaHu(s))); return m.length ? m : null }) : null, mC = C ? prueba(() => { const s = sanoCa(C); return s.hace.length ? matC(s, calculaC(s, ambiente(s))) : null }) : null;
  const so = sana(O), dat = O?.casa == k ? prueba(() => obras()[k]) : null, obra = dat ? prueba(() => programa(so, { ...dat, ...extras(so, huerta(), calor(k)) })) : null;
  const partes = [parte('ins', 'Agua, luz y estufa', 'instalaciones', mI, B), parte('cal', 'Calefacción', 'calefaccion', mC, B), parte('hue', 'Huerta, lluvia y gallinero', 'huerta', mH, B), obra && so.valor > 0 ? { k: 'mo', n: 'Mano de obra', p: 'obra', v: Math.round(obra.costo), puesto: Math.round(T.mo), sin: 0, tot: 0 } as Parte : null].filter(x => !!x);
  const pesos = B.mon.trim() == '$', nada = () => null, pre = lista([{ de: 'Casa', mat: a.mat, precio: x => precio(x, P), refe: pesos ? refe : nada }, ...([['Agua, luz y estufa', mI, refeIn], ['Calefacción', mC, refeCa], ['Huerta', mH, refeHu]] as [string, Grupo[] | null, typeof refeIn][]).filter(x => x[1]).map(([de, m, rf]) => ({ de, mat: m!, precio: (x: Item) => precio(x, {}), refe: pesos ? rf : nada }))]);
  // un monto escrito a mano en la casa vale más que la referencia
  const RF: Partial<Record<Ext, [Grupo[] | null, typeof refeIn]>> = { ins: [mI, refeIn], cal: [mC, refeCa], hue: [mH, refeHu] }, pE = partes.map(p => { const [m, rf] = RF[p.k] ?? [null, nada]; return !m || !pesos || B[p.k] > 0 && !p.v ? p : { ...p, v: Math.round(suma(it(m), x => x.c * (precio(x, {}) || rf(x)?.p || 0))) } });
  const esti = pesos && (l.some(x => !precio(x, P) && refe(x)) || pE.some((p, i) => p.v != partes[i].v)) ? costos(a.mat, area, alDia(B, { partes: pE } as Resumen) as Costos, x => precio(x, P) || refe(x)?.p || 0).total : null;
  const sit = lee('sitio'), en = puesta(k), luego = (p: string) => [visto(k, p), visto(k, p) ? '' : 'Falta revisar'] as [boolean, string], hechas = obra ? obra.T.filter(t => so.hecho.includes(t.id)).length : 0;
  const est: Record<string, [boolean, string]> = { casa: [!a.mal, a.mal ? `${a.mal} ${a.mal == 1 ? 'aviso' : 'avisos'} por corregir` : 'Sin avisos de resistencia'], lugar: [conLugar(), conLugar() ? lee('terreno')?.lugar || 'Punto marcado en el mapa' : 'Falta decir dónde vas a construir'], ubicar: [en || visto(k, 'ubicar'), en ? 'Casa puesta en el mapa' : visto(k, 'ubicar') ? 'Sin deslinde dibujado' : sit?.listo ? 'Falta ponerla en el mapa' : 'Falta marcar el deslinde'], confort: luego('confort'), calefaccion: [!!fu, fu ? FUE[fu] : 'Falta elegir con qué calentarla'], instalaciones: luego('instalaciones'), huerta: [!!mH, ''], obra: luego('obra'), 'modo-obra': [!!obra && hechas == obra.T.length, obra ? `${hechas} de ${obra.T.length} etapas terminadas` : ''], mantencion: [!!lee('cuidado')?.hecho?.[k] && Object.keys(lee('cuidado').hecho[k]).length > 0, ''] };
  const pasos = etapas(k).flatMap((e, i) => e.l.filter(x => x.p in est).map(x => ({ ...x, e: i, ok: est[x.p][0], d: est[x.p][1] || (est[x.p][0] ? 'Listo' : x.op ? 'Opcional' : 'Pendiente') })));
  return { k, n: String(g.S.nombre || casa.n), tipo: casa.tipo, piso: casa.piso, mon: B.mon, mal: a.mal, mat: T.mat, sin: l.filter(x => !precio(x, P)).length, tot: l.length, total: T.total, l: ([['Materiales de la casa', T.mat], ...EXTRAS.map(([c, t]) => [t, c == 'mo' ? T.mo : B[c]]), [`Imprevistos (${B.imp} %)`, T.imp], [`Impuestos (${B.tax} %)`, T.tax]] as [string, number][]).filter((x, i) => !i || x[1]), partes, pre, est: esti, obra, pasos };
}
/** Partes con costo que no están sumadas o cambiaron desde que se sumaron. */
export const viejas = (r: Resumen) => r.partes.filter(p => p.v > 0 && p.v != p.puesto);
/** Lo que queda en la casa al actualizar. */
export function alDia(B: Partial<Costos> | undefined, r: Resumen): Partial<Costos> { const o: any = { ...B }; for (const p of viejas(r)) { o[p.k] = p.v; if (p.k == 'mo') o.mt = 'fijo' } return o }
