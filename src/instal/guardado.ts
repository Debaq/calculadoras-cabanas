/** Lo guardado de Agua, luz y estufa, casa por casa. La que se está mirando va arriba y las demás en `por`. */
import { lee, suma } from '../comun/util';
import { TI } from '../confort/calculo';
import type { Casa } from '../confort/casas';
import { termica } from '../confort/termica';
import { fuenteDe, quema, suyo } from '../calor/fuente';
import type { Est, Obra } from './calculo';
/** Lo que se guardó para la casa `k`, o nada. La estufa es la que se decidió para la casa; `m3` es la leña al año. */
export function instalDe(k: string, g: any = lee('instal')): any { const x = suyo(k, g); if (!x) return null; const f = fuenteDe(k, undefined, g); if (!f || f == x.est) return x; const { m3, ...r } = x; return { ...r, est: f, ...(!quema(f) ? { m3: 0 } : m3 > 0 ? { m3 } : {}) } }
/** Personas y artefactos de partida para una casa. */
export function ajusta(S: Est, K: Casa) { const b = Math.max(1, K.banos); S.art = { ...S.art, ino: b, lav: b, duc: b }; S.pers = Math.max(2, K.dorm * 2) }
/** Calor y lugar: los de Clima y confort si revisó esta misma casa; si no, capas típicas y el terreno guardado. `Te`: día frío de diseño. */
export function obraDe(k: string, K: Casa): Obra & { Te: number } {
  const t = termica(k, K), te = K.sup.filter(s => s.inc < 90 && s.area > .1), a = suma(te, s => s.area);
  return { piso: K.piso, alto: K.alto, dorm: K.dorm, banos: K.banos, inc: a ? suma(te, s => s.inc * s.area) / a : 0, redondo: K.tipo == 'Domo', calor: t.H * (TI - t.Te), lat: t.lat, Te: t.Te };
}
/** Primer tamaño corriente con 20 % de holgura. */
export function estufa(S: Est, O: Obra) { const n = O.calor / 1000 * 1.2; S.kwe = [4, 5.5, 9, 12, 16, 20].find(k => k >= n) ?? 25 }
