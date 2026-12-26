import { describe, expect, it } from 'vitest';
import { CASAS9, K, arma } from '../src/elige/casas';
import { refe } from '../src/elige/precios';
import { Grupo, clave } from '../src/comun/precios';
import { BDEF, costos } from '../src/comun/presupuesto';
import { Gasto, csv, cuenta, sana } from '../src/gastos/calculo';
const M: Grupo[] = [{ t: 'Madera', i: [{ id: 'a', nom: 'Tabla', c: 10, u: 'un', det: '' }, { id: 'b', nom: 'Clavo', c: 4, u: 'kg', det: '' }, { id: 'o', nom: 'Tabla', c: 5, u: 'un', det: '', own: true }] }], P: Record<string, number> = { Tabla: 1000 }, R: Record<string, number> = { Tabla: 5, Clavo: 500 }, B = { ...BDEF, mt: 'fijo', mo: 8000 };
const g = (x: Partial<Gasto>): Gasto => ({ id: 'g' + Math.random().toString(36).slice(2, 9), f: '2027-01-02', k: '', t: 'x', m: 1, ...x }), C = (G: Gasto[], b = B) => cuenta(M, 20, b, G, x => P[x.nom] ?? 0, x => R[x.nom] ?? 0);
describe('compras de la obra', () => {
  it('sin compras falta todo, menos los imprevistos', () => { const c = C([]); expect(c.total).toBeCloseTo((10000 + 2000 + 8000) * 1.1); expect(c.falta).toBe(20000); expect(c.termina).toBe(20000); expect(c.imp).toBeCloseTo(2000); expect([c.ref, c.sin]).toEqual([1, 0]) });
  it('lo que falta sigue el precio pagado', () => { const c = C([g({ k: 'Tabla|un', m: 4800, c: 4 })]), a = c.l.find(x => x.t == 'Tabla')!; expect([a.c, a.q, a.va, a.falta]).toEqual([10, 4, 4800, 7200]); expect(c.termina).toBe(4800 + 7200 + 2000 + 8000) });
  it('sin cantidad descuenta la plata; con «alcanza» no falta nada', () => { expect(C([g({ k: 'Tabla|un', m: 4000 })]).l[0].falta).toBe(6000); expect(C([g({ k: 'Tabla|un', m: 4000, z: true })]).l[0].falta).toBe(0); expect(C([g({ k: 'Tabla|un', m: 99000, c: 12 })]).l[0].falta).toBe(0) });
  it('otros costos, compras sueltas e impuestos', () => { const c = C([g({ k: 'c:mo', m: 3000 }), g({ t: 'Colación', m: 700 }), g({ k: 'Pieza vieja|un', m: 300, c: 1 })], { ...B, tax: 19 }); expect(c.va).toBe(4000); expect(c.otras).toHaveLength(2); expect(c.falta).toBeCloseTo((12000 + 5000) * 1.19); expect(c.termina).toBeCloseTo(4000 + 17000 * 1.19); expect(c.total).toBeCloseTo(22000 * 1.19) });
  it('en todas las casas la suma de partidas es el presupuesto sin imprevistos', () => { for (const k of Object.keys(CASAS9) as K[]) { const a = arma(k, CASAS9[k].mods[0].s), c = cuenta(a.mat, a.K.piso, { ...B, imp: 0 }, [], () => 0, x => refe(x)?.p ?? 0); expect(c.falta, k).toBeCloseTo(costos(a.mat, a.K.piso, { ...B, imp: 0 }, x => refe(x)?.p ?? 0).total, 2); for (const x of a.mat.flatMap(q => q.i)) expect(clave(x), k).not.toMatch(/["<>]/) } });
  it('limpia lo dañado', () => { expect(sana(null)).toEqual({}); expect(sana({ R: [{ id: 'a1', f: '2027-01-02', k: 'Tabla|un', t: 'Tabla', m: 5, c: -1, z: 'si', e: '"><b>' }, { id: 'a1', f: '2027-01-02', t: 'repetida', m: 5 }, { id: 'b', f: 'x', t: 'a', m: 1 }, { id: 'c', f: '2027-01-02', t: 'a', m: -1 }, 7], 'a b': [], z: 3 })).toEqual({ R: [{ id: 'a1', f: '2027-01-02', k: 'Tabla|un', t: 'Tabla', m: 5 }] }) });
  it('CSV sin fórmulas y con comas decimales', () => { const t = csv([g({ t: '=A1;"x"', m: 10.5, k: 'Tabla|un', c: 2 })], () => ''); expect(t).toContain(`"'=A1;""x""";2;"un";10,5`) });
});
