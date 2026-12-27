/** Muebles de ejemplo de la yurta: contra la reja, mirando al centro, y en los ambientes del fondo si los hay. */
import type { Mueble } from '../comun/muebles';
import { mueblesR } from '../comun/redonda';
import type { Estado, Modelo } from './modelo';
export function muebles(S: Estado, M: Modelo): Mueble[] { const p = Math.PI; return mueblesR('Y', M.dis, M.R - .06, S.pw, S.D < 4.5 ? [['cama', p], ['meson', p * 1.52], ['estufa', p * .55]] : S.D < 6 ? [['cama', p], ['meson', p * 1.45], ['sofa', p * .62], ['estufa', p * .34]] : [['cama', p], ['ropero', p * .76], ['meson', p * 1.45], ['refri', p * 1.68], ['sofa', p * .5], ['estufa', p * .3]], [['meson', p * 1.6], ['sofa', p * .42], ['refri', p * 1.8], ['estufa', p * .22]]) }
