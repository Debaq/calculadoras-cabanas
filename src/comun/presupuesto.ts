/** Suma del presupuesto de una casa: la usan las calculadoras y las compras de la obra. Sin DOM. */
import type { Grupo, Item } from './precios';
import { suma } from './util';
export type Costos = { mon: string; mt: string; mo: number; tr: number; ins: number; hue: number; cal: number; per: number; imp: number; tax: number };
export const BDEF: Costos = { mon: '$', mt: 'm2', mo: 0, tr: 0, ins: 0, hue: 0, cal: 0, per: 0, imp: 10, tax: 0 };
export const EXTRAS: [k: 'mo' | 'tr' | 'ins' | 'hue' | 'cal' | 'per', t: string][] = [['mo', 'Mano de obra'], ['tr', 'Transporte'], ['ins', 'Electricidad y agua'], ['hue', 'Huerta y gallinero'], ['cal', 'Calefacción'], ['per', 'Permisos y cálculo estructural']];
export function costos(mat: Grupo[], area: number, B: Costos, precio: (x: Item) => number) {
  const t = suma(mat.flatMap(g => g.i).filter(x => !x.own), x => x.c * precio(x)), mo = B.mt == 'm2' ? B.mo * area : B.mt == 'pct' ? t * B.mo / 100 : B.mo, sub = t + mo + B.tr + B.ins + B.hue + B.cal + B.per, imp = sub * B.imp / 100, tax = (sub + imp) * B.tax / 100;
  return { mat: t, mo, imp, tax, total: sub + imp + tax };
}
