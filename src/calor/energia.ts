/** Lo que cuesta calentar la casa un año con cada fuente. El precio de la energía va en la lista común y, si falta, vale el de referencia. Sin DOM. */
import { Item, Refe, precio } from '../comun/precios';
import { gasto } from './calculo';
import { Fuente, quema } from './fuente';
export type Ene = 'lena' | 'pellet' | 'gas' | 'paraf' | 'luz';
/** `por`: kg, L o kWh que trae cada unidad de venta. */
export const ENE: Record<Ene, { x: Item; por: number; r: Refe }> = Object.fromEntries((([
  ['lena', 'Leña seca trozada', 'm³', 450, 65000, 'Temuco, sondeo de la Seremi de Energía', 'agosto de 2026'], ['pellet', 'Pellet en saco de 15 kg', 'saco', 15, 4990, 'Sodimac', '28-12-2026'], ['gas', 'Gas licuado en cilindro de 45 kg', 'un', 45, 92000, 'promedio nacional informado a la CNE', '13-12-2026'], ['paraf', 'Parafina', 'L', 1, 1386, 'promedio de Temuco', '14-11-2026'], ['luz', 'Electricidad de la red', 'kWh', 1, 270, 'CGE, según la ciudad', 'diciembre de 2026']
] as [Ene, string, string, number, number, string, string][]).map(([k, nom, u, por, p, l, f]) => [k, { x: { id: 'ene-' + k, nom, c: 1, u, det: '' }, por, r: { p, l, f } }]))) as any;
/** Qué energía usa cada fuente. */
export const usa = (f: Fuente): Ene | null => f == 'no' ? null : quema(f) ? 'lena' : f == 'pellet' || f == 'gas' || f == 'paraf' ? f : 'luz';
export const valor = (e: Ene) => precio(ENE[e].x, {}) || ENE[e].r.p;
/** Pesos al año para entregar esos kWh, redondeados a miles. */
export function cuesta(f: Fuente, kwh: number): number { const e = usa(f); return e ? Math.round(gasto(f, kwh)[0] / ENE[e].por * valor(e) / 1000) * 1000 : 0 }
