/** Soluciones de partida, ventanas y pérdida de calor. Sin DOM: lo usan Clima y confort, e Instalaciones. */
import { clon, suma } from '../comun/util';
import type { Capa, Elem, TipoE } from './calculo';
import type { Casa } from './casas';
export const c = (m: string, e: number, x = false): Capa => ({ m, e, x }), mad = (capas: Capa[], est = 'madera', frac = 12): Elem => ({ capas, est, frac });
/** Soluciones de partida por tipo de casa. */
export const BASE: Record<string, Record<TipoE, Elem>> = {
  A: { muro: mad([c('yeso', 12.5), c('polie', .2), c('lana', 100, true), c('osb', 11), c('respira', .5), c('ventil', 25), c('pino', 20)]), techo: mad([c('pino', 12), c('polie', .2), c('lana', 175, true), c('osb', 11), c('respira', .5), c('ventil', 25), c('acero', .5)]), piso: mad([c('pino', 20), c('polie', .2), c('osb', 18), c('lana', 120, true), c('respira', .5)]) },
  C: { muro: mad([c('yeso', 12.5), c('camara', 20), c('pur', 60), c('acero', 2)], 'no', 0), techo: mad([c('yeso', 12.5), c('camara', 20), c('pur', 95), c('acero', 2)], 'no', 0), piso: mad([c('pino', 15), c('tercia', 28), c('pur', 60)], 'no', 0) },
  D: { muro: mad([c('yeso', 12.5), c('polie', .2), c('lana', 100, true), c('osb', 11), c('respira', .5), c('ventil', 25), c('tejuela', 20)]), techo: mad([c('pino', 12), c('polie', .2), c('lana', 175, true), c('osb', 11), c('respira', .5), c('ventil', 25), c('asfalto', 4)]), piso: mad([c('pino', 20), c('polie', .2), c('osb', 18), c('lana', 120, true), c('respira', .5)]) }
};
BASE.R = BASE.T = BASE.B = BASE.P = BASE.A;
BASE.K = { ...BASE.A, muro: mad([c('pino', 170)], 'no', 0) }; // un tronco redondo de 20 cm equivale a 17 cm parejos
BASE.Y = { muro: mad([c('oveja', 12), c('lona', .6)], 'no', 0), techo: mad([c('oveja', 12), c('lona', .6)], 'no', 0), piso: BASE.A.piso };
/** Capas de partida de una casa, con la terminación interior que eligió su dueño. */
export function capasDe(k: string, K?: Casa): Record<TipoE, Elem> {
  const o = clon(BASE[k] ?? BASE.A), t = K?.ter; if (!t) return o; if (o.muro.capas[0].m == 'yeso' && t.muro != 'tabla') o.muro.capas[0] = t.muro == 'barro' ? c('barro', t.e) : c('quila', 25); if (t.techo == 'quila') o.techo.capas[0] = c('quila', 25);
  if (t.nat) { const i = o.muro.capas.findIndex(x => x.m == 'ventil'); if (i > 0) o.muro.capas.splice(i, 9, c(t.nat.k == 'fardo' ? 'paja' : t.nat.k, t.nat.e * 1000), ...(t.nat.rev ? [c('barro', t.nat.rev * 1000)] : [])) } // pegado al tablero, sin cámara
  if (t.vivo) { const i = o.techo.capas.findIndex(x => x.m == 'ventil'), b = o.techo.capas.findIndex(x => x.m == 'osb'); if (i > 0) { o.techo.capas.splice(i + 1, 9, c('osb', 18), c('pvc', 1.2), c('sustrato', 100)); if (b >= 0 && b < i) o.techo.capas.splice(b, 1) } } // tablero sobre la cámara ventilada
  return o;
}
export const VENT: Record<string, { n: string; U: number; g: number; tv: number }> = { simple: { n: 'Vidrio simple', U: 5.8, g: .85, tv: .88 }, dvh: { n: 'Vidrio doble con aire', U: 2.8, g: .75, tv: .8 }, low: { n: 'Vidrio doble de baja emisividad', U: 1.8, g: .6, tv: .76 }, triple: { n: 'Vidrio triple', U: 1.2, g: .5, tv: .68 }, poli: { n: 'Policarbonato alveolar', U: 3.3, g: .7, tv: .7 }, pvc: { n: 'PVC transparente', U: 5.6, g: .8, tv: .82 } };
/** W por cada grado de diferencia, por parte de la casa. */
export function perdidas(K: Casa, U: Record<TipoE, { U: number }>, uv: number, Q: number): [string, number][] {
  const op = (t: string) => Math.max(0, suma(K.sup.filter(s => s.t == t), s => s.area - s.vid - (t == 'muro' ? s.pta : 0)));
  return [['Muros', op('muro') * U.muro.U], ['Techo', op('techo') * U.techo.U], ['Piso', K.piso * (K.apoyo == 'terreno' ? .6 : U.piso.U)], ['Ventanas', suma(K.sup, s => s.vid) * uv], ['Puertas', suma(K.sup, s => s.pta) * 1.7], ['Renovación de aire', .34 * Q]];
}
