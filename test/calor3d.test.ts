import { expect, it } from 'vitest';
import { limpia, sinEstufa, tubos } from '../src/comun/calor3d';
import { amuebla, caja, cajas, caras, redondo, type Fijo } from '../src/comun/muebles';
const est: Fijo = { s: 'rusa', n: 'Estufa rusa', m: [[1.2, .8], [.8, 1.2]], h: 2.1 }, aire: Fijo = { s: 'bomba', n: 'Bomba de calor', m: [[.85, .22]], h: 2.15 };
it('calefacción guardada: acepta lo propio y descarta lo dañado', () => {
  expect(limpia({ p: [est], losa: .15 })).toEqual({ p: [est], losa: .15 });
  for (const x of [null, 3, { p: 4 }, { p: [{ ...est, m: [['a', 1]] }] }, { p: [{ ...est, h: NaN }] }, { p: [{ ...est, s: 'otra' }] }, { losa: 9 }]) expect(limpia(x)).toEqual({ p: [], losa: 0 });
  expect(sinEstufa(limpia({ p: [{ ...est, s: 'serp', h: 1.6 }] }))).toBe(false); expect(sinEstufa({ p: [est], losa: 0 })).toBe(true);
});
it('la estufa se ubica con su medida, no pisa muebles y no entra donde no cabe', () => {
  const R = { x0: -3, x1: 3, y0: 0, y1: 5 }, M = amuebla(R, [est, aire, 'cama', 'sofa'], { puerta: [0, 0] }), q = M.find(m => m.s == 'rusa')!, c = caja(q); expect([q.w, q.p].sort()).toEqual([.8, 1.2]); expect(c.x0).toBeGreaterThanOrEqual(-3); expect(c.y1).toBeLessThanOrEqual(5);
  for (const m of M) if (m != q && m.s != 'bomba') { const d = caja(m); expect(c.x0 < d.x1 - 1e-6 && c.x1 > d.x0 + 1e-6 && c.y0 < d.y1 - 1e-6 && c.y1 > d.y0 + 1e-6).toBe(false) }
  expect(amuebla({ x0: 0, x1: 1, y0: 0, y1: 1 }, [est], {}).length).toBe(0); expect(amuebla(R, [est], { techo: () => 1.8 }).length).toBe(0);
  for (const s of ['cohete', 'rusa', 'campana', 'cocina', 'masa', 'serp', 'bomba', 'geo']) { const m = { ...q, s }; expect(caras([m]).length).toBeGreaterThan(0); expect(cajas(m).every(b => b.x1 > b.x0 && b.y1 > b.y0 && b.z1 > b.z0)).toBe(true) }
});
it('en planta redonda queda dentro del muro', () => { const m = redondo(3.5, [[est, 1], [aire, .5]]); expect(m.map(x => x.s)).toEqual(['rusa', 'bomba']); for (const q of m) for (const [a, b] of [[0, 0], [q.w, 0], [0, q.p], [q.w, q.p]]) expect(Math.hypot(q.o[0] + q.d[0] * a + q.n[0] * b, q.o[1] + q.d[1] * a + q.n[1] * b)).toBeLessThan(3.5) });
it('tubos del piso: separación pedida y largo cercano al área partida por la separación', () => {
  const t = tubos({ x0: 0, x1: 6, y0: 0, y1: 4 }, .15, 0), l = t.reduce((a, q) => a + Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), 0); expect(l).toBeGreaterThan(.85 * 24 / .15); expect(l).toBeLessThan(1.05 * 24 / .15); for (let i = 1; i < t.length; i++) expect(t[i].a).toEqual(t[i - 1].b);
  for (const q of tubos({ x0: -3, x1: 3, y0: -3, y1: 3 }, .2, 0, 3)) expect(Math.hypot(q.a[0], q.a[1])).toBeLessThanOrEqual(2.86);
});
