import { describe, expect, it } from 'vitest';
import { corte, fijas } from '../src/comun/fijaciones';
import { MODELOS, completa, materiales, modelo } from '../src/recta/modelo';
import { uniones } from '../src/uniones/fichas';
const lb = (x: number) => x / .0044482216, B = { V: 10, nCab: 20, v: 3, losa: false, sol: true, Vp: 12, nVig: 60, Va: 20, nAnc: 12 };
describe('fijaciones', () => {
  it('calza con las tablas 12N y 12A de la NDS', () => { for (const [x, t] of [[corte(.162 * 25.4, 38.1, 50.8, .5), 141], [corte(.131 * 25.4, 19.05, 44, .5), 90], [corte(.162 * 25.4, 38.1, 50.8, .42), 120], [corte(12.7, 38.1, 38.1, .5), 480], [corte(12.7, 38.1, 38.1, .5, true), 300]]) expect(Math.abs(lb(x) / t - 1)).toBeLessThan(.02) });
  it('nunca baja de la tabla de clavado y sube con el empuje', () => { const a = fijas({ ...B, V: .1, v: .1, Vp: .1, Va: .1 }), b = fijas({ ...B, V: 60, v: 7, Vp: 200 }); expect([a.cab, a.sol, a.vig]).toEqual([3, 3, 4]); expect(b.cab!).toBeGreaterThan(3); expect(b.sol!).toBeGreaterThan(3); expect(b.vig!).toBeGreaterThan(4); expect(b.u).toBeGreaterThan(a.u); expect(fijas({ ...B, losa: true, v: 1 }).per).toBe(1.2); expect(fijas({ ...B, losa: true, v: 6 }).per!).toBeLessThan(1.2) });
  it('la lista y la ficha piden los mismos pernos a la losa', () => { const s = completa(MODELOS.cabana.find(m => m.id == 'fardos')!.s), M = modelo(s), mat = materiales(s, M), i = mat.flatMap(g => g.i).find(x => x.id == 'perl')!, u = uniones({ mat, pz: M.piezas, fij: M.fij }).find(x => x.id == 'per')!; expect(M.fij!.per!).toBeLessThan(1.2); expect(i.c).toBe(Math.ceil(2 * (s.W + s.L) / M.fij!.per!) + 4); const cm = M.fij!.per!.toLocaleString('es', { minimumFractionDigits: 2 }); expect(i.det).toContain(cm); expect(u.f[0][0]).toContain(cm) });
});
describe('giro de la planta', () => {
  const u = (x: object, re: RegExp) => { const M = modelo(completa({ W: 5, L: 7, vanos: [], ...x })); return M.lat.rev.find(r => re.test(r.nom))! }, V = (c: string, w: number) => ({ c, t: 'ventana', w, h: 1.2, z: .9, x: 3.5 });
  it('en planta pareja solo queda la excentricidad accidental, y un costado abierto la aumenta', () => { const a = u({}, /costados/), b = u({ vanos: [V('I', 5)] }, /costados/); expect(a.u).toBeGreaterThan(0); expect(b.u).toBeGreaterThan(a.u); const g = (d: string) => +(d.match(/le suma ([\d,]+) %/)?.[1] ?? 0); expect(g(a.det)).toBeLessThan(15); });
});
