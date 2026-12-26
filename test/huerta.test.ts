import { expect, it } from 'vitest';
import { Clima, DEF, Est, avisos, calcula, corre, enMes, invernadero, materiales, porMes, recomienda, simula, supuesto, tam } from '../src/huerta/calculo';
import * as A0 from '../src/casa-a/modelo.js';
import * as C0 from '../src/container/modelo.js';
import * as D from '../src/domo/modelo';
import * as Y from '../src/yurta/modelo';
import { capasDe } from '../src/confort/base';
import { casaA, casaC, casaDomo } from '../src/confort/casas';
const A = A0 as any, C = C0 as any;
const K = { n: '', aTecho: 50, techo: 'liso', lena: 8 }, S = (x: Partial<Est> = {}): Est => ({ ...structuredClone(DEF), ...x }), parejo = (p: number, e: number): Clima => ({ n: '', lat: -39, ano: 2023, ll: Array(365).fill(p * 10), et: Array(365).fill(e * 10), hel: Array(12).fill(0) });
it('lluvia supuesta suma lo escrito', () => { const m = porMes(supuesto(1200)); expect(m.ano).toBeCloseTo(1200, -1); expect(m.ll[5]).toBeGreaterThan(m.ll[1]); expect(porMes(supuesto(1200, 40)).ll[11]).toBeGreaterThan(porMes(supuesto(1200, 40)).ll[7]) });
it('estanque a mano', () => {
  // 5 mm al día, 1 se bota: 4 × 50 × 0,9 = 180 L al día
  const s = simula(parejo(5, 0), 50, .9, 1000, 100, 0, 0); expect(s.total * 365 / 365.25).toBeCloseTo(180 * 365 / 1.0007, -3); expect(s.cub).toBe(1); expect(s.seco).toBe(0);
  const q = simula(parejo(0, 0), 50, .9, 1000, 100, 0, 0); expect(q.cub).toBeCloseTo(10 / 365, 3); // solo dura el estanque lleno
  const r = simula(parejo(0, 2), 50, .9, 1e9, 0, 10, 0); expect(r.uso.reduce((a, b) => a + b)).toBeCloseTo((2 * 365 - 30) * 10 / .85, -2); // riega cuando se acaban los 30 mm del suelo
  expect(simula(supuesto(2000), 50, .9, 5000, 20, 60, 5).cub).toBeGreaterThan(simula(supuesto(2000), 50, .9, 1000, 20, 60, 5).cub); expect(recomienda(v => v >= 3400 ? .96 : .5)).toBe(3400); expect(recomienda(() => .3)).toBe(500);
});
it('huerta, animales y compost', () => {
  const s = S({ cul: ['papa', 'tomate'], pers: 2, pct: 50 }), R = calcula(s, K); expect(R.aHue).toBeCloseTo(2 * 50 * .5 / 2.5); expect(R.aInv).toBeCloseTo(2 * 18 * .5 / 6); expect(R.hue.n * s.ancho * s.largo).toBeGreaterThanOrEqual(R.aHue - 1e-6); expect(R.hue.fil * R.hue.col).toBeGreaterThanOrEqual(R.hue.n);
  expect(R.gal!.huevos).toBeCloseTo(25.2); expect(R.gal!.patio).toBeGreaterThanOrEqual(24); expect(R.gal!.w * R.gal!.l * 4).toBeGreaterThanOrEqual(6); const V = R.com!.verde / .5 * 2 * 90 * .5; expect(R.com!.n / 2 * R.com!.lado ** 3 * 1000 * 2 / 3).toBeGreaterThanOrEqual(V - 1e-6); expect(R.len!.l * .8 * 1.8).toBeGreaterThanOrEqual(8 - 1e-6);
  const m = materiales(s, R), ids = m.flatMap(g => g.i.map(i => i.id)); expect(new Set(ids).size).toBe(ids.length); expect(m.length).toBe(7); expect(m.flatMap(g => g.i).every(i => isFinite(i.c) && i.c > 0)).toBe(true); expect(Object.keys(tam(s, R)).length).toBe(6); expect(avisos(s, R).some(x => /supuesto/.test(x))).toBe(true);
  const h = { llu: false, hue: false, inv: false, gal: false, com: false, fru: false, len: false }, o = calcula(S({ hace: h }), K); expect(materiales(S({ hace: h }), o)).toEqual([]); expect(tam(S({ hace: h }), o)).toEqual({});
});
it('calendario', () => { expect(enMes([10, 1], 0)).toBe(true); expect(enMes([10, 1], 5)).toBe(false); expect(corre([8, 10], 40)).toEqual([2, 4]); expect(corre([0, 1], -33)).toEqual([11, 0]) });
it('invernadero: más carga, más madera', () => { const a = invernadero(6, .5, .7), b = invernadero(6, 3, 1.2); expect(a.ok).toBe(true); expect(Math.max(a.u.cab, a.u.pie)).toBeLessThanOrEqual(1); expect(b.n).toBeGreaterThan(a.n); expect(invernadero(6, .5, 3).ok).toBe(false); expect(a.vHoyo * 24 * .9).toBeGreaterThanOrEqual(.7 * a.sep * 1.5 - 1e-6) });
const cant = (g: any[], id: string) => g.flatMap(x => x.i).find((i: any) => i.id == id)?.c ?? 0;
it('quila y quincha en casa en A, container, domo y yurta', () => {
  { const a = A.completa({}), b = A.completa({ int: 'barro', rcie: 'quila', rtab: 'barro' }), M = A.modelo(a), N = A.modelo(b), g = A.materiales(b, N); expect(cant(g, 'rev')).toBe(0); expect(cant(g, 'tab')).toBe(0); expect(cant(g, 'quin')).toBeGreaterThan(100); expect(cant(g, 'tieb')).toBeGreaterThan(.5); expect(N.cg.casa - M.cg.casa).toBeGreaterThan(59 * 2 * N.tabArea); expect(N.cg.casa).toBeCloseTo(N.cg.items.reduce((s: number, x: any) => s + x[1], 0), 0); expect(capasDe('A', casaA(b)).muro.capas[0]).toMatchObject({ m: 'barro', e: 40 }); expect(capasDe('A', casaA(a)).muro.capas[0].m).toBe('yeso') }
  { const a = C.completa({}), b = C.completa({ int: 'quila', rcie: 'quila', rtab: 'quila' }), N = C.modelo(b), g = C.materiales(b, N); expect(cant(g, 'yes')).toBe(0); expect(cant(g, 'quin')).toBeGreaterThan(100); expect(N.cg.casa).toBeGreaterThan(C.modelo(a).cg.casa); expect(capasDe('C', casaC(b)).techo.capas[0].m).toBe('quila'); const f = C.completa({ int: 'quila', rcie: 'quila', lado: 'fuera' }); expect(cant(C.materiales(f, C.modelo(f)), 'quin')).toBe(0) }
  { const b = D.completa({ forro: 2 } as any), N = D.modelo(b), g = D.materiales(b, N); expect(cant(g, 'quin')).toBeGreaterThan(100); expect(cant(g, 'forro')).toBe(0); expect(capasDe('D', casaDomo(b)).muro.capas[0].m).toBe('quila') }
  { const a = Y.completa({}), b = Y.completa({ forr: 'estera' }), g = Y.materiales(b, Y.modelo(b)); expect(cant(g, 'esq2')).toBeGreaterThan(20); expect(cant(g, 'for')).toBeLessThan(cant(Y.materiales(a, Y.modelo(a)), 'for')) }
});
