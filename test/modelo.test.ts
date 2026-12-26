import { describe, expect, it } from 'vitest';
import { DEF, Estado, MODELOS, completa, corrige, materiales, modelo } from '../src/domo/modelo';
import { CORTES } from '../src/domo/geometria';
const S = (x: Partial<Estado>) => completa({ ...DEF, ...x });
describe('modelos de partida', () => {
  for (const m of MODELOS) it(m.n, () => {
    const s = S(m.s), M = modelo(s), mt = materiales(s, M);
    console.log(m.n, 'uso', M.uMax.toFixed(2), 'N', M.N[M.kMax].toFixed(2), 'H', M.H.toFixed(2), 'casa', M.casa | 0, 'levPil', M.levPil.toFixed(1), 'suelo', M.uSuelo?.toFixed(2), 'prof', M.prof.toFixed(2), 'cort', M.cortadas, 'kW', (M.calor.w / 1000).toFixed(1), M.rev.map(r => r.nom + ' ' + r.u.toFixed(2)).join('; '), '\n  ' + M.av.map(a => a.n + ': ' + a.t).join('\n  '));
    expect(M.av.filter(a => a.n == 'error')).toEqual([]);
    mt.forEach(g => g.i.forEach(i => { expect(Number.isFinite(i.c)).toBe(true); expect(i.nom).not.toMatch(/undefined|NaN/); expect(i.det).not.toMatch(/undefined|NaN|Infinity/) }));
    const ids = mt.flatMap(g => g.i.map(i => i.id)); expect(new Set(ids).size).toBe(ids.length);
    expect(M.pesos.reduce((a, x) => a + x[1], 0)).toBeCloseTo(M.casa);
  });
});
it('más nieve exige más, y el volumen crece con el cubo', () => {
  expect(modelo(S({ nieve: 3 })).uMax).toBeGreaterThan(modelo(S({ nieve: .5 })).uMax);
  expect(modelo(S({ D: 12, V: 4, K: 6 })).g.vol / modelo(S({ D: 6, V: 4, K: 6 })).g.vol).toBeCloseTo(8, 6);
});
it('la carga vertical total es el peso más la nieve', () => {
  const a = modelo(S({ nieve: 0, viento: 0 })), kg = a.g.barras.reduce((s, b) => s + b.l, 0) * (a.kgBarras / a.g.barras.reduce((s, b) => s + b.l, 0) / 1.03) + a.g.area * (1 + .5 + .5);
  expect(a.V).toBeCloseTo(kg * .00981, 4);
});
it('corregir resuelve lo que puede y no rompe nada en un barrido de medidas', () => {
  for (const V of [2, 3, 4]) for (const [K] of CORTES[V]) for (const D of [3, 6, 10]) for (const sec of ['T25.4-1.5', '2x4']) {
    const s = corrige(S({ V, K, D, sec, nieve: 1.5, cub: sec == '2x4' ? 'teja' : 'membrana', muro: D == 3 ? .8 : 0 })), M = modelo(s);
    expect(Number.isFinite(M.uMax)).toBe(true); expect(M.rev.filter(r => r.u > 1).map(r => `${V} ${K} ${D} ${sec} ${r.nom} ${r.u}`)).toEqual([]);
  }
}, 60000);
