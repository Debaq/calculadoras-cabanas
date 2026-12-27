import { expect, it } from 'vitest';
import { MODELOS, Estado, completa, corrige, materiales, modelo } from '../src/yurta/modelo';
const S = (x: Partial<Estado>) => completa(x);
it.each(MODELOS)('yurta $id', m => {
  const s = S(m.s), M = modelo(s); if ((globalThis as any).process.env.VER) console.log(m.id, M.n, M.rev.map(r => r.id + ' ' + (r.u * 100).toFixed(0)).join(' '), '|', M.lat.rev.map(r => r.nom.slice(0, 14) + ' ' + (r.u * 100).toFixed(0)).join(' '), '| kg', M.res.casa | 0, 'suelo', M.res.u?.toFixed(2), 'T', M.T.toFixed(1), 'anc', M.anc.toFixed(2), 'H', M.H.toFixed(2));
  expect(M.av.map(a => a.t)).toEqual([]); const mt = materiales(s, M).flatMap(g => g.i); expect(new Set(mt.map(i => i.id)).size).toBe(mt.length); mt.forEach(i => { expect(Number.isFinite(i.c)).toBe(true); expect(i.nom + i.det).not.toMatch(/NaN|undefined|Infinity/) });
  const lis = M.piezas.reduce((a, p) => a + p.l * p.n, 0), com = Object.values(M.compra).reduce((a, c) => a + c.util, 0); expect(com).toBeCloseTo(lis, 1);
});
it('equilibrio: el cable toma lo mismo que comprime la corona y crece al bajar la pendiente', () => {
  const a = modelo(S({ pend: 30, col: 0 })), b = modelo(S({ pend: 22, col: 0 })), c = modelo(S({ col: 4 })); expect(b.T).toBeGreaterThan(a.T); expect(c.T).toBe(0); expect(a.T).toBeCloseTo(a.n * a.empuje / 2 / Math.PI, 9);
  const x = modelo(S({ dAro: .01, pend: 45, D: 6, nieve: 2 })); expect(x.empuje * x.n * x.sube / (x.q * Math.PI * 27 / 3)).toBeCloseTo(1, 2); // sin corona, el empuje de un cono es q·π·R³/3 dividido por su alto
});
it('barrido: corregir resuelve', () => { for (const D of [4, 6, 8, 10]) for (const nieve of [.5, 1.5, 3]) for (const viento of [.7, 1.5]) for (const tipoPil of ['concreto', 'dado', 'madera']) { const M = modelo(corrige(S({ D, nieve, viento, tipoPil, col: 0, secCab: '2x4' }))), mal = [...M.rev, ...M.lat.rev].filter(r => r.u > 1).map(r => `${D} ${nieve} ${viento} ${tipoPil} ${r.nom} ${r.u.toFixed(2)}`); expect([...mal, ...M.av.filter(a => a.n == 'error').map(a => a.t)]).toEqual([]) } }, 60000);
it('reja de colihue y cubierta de cuero', () => {
  const s = S({ rej: 'colihue', cub: 'cuero' }), a = modelo(S({})), b = modelo(s), u = (M: typeof a) => M.rev.find(r => r.id == 'reja')!.u, n = materiales(s, b).flatMap(g => g.i.map(i => i.nom)).join('|');
  expect(n).toMatch(/Vara de colihue o quila de 28 mm/); expect(n).toMatch(/Cuero curtido/); expect(n).not.toMatch(/Listón de/); expect(b.res.casa).toBeGreaterThan(a.res.casa);
  expect(u(modelo(S({ rej: 'colihue', dCan: 36 })))).toBeLessThan(u(modelo(S({ rej: 'colihue', dCan: 24 })))); expect(modelo(corrige(S({ rej: 'colihue', dCan: 18, nieve: 1.5 }))).rev.every(r => r.u <= 1)).toBe(true);
});
it('nieve a un solo lado: sin nieve no aparece, crece con ella, los pilares la quitan y el momento equilibra', () => {
  const v = (x: Partial<Estado>, id: string) => modelo(S({ pend: 28, col: 0, ...x })).rev.find(r => r.id == id)?.u; for (const id of ['cabn', 'aron']) { expect(v({ nieve: 0 }, id)).toBeUndefined(); expect(v({ nieve: .5, col: 4 }, id)).toBeUndefined(); expect(v({ nieve: 2 }, id)!).toBeGreaterThan(v({ nieve: 1 }, id)!) }
  expect(v({ nieve: 1 }, 'aron')!).toBeGreaterThan(v({ nieve: 1 }, 'aro')!);
});
