/** Resistencia de clavos y pernos entre dos maderas, por las ecuaciones de fluencia de la NDS (12.3). Medidas en mm, resultados en kN. Sin DOM. */
const MM = 25.4, LB = .0044482216;
/** Corte simple admisible con carga permanente. `ls`: madera del lado de la cabeza; `lm`: lo que entra en la otra; `g`: densidad relativa; `perp`: el perno empuja a través de la fibra en la segunda madera; `hormigon`: la segunda es una losa. */
export function corte(d: number, ls: number, lm: number, g = .45, perp = false, hormigon = false): number {
  const D = d / MM, s = ls / MM, m = lm / MM, perno = D >= .25, Fp = 11200 * g, Ft = 6100 * g ** 1.45 / Math.sqrt(D), Fes = perno ? Fp : 16600 * g ** 1.84, Fem = hormigon ? 7500 : perno ? perp ? Ft : Fp : Fes, Fy = perno ? 45000 : D <= .142 ? 100000 : D <= .177 ? 90000 : 80000;
  const Re = Fem / Fes, Rt = m / s, kt = perno && perp ? 1.25 : 1, kd = D <= .17 ? 2.2 : 10 * D + .5, R = perno ? [4 * kt, 3.6 * kt, 3.2 * kt] : [kd, kd, kd];
  const k1 = (Math.sqrt(Re + 2 * Re * Re * (1 + Rt + Rt * Rt) + Rt * Rt * Re ** 3) - Re * (1 + Rt)) / (1 + Re), k2 = -1 + Math.sqrt(2 * (1 + Re) + 2 * Fy * (1 + 2 * Re) * D * D / (3 * Fem * m * m)), k3 = -1 + Math.sqrt(2 * (1 + Re) / Re + 2 * Fy * (2 + Re) * D * D / (3 * Fem * s * s));
  return Math.min(D * m * Fem / R[0], D * s * Fes / R[0], k1 * D * s * Fes / R[1], k2 * D * m * Fem / (1 + 2 * Re) / R[2], k3 * D * s * Fem / (2 + Re) / R[2], D * D / R[2] * Math.sqrt(2 * Fem * Fy / (3 * (1 + Re)))) * LB;
}
/** Viento o sismo (CD) y clavo en diagonal (Ctn). */
export const CORTA = 1.6, DIAG = .83;
/** Uniones que llevan el empuje desde el techo hasta la fundación: clavos por unión o separación de pernos, y uso con lo máximo que cabe. */
export interface Fijas { /** clavos de 90 en diagonal por apoyo de cabio */ cab?: number; /** clavos de 90 cada 40 cm de solera */ sol?: number; /** m entre pernos a la losa */ per?: number; /** clavos de 65 en cada cruce de viga de piso con maestra */ vig?: number; u: number; det: string }
/** `V`: empuje al nivel del techo; `v`: el mayor corte por metro de muro; `Vp`: empuje en el piso; `Va`: empuje en los apoyos (kN). */
export function fijas(x: { V: number; nCab: number; v: number; losa: boolean; sol: boolean; Vp: number; nVig: number; Va: number; nAnc: number }): Fijas {
  const c90 = corte(3.9, 41, 31) * CORTA, d90 = corte(3.9, 30, 48) * CORTA * DIAG, d65 = corte(3.1, 22, 34) * CORTA * DIAG, m12 = corte(12, 41, 100, .45, false, true) * CORTA, a12 = 4 * corte(12, 41, 41, .45, true) * CORTA, o: Fijas = { u: 0, det: '' }, max = (n: string, u: number) => { if (u > o.u) { o.u = u; o.det = n } }, sube = (min: number, q: number) => Math.max(min, Math.ceil(q - 1e-6));
  if (x.nCab) { const q = x.V / x.nCab / d90; o.cab = Math.min(6, sube(3, q)); max('cabio a muro', q / 6) }
  if (x.sol) if (x.losa) { const s = m12 / x.v; o.per = Math.max(.3, Math.min(1.2, Math.floor(s * 10 + 1e-6) / 10)); max('muro a losa', .3 / s) } else { const q = x.v * .4 / c90; o.sol = Math.min(8, sube(3, q)); max('muro a piso', q / 8) }
  if (x.nVig) { const q = x.Vp / x.nVig / d65; o.vig = Math.min(6, sube(4, q)); max('viga de piso a viga maestra', q / 6) }
  if (x.nAnc) max('viga maestra a pilote', x.Va / x.nAnc / a12); return o;
}
