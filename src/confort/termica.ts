/** Pérdidas de una casa con las capas y la ventilación que eligió su dueño en Clima y confort; si no, las de partida. El lugar sale de Mi terreno. */
import { lee, suma } from '../comun/util';
import { terreno } from '../comun/terreno';
import { capasDe, perdidas, VENT } from './base';
import { Elem, TipoE, transmitancia, ventilacion } from './calculo';
import type { Casa } from './casas';
import { confDe } from './guardado';
import { LUGARES, ZONAS, Zona, clima } from './norma';
export interface Termica { mia: boolean; Te: number; lat: number; U: Record<TipoE, { U: number }>; ven: string; per: [string, number][]; H: number; frente: number | null; lugar: string }
/** `Te`: temperatura de diseño de la zona; `H`: W por cada grado de diferencia. Con `partida` no mira las capas que eligió su dueño. */
export function termica(k: string, K: Casa, partida = false): Termica {
  const c0 = lee('confort'), su = partida ? null : confDe(c0, k), c = su ?? c0, t = terreno(), mia = !!su, zona = (t?.zona || (c?.zona in ZONAS ? c.zona : 'F')) as Zona, nom = String(t?.lugar || (c?.lugar ?? '')), l = LUGARES.find(x => nom == x.comuna || nom.startsWith(x.comuna + ' (')), [Te] = clima(zona, l?.comuna ?? '');
  const el = (mia ? c.el : capasDe(k[0], K)) as Record<TipoE, Elem>, U = { muro: transmitancia(el.muro, 'muro'), techo: transmitancia(el.techo, 'techo'), piso: transmitancia(el.piso, 'piso') }, Q = ventilacion(mia ? c.dorm : K.dorm, mia ? c.banos : Math.max(1, K.banos), mia ? c.coc : 12).Q * 3.6, ven = mia && c.ven in VENT ? c.ven : 'dvh', per = perdidas(K, U, VENT[ven].U, Q);
  return { mia, Te, lat: t?.lat || (typeof c?.lat == 'number' ? c.lat : -39.3), U, ven, per, H: suma(per, x => x[1]), frente: mia && typeof c.frente == 'number' ? c.frente : null, lugar: nom };
}
