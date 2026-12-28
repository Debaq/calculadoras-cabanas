/** Las nueve casas con sus modelos de partida, para compararlas y sacar sus piezas. Sin DOM. */
import type { Grupo } from '../comun/precios';
import { clon } from '../comun/util';
import * as A from '../casa-a/modelo.js';
import * as C from '../container/modelo.js';
import * as D from '../domo/modelo';
import * as R from '../recta/modelo';
import * as Y from '../yurta/modelo';
import { Casa, casaA, casaC, casaDomo, casaR, casaY } from '../confort/casas';
export type K = 'R' | 'T' | 'B' | 'A' | 'C' | 'D' | 'K' | 'P' | 'Y';
export interface Mod { id: string; n: string; d: string; s: any }
interface Modulo { completa(x: any): any; corrige(x: any): any; modelo(x: any, rapido?: boolean): any; materiales(S: any, M: any): Grupo[] }
interface Info { n: string; url: string; m: Modulo; casa(S: any): Casa; mods: Mod[]; /** medida que se puede cambiar para acercarse a los m² pedidos */ mide?: 'L' | 'D' }
const r = (g: R.Grupos): Mod[] => R.MODELOS[g] as Mod[], sin = (l: Mod[], ...ids: string[]) => l.filter(m => !ids.includes(m.id));
export const CASAS9: Record<K, Info> = {
  R: { n: 'Cabaña rectangular', url: 'cabana', m: R as any, casa: casaR, mods: r('cabana'), mide: 'L' }, T: { n: 'Tiny house', url: 'tiny', m: R as any, casa: casaR, mods: r('tiny') }, B: { n: 'Casa en el árbol', url: 'arbol', m: R as any, casa: casaR, mods: r('arbol') },
  A: { n: 'Casa en A', url: 'casa-en-A', m: A as any, casa: casaA, mods: A.MODELOS as any, mide: 'L' }, C: { n: 'Casa container', url: 'casa-container', m: C as any, casa: casaC, mods: sin(C.MODELOS as any, 'cochera') }, D: { n: 'Domo geodésico', url: 'domo', m: D as any, casa: casaDomo, mods: sin(D.MODELOS as any, 'invernadero', 'eventos', 'glamping'), mide: 'D' },
  K: { n: 'Casa de troncos', url: 'troncos', m: R as any, casa: casaR, mods: r('troncos'), mide: 'L' }, P: { n: 'Palafito', url: 'palafito', m: R as any, casa: casaR, mods: r('palafito'), mide: 'L' }, Y: { n: 'Yurta', url: 'yurta', m: Y as any, casa: casaY, mods: Y.MODELOS as any, mide: 'D' }
};
/** Nombre de cada calculadora en los enlaces. */
export const APP: Record<K, string> = { R: 'cabana-rectangular', T: 'tiny-house', B: 'casa-arbol', A: 'casa-en-A', C: 'casa-container', D: 'domo', K: 'casa-troncos', P: 'palafito', Y: 'yurta' };
/** `k` puede ser una bodega: usa el motor de la cabaña. Deja el estado como lo dejaría su calculadora y arma su lista. Con `corrige`, además agranda lo que no resista. */
export function arma(k: K, s: any, corrige = true) { const { m, casa } = CASAS9[k] ?? CASAS9.R, S0 = m.completa(clon(s)), r = corrige ? m.corrige(S0) : S0, S = r.S ?? r, M = m.modelo(S); return { S, M, K: casa(S), mat: m.materiales(S, M), mal: ((M.avisos ?? M.av ?? []) as any[]).filter(a => a.n == 'error').length } }
export type Armada = ReturnType<typeof arma>;
/** Alarga o acorta un modelo; las ventanas de los costados se corren con él. */
export function estira(k: K, s: any, q: number) {
  const o = CASAS9[k].m.completa(clon(s)), e = CASAS9[k].mide; if (!e) return o; const c = e == 'D' ? Math.sqrt(q) : q, v = Math.round(o[e] * c * 10) / 10, z = v / o[e]; o[e] = v;
  if (e == 'L') { if (o.La > 0) o.La = Math.round(o.La * z * 10) / 10; if (k == 'A') { for (const w of o.vlat ?? o.clar ?? []) if (typeof w.y == 'number') w.y *= z } else for (const w of o.vanos ?? []) if (w.c == 'I' || w.c == 'D') w.x = Math.round(w.x * z * 100) / 100 } return o;
}
