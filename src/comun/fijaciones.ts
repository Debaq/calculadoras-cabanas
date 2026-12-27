/** Resistencia de clavos y pernos entre dos maderas, por las ecuaciones de fluencia de la NDS (12.3). Medidas en mm, resultados en kN. Sin DOM. */
const MM = 25.4, LB = .0044482216;
export interface Apoyo { /** densidad relativa */ g?: number; /** el perno empuja a través de la fibra en la segunda madera */ perp?: boolean; /** la segunda es una losa */ losa?: boolean; /** la primera es una placa de acero */ placa?: boolean }
/** Corte simple admisible con carga permanente. `ls`: grueso del lado de la cabeza; `lm`: lo que entra en la otra pieza. */
export function corte(d: number, ls: number, lm: number, { g = .45, perp = false, losa = false, placa = false }: Apoyo = {}): number {
  const D = d / MM, s = ls / MM, m = lm / MM, perno = D >= .25, Fp = 11200 * g, Ft = 6100 * g ** 1.45 / Math.sqrt(D), Fes = placa ? 87000 : perno ? Fp : 16600 * g ** 1.84, Fem = losa ? 7500 : perno ? perp ? Ft : Fp : 16600 * g ** 1.84, Fy = perno ? 45000 : D <= .142 ? 100000 : D <= .177 ? 90000 : 80000;
  const Re = Fem / Fes, Rt = m / s, kt = perno && perp ? 1.25 : 1, kd = D <= .17 ? 2.2 : 10 * D + .5, R = perno ? [4 * kt, 3.6 * kt, 3.2 * kt] : [kd, kd, kd];
  const k1 = (Math.sqrt(Re + 2 * Re * Re * (1 + Rt + Rt * Rt) + Rt * Rt * Re ** 3) - Re * (1 + Rt)) / (1 + Re), k2 = -1 + Math.sqrt(2 * (1 + Re) + 2 * Fy * (1 + 2 * Re) * D * D / (3 * Fem * m * m)), k3 = -1 + Math.sqrt(2 * (1 + Re) / Re + 2 * Fy * (2 + Re) * D * D / (3 * Fem * s * s));
  return Math.min(D * m * Fem / R[0], D * s * Fes / R[0], k1 * D * s * Fes / R[1], k2 * D * m * Fem / (1 + 2 * Re) / R[2], k3 * D * s * Fem / (2 + Re) / R[2], D * D / R[2] * Math.sqrt(2 * Fem * Fy / (3 * (1 + Re)))) * LB;
}
/** Perno entre dos placas de acero, con la madera al medio. */
export const doble = (d: number, lm: number, g = .45) => { const D = d / MM, Fe = 11200 * g, Re = Fe / 87000; return Math.min(D * lm / MM * Fe / 4, 2 * D * D / 3.2 * Math.sqrt(2 * Fe * 45000 / 3 / (1 + Re))) * LB };
/** Soldadura de filete de 5 mm con electrodo de 415 MPa, kN por cm. */
export const FILETE = .3 * 415 * .707 * 5 / 100;
/** Cantidad que hace falta, entre lo mínimo y lo que cabe. */
export const cuantos = (F: number, Z: number, min: number, max: number) => Math.min(max, Math.max(min, Math.ceil(F / Z - 1e-6)));
/** Viento o sismo (CD) y clavo en diagonal (Ctn). */
export const CORTA = 1.6, DIAG = .83;
/** Uniones que llevan el empuje desde el techo hasta la fundación: clavos por unión o separación de pernos, y uso con lo máximo que cabe. */
export interface Fijas { /** clavos de 90 en diagonal por apoyo de cabio */ cab?: number; /** clavos de 90 cada 40 cm de solera */ sol?: number; /** m entre pernos a la losa */ per?: number; /** clavos de 65 en cada cruce de viga de piso con maestra */ vig?: number; /** clavos de 65 por lado del corte y por cara en la cumbrera del marco */ pcu?: number; /** pernos de 12 por punta de viga de altillo */ tip?: number; /** pernos M10 por punta de barra de domo */ nod?: number; /** pernos de 12 por placa de base de domo */ bas?: number; /** tornillos por fleje de yurta */ flj?: number; /** tornillos de 8 de cabio a corona */ cor?: number; /** container: kN y cm de filete por esquina, kN por unión entre pisos */ esq?: [number, number]; pis?: number; u: number; det: string }
/** Fila de la revisión lateral. */
export const revFijas = (o: Fijas) => ({ nom: 'Uniones ante el empuje', u: o.u, det: `La más exigida es ${o.det}, con el máximo de clavos o pernos que cabe. Las cantidades están en Uniones`, con: 'Agrega muro entero o apoyos, o refuerza esa unión con escuadras metálicas calculadas.' });
/** `V`: empuje al nivel del techo; `v`: el mayor corte por metro de muro; `Vp`: empuje en el piso; `Va`: empuje en los apoyos (kN). */
export function fijas(x: { V: number; nCab: number; v: number; losa: boolean; sol: boolean; Vp: number; nVig: number; Va: number; nAnc: number }): Fijas {
  const c90 = corte(3.9, 41, 31) * CORTA, d90 = corte(3.9, 30, 48) * CORTA * DIAG, d65 = corte(3.1, 22, 34) * CORTA * DIAG, m12 = corte(12, 41, 100, { losa: true }) * CORTA, a12 = 4 * corte(12, 41, 41, { perp: true }) * CORTA, o: Fijas = { u: 0, det: '' }, max = (n: string, u: number) => { if (u > o.u) { o.u = u; o.det = n } }, sube = (min: number, q: number) => Math.max(min, Math.ceil(q - 1e-6));
  if (x.nCab) { const q = x.V / x.nCab / d90; o.cab = Math.min(6, sube(3, q)); max('cabio a muro', q / 6) }
  if (x.sol) if (x.losa) { const s = m12 / x.v; o.per = Math.max(.3, Math.min(1.2, Math.floor(s * 10 + 1e-6) / 10)); max('muro a losa', .3 / s) } else { const q = x.v * .4 / c90; o.sol = Math.min(8, sube(3, q)); max('muro a piso', q / 8) }
  if (x.nVig) { const q = x.Vp / x.nVig / d65; o.vig = Math.min(6, sube(4, q)); max('viga de piso a viga maestra', q / 6) }
  if (x.nAnc) max('viga maestra a pilote', x.Va / x.nAnc / a12); return o;
}
