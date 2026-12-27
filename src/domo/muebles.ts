/** Muebles de ejemplo del domo: donde la cúpula deja el alto que necesitan. */
import type { Mueble } from '../comun/muebles';
import { mueblesR } from '../comun/redonda';
import { Estado, Modelo, altoEn } from './modelo';
export function muebles(S: Estado, M: Modelo): Mueble[] { const p = Math.PI; return mueblesR('D', M.dis, M.g.apotema - .08, S.pw, S.D < 5.5 ? [['cama', p], ['meson', p * 1.48], ['sofa', p * .55], ['estufa', p * .3]] : [['cama', p], ['ropero', p * .76], ['meson', p * 1.45], ['refri', p * 1.66], ['sofa', p * .5], ['estufa', p * .3]], [['meson', p * 1.6], ['sofa', p * .42], ['refri', p * 1.8], ['estufa', p * .22]], altoEn(M.g)) }
