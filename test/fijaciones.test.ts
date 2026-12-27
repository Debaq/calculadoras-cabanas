import { describe, expect, it } from 'vitest';
import { corte, fijas } from '../src/comun/fijaciones';
import { MODELOS, completa, materiales, modelo } from '../src/recta/modelo';
import { uniones } from '../src/uniones/fichas';
import * as A from '../src/casa-a/modelo.js'; import * as C from '../src/container/modelo.js'; import * as D from '../src/domo/modelo'; import * as Y from '../src/yurta/modelo';
import { anillo, giro } from '../src/comun/lateral';
const lb = (x: number) => x / .0044482216, B = { V: 10, nCab: 20, v: 3, losa: false, sol: true, Vp: 12, nVig: 60, Va: 20, nAnc: 12 };
describe('fijaciones', () => {
  it('calza con las tablas 12N y 12A de la NDS', () => { for (const [x, t] of [[corte(.162 * 25.4, 38.1, 50.8, { g: .5 }), 141], [corte(.131 * 25.4, 19.05, 44, { g: .5 }), 90], [corte(.162 * 25.4, 38.1, 50.8, { g: .42 }), 120], [corte(12.7, 38.1, 38.1, { g: .5 }), 480], [corte(12.7, 38.1, 38.1, { g: .5, perp: true }), 300]]) expect(Math.abs(lb(x) / t - 1)).toBeLessThan(.02) });
  it('nunca baja de la tabla de clavado y sube con el empuje', () => { const a = fijas({ ...B, V: .1, v: .1, Vp: .1, Va: .1 }), b = fijas({ ...B, V: 60, v: 7, Vp: 200 }); expect([a.cab, a.sol, a.vig]).toEqual([3, 3, 4]); expect(b.cab!).toBeGreaterThan(3); expect(b.sol!).toBeGreaterThan(3); expect(b.vig!).toBeGreaterThan(4); expect(b.u).toBeGreaterThan(a.u); expect(fijas({ ...B, losa: true, v: 1 }).per).toBe(1.2); expect(fijas({ ...B, losa: true, v: 6 }).per!).toBeLessThan(1.2) });
  it('la lista y la ficha piden los mismos pernos a la losa', () => { const s = completa(MODELOS.cabana.find(m => m.id == 'fardos')!.s), M = modelo(s), mat = materiales(s, M), i = mat.flatMap(g => g.i).find(x => x.id == 'perl')!, u = uniones({ mat, pz: M.piezas, fij: M.fij }).find(x => x.id == 'per')!; expect(M.fij!.per!).toBeLessThan(1.2); expect(i.c).toBe(Math.ceil(2 * (s.W + s.L) / M.fij!.per!) + 4); const cm = M.fij!.per!.toLocaleString('es', { minimumFractionDigits: 2 }); expect(i.det).toContain(cm); expect(u.f[0][0]).toContain(cm) });
});
describe('giro de la planta', () => {
  const u = (x: object, re: RegExp) => { const M = modelo(completa({ W: 5, L: 7, vanos: [], ...x })); return M.lat.rev.find(r => re.test(r.nom))! }, V = (c: string, w: number) => ({ c, t: 'ventana', w, h: 1.2, z: .9, x: 3.5 });
  it('en planta pareja solo queda la excentricidad accidental, y un costado abierto la aumenta', () => { const a = u({}, /costados/), b = u({ vanos: [V('I', 5)] }, /costados/); expect(a.u).toBeGreaterThan(0); expect(b.u).toBeGreaterThan(a.u); const g = (d: string) => +(d.match(/le suma ([\d,]+) %/)?.[1] ?? 0); expect(g(a.det)).toBeLessThan(15); });
});
describe('casa en A, domo, yurta y container', () => {
  const E = (a: number, b: number) => [{ d: 'y' as const, p: -2, k: a }, { d: 'y' as const, p: 2, k: b }];
  it('el giro conserva el empuje y el momento', () => { expect(giro(E(1, 1), 'y', 0, 0)).toEqual([.5, .5]); expect(giro(E(3, 1), 'y', 0, 0).map(x => +x.toFixed(6))).toEqual([.5, .5]); expect(giro(E(1, 1), 'y', 0, .4)[0]).toBeCloseTo(.6); const g = giro([...E(1, 1), { d: 'x', p: 0, k: 1 }], 'x', 1, 0); expect(g[2]).toBeCloseTo(1); expect(g[0]).toBeCloseTo(.25) });
  it('el muro redondo sin puerta solo lleva la excentricidad accidental', () => { expect(anillo(3, 0)).toBeCloseTo(1.1); expect(anillo(3, 1)).toBeGreaterThan(1.1) });
  for (const [n, X] of [['casa en A', A], ['domo', D], ['yurta', Y]] as [string, any][]) for (const m of X.MODELOS) it(`${n} ${m.id}: las uniones alcanzan`, () => { const M = X.modelo(X.completa(m.s)); expect(M.fij.u).toBeGreaterThan(0); expect(M.fij.u).toBeLessThanOrEqual(1); expect(M.lat.rev.some((r: any) => r.nom == 'Uniones ante el empuje')).toBe(true) });
  for (const m of C.MODELOS as any[]) it(`container ${m.id}: la plancha alcanza con el giro`, () => { const M: any = C.modelo(C.completa(m.s)); expect(M.lat.peor.u).toBeLessThanOrEqual(1); expect(M.fij.esq[1]).toBeGreaterThanOrEqual(10); expect(!!M.fij.pis).toBe(M.pisos > 1) });
  it('un extremo de vidrio carga los costados del container', () => { const s = (w: number): any => (C.modelo(C.completa({ ...(C.MODELOS as any[]).find(m => m.id == 'lineal').s, vanos: [C.Ve(0, 'P', C.MED, w)] })).lat as any).peor; expect(s(1.5).u).toBeGreaterThan(3 * s(1.2).u) });
  it('la lista y la ficha piden lo mismo', () => { const s = D.completa(D.MODELOS.find(m => m.id == 'casa')!.s), M = D.modelo(s), mat = D.materiales(s, M), i = mat.flatMap(g => g.i).find(x => x.id == 'pern')!, u = uniones({ mat, pz: M.piezas, fij: M.fij }); expect(i.c).toBe(M.g.barras.length * 2 * M.fij.nod!); expect(JSON.stringify(u.find(x => x.id == 'hub'))).toContain(`${M.fij.nod} pernos M10`) });
});
