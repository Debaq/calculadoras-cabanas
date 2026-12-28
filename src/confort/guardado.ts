/** Clima y confort guarda aparte lo propio de cada casa: capas, rumbo del frente, dormitorios y baños. */
import { clon } from '../comun/util';
import { capasDe } from './base';
import type { Casa } from './casas';
const propio = (c: any) => clon({ el: c.el, frente: c.frente, dorm: c.dorm, banos: c.banos });
/** Lo guardado de una casa, o nada. */
export const confDe = (c: any, k: string): any => !c?.el ? null : c.casa == k ? c : c.por && typeof c.por == 'object' && Object.hasOwn(c.por, k) && c.por[k]?.el ? { ...c, ...c.por[k] } : null;
/** Guarda la anterior y trae la nueva, o parte con sus capas típicas. */
export function cambiaConf<T extends object>(c0: T, k: string, K: Casa): T {
  const c = c0 as any; if (c.casa == k) return c0; const por = { ...c.por }, g = confDe(c, k); if (c.casa) por[c.casa] = propio(c); delete por[k];
  return { ...c, ...(g ? propio(g) : { ...(k == 'M' ? {} : { el: capasDe(k, K) }), dorm: K.dorm, banos: Math.max(1, K.banos) }), casa: k, por };
}
