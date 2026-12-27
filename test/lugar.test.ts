import { expect, it } from 'vitest';
import { coordenadas, lee as leeSitios } from '../src/lugar/buscador';
import { Malla, P, aBorde, aLocal, aMapa, altura, area, buscar, caida, cerco, dentro, ejes, entra, esquinas, gradiente, horasSol, horizonte, horizonteLejano, delante, luz, mancha, manchas, mejorFrente, sombraLado, perimetro, rayo, revisa, rumbo, separados, solCasa, ubica } from '../src/lugar/calculo';
import { largoDia, radiacion, sol } from '../src/confort/calculo';
const Q: P[] = [[0, 0], [100, 0], [100, 80], [0, 80]], cero = Array(72).fill(0), nada = () => 0, malla = (z: (x: number, y: number) => number): Malla => { const n = 61, paso = 6, x0 = -130, y0 = -140; return { n, paso, x0, y0, z: Array.from({ length: n * n }, (_, k) => z(x0 + k % n * paso, y0 + Math.floor(k / n) * paso)) } };
it('deslinde a mano', () => {
  expect(area(Q)).toBe(8000); expect(perimetro(Q)).toBe(360); expect(dentro(Q, [50, 40])).toBe(true); expect(dentro(Q, [150, 40])).toBe(false); expect(aBorde(Q, [50, 30])).toBe(30); expect(rayo(Q, [50, 30], 0)).toBeCloseTo(50); expect(rayo(Q, [50, 30], 90)).toBeCloseTo(50); expect(rayo(Q, [50, 30], 180)).toBeCloseTo(30);
  const o = { lat: -39.3, lon: -71.9 }, p = aMapa(o, [120, -45]), q = aLocal(o, p[0], p[1]); expect(q[0]).toBeCloseTo(120, 6); expect(q[1]).toBeCloseTo(-45, 6); expect(rumbo([0, 0], [1, 0])).toBeCloseTo(90);
});
it('pendiente bajo la casa', () => {
  const m = malla((x, y) => 100 + .1 * y); expect(altura(m, [7, 13])).toBeCloseTo(101.3); const g = gradiente(m, [50, 40]); expect(g[0]).toBeCloseTo(0); expect(g[1]).toBeCloseTo(.1);
  expect(caida(g, 180, 5, 8)).toMatchObject({ baja: 'F' }); expect(caida(g, 180, 5, 8).desn).toBeCloseTo(.8); expect(caida(g, 0, 5, 8).baja).toBe('P');
  // frente al este: mirando la casa desde el este, la derecha queda al norte, cerro arriba
  expect(ejes(90).d[1]).toBeCloseTo(1); expect(caida(g, 90, 5, 8).baja).toBe('I'); expect(caida(g, 90, 5, 8).desn).toBeCloseTo(.5); const e = esquinas([50, 40], 90, 5, 8); expect(Math.max(...e.map(p => p[0]))).toBeCloseTo(54); expect(Math.max(...e.map(p => p[1]))).toBeCloseTo(42.5);
});
it('horizonte y horas de sol', () => {
  expect(horasSol(-39.3, 172, nada).horas).toBeCloseTo(largoDia(-39.3, 172), 0); const h = horizonteLejano((_, y) => y > 1000 ? 600 : 0); expect(h[0]).toBeGreaterThan(29); expect(h[36]).toBe(0);
  const arb = horizonte(malla(() => 100), cero, Q, [50, 40], 15); expect(arb(0)).toBeCloseTo(Math.atan2(13.5, 40) * 180 / Math.PI, 1); expect(horasSol(-39.3, 172, arb).horas).toBeLessThan(horasSol(-39.3, 172, nada).horas);
  expect(radiacion(-39.3, 172, 0, 54, () => 90).E).toBeLessThan(radiacion(-39.3, 172, 0, 54).E * .3); expect(radiacion(-39.3, 172, 0, 54, nada).E).toBeCloseTo(radiacion(-39.3, 172, 0, 54).E, 9);
});
it('mejor lugar: evita la ladera y respeta el retiro', () => {
  const m = malla(x => 100 + (x > 50 ? .4 * (x - 50) : 0)), l = buscar(m, cero, Q, -39.3, { w: 5, l: 8, retiro: 5, arb: 0, acc: null }); expect(l[0].p[0]).toBeLessThan(40); expect(l[0].pend).toBeLessThan(.02); l.forEach(x => expect(aBorde(Q, x.p)).toBeGreaterThanOrEqual(5 + Math.hypot(5, 8) / 2)); const s = separados(l, 15); expect(s.length).toBe(3); expect(Math.hypot(s[0].p[0] - s[1].p[0], s[0].p[1] - s[1].p[1])).toBeGreaterThanOrEqual(15);
  expect(buscar(m, cero, [[0, 0], [8, 0], [8, 8], [0, 8]], -39.3, { w: 5, l: 8, retiro: 5, arb: 0, acc: null })).toEqual([]);
});
it('frente al sol: norte en el sur, sur en el norte', () => { const s = [{ t: 'muro' as const, az: 0, inc: 90, area: 12, vid: 4, pta: 0 }]; expect(mejorFrente(s, -39.3, [0, 0], 5, 8, nada)).toBe(0); expect(mejorFrente(s, 42, [0, 0], 5, 8, nada)).toBe(180) });
it('la luz entra por la ventana que mira al sol', () => {
  const v = sol(-39.3, 172, 12).v, n = solCasa(v, 0), w = { x: 0, y: 0, n: [0, -1] as P, w: 1, z: 1, h: 1 }, q = mancha(w, n, [-3, 3, 0, 8]), alt = Math.asin(v[2]); expect(n[1]).toBeLessThan(0);
  expect(Math.min(...q.map(p => p[1]))).toBeCloseTo(1 / Math.tan(alt), 1); expect(Math.max(...q.map(p => p[1]))).toBeCloseTo(2 / Math.tan(alt), 1); expect(mancha(w, solCasa(v, 180), [-3, 3, 0, 8])).toEqual([]);
});
it('equipos: respeta distancias y avisa', () => {
  const m = malla((_, y) => 100 + .08 * y), k = { c: [50, 40] as P, az: 0, w: 5, l: 8, alto: 5 }, o = { arb: 0, torre: 10 }, e: any = { poz: [50, 70] }; for (const q of ['pan', 'gen', 'fos', 'eol'] as const) { e[q] = ubica(q, m, cero, Q, -39.3, k, e, o); expect(e[q]).not.toBeNull(); expect(dentro(Q, e[q])).toBe(true) }
  expect(e.fos[1]).toBeLessThan(40); expect(e.gen[1]).toBeLessThan(40); expect(revisa(Q, m, k, e, { retiro: 5, torre: 10 }).filter(r => !r.ok)).toEqual([]);
  expect(revisa(Q, m, k, { fos: [50, 60], poz: [55, 65], gen: [54, 40], tom: [10, 10], tur: [10, 60] }, { retiro: 5, torre: 10 }).filter(r => !r.ok).length).toBe(4);
});
it('cerco de quila', () => { const c = cerco(103, 1.8, 3); expect(c.L).toBe(100); expect(c.n).toBe(4000); expect(c.varas).toBeCloseTo(7200); expect(c.postes).toBe(51); expect(c.trav).toBe(300) });
it('huerta, gallinero y compost en el terreno', () => {
  const m = malla((_, y) => 100 + .05 * y), D: P[] = [[0, 0], [100, 0], [100, 80], [0, 80]], k = { c: [50, 40] as P, az: 0, w: 5, l: 8, alto: 5 }, o = { arb: 0, torre: 10 }, e: any = { poz: [50, 70], fos: [50, 20] };
  for (const q of ['est', 'hue', 'inv', 'gal', 'com', 'len'] as const) { e[q] = ubica(q, m, cero, D, -39.3, k, e, o); expect(e[q], q).not.toBeNull(); expect(dentro(D, e[q])).toBe(true) }
  const d = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]); expect(d(e.gal, e.poz)).toBeGreaterThanOrEqual(20); expect(d(e.com, e.poz)).toBeGreaterThanOrEqual(20); expect(d(e.hue, e.inv)).toBeGreaterThan(8); expect(revisa(D, m, k, e, { retiro: 5, torre: 10 }).filter(x => !x.ok && !/estanque/.test(x.t))).toEqual([]);
  e.gal = [50, 60]; expect(revisa(D, m, k, e, { retiro: 5, torre: 10 }).some(x => !x.ok && /pozo/.test(x.t))).toBe(true);
});
it('buscador de lugares', () => {
  expect(coordenadas('-39.3012, -71.9034')).toEqual([-39.3012, -71.9034]); expect(coordenadas('(-39.3 -71.9)')).toEqual([-39.3, -71.9]); expect(coordenadas('Ruta 199')).toBeNull(); expect(coordenadas('95, 10')).toBeNull();
  const f = (p: object, c = [-71.7, -39.1]) => ({ properties: p, geometry: { coordinates: c } }), r = leeSitios({ features: [f({ name: 'Lago Caburgua', osm_key: 'natural', osm_value: 'lake', city: 'Pucón', state: 'Araucanía', extent: [-71.8, -39.05, -71.7, -39.2] }), f({ name: 'Lago Caburgua', osm_key: 'natural', osm_value: 'lake', city: 'Pucón', state: 'Araucanía' }), f({}), { x: 1 }, f({ name: 'X' }, [])] });
  expect(r).toHaveLength(1); expect(r[0].det).toBe('Lago, Pucón, Araucanía'); expect(r[0].caja).toEqual([-39.2, -71.8, -39.05, -71.7]); expect(leeSitios(null)).toEqual([]);
});
it('alero: tapa el sol alto y deja el bajo; la cuenta da lo mismo que a mano', () => {
  const w = { x: 0, y: 0, n: [0, -1] as P, w: 1, z: 1, h: 1 }, al: [number, number, number][] = [[-20, .1, 2.1], [20, .1, 2.1], [20, -.7, 2.1], [-20, -.7, 2.1]], t = delante(w, [al]), s = (g: number): [number, number, number] => [0, -Math.cos(g * Math.PI / 180), Math.sin(g * Math.PI / 180)]; expect(t.length).toBe(2); expect(delante(w, [[[0, .2, 0], [1, .2, 0], [1, .2, 3]]])).toEqual([]);
  for (const g of [10, 30, 45, 55, 75]) expect(luz(w, s(g), t, 2, 400)).toBeCloseTo(1 - Math.min(1, Math.max(0, (.6 * Math.tan(g * Math.PI / 180) - .1))), 1); expect(luz(w, s(80), t)).toBe(0);
  const area = (l: P[][]) => l.reduce((a, q) => a + Math.abs(q.reduce((x, p, i) => { const r = q[(i + 1) % q.length]; return x + p[0] * r[1] - r[0] * p[1] }, 0)) / 2, 0), caja: [number, number, number, number] = [-3, 3, 0, 9], libre = area(manchas(w, s(40), caja)); expect(area(manchas(w, s(40), caja, t))).toBeCloseTo(libre * luz(w, s(40), t, 2, 400), 1);
  expect(area(manchas(w, s(20), caja, [], [{ a: [-3, 20], b: [3, 20], h: 2.4 }]))).toBeCloseTo(area(manchas(w, s(20), caja)), 5); expect(area(manchas(w, s(20), caja, [], [{ a: [-3, 1], b: [3, 1], h: 2.4 }]))).toBe(0); expect(area(manchas(w, s(20), caja, [], [{ a: [0, 1], b: [3, 1], h: 2.4 }]))).toBeCloseTo(area(manchas(w, s(20), caja)) / 2, 0);
  const L = sombraLado([w], [al]), f = L(0)!; expect(L(90)).toBeUndefined(); expect(f(0, 75)).toBeLessThan(f(0, 30)); const sup = [{ t: 'muro' as const, az: 0, inc: 90, area: 9, vid: 1, pta: 0 }], e = (d: number, l?: typeof L) => entra(sup, -39.3, d, 0, nada, .75, l); expect(e(172, L) / e(172)).toBeGreaterThan(e(355, L) / e(355)); expect(e(355, L)).toBeLessThan(e(355));
});
