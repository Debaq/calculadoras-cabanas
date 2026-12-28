import { expect, it } from 'vitest';
import { Cosa, altoDe, aCosa, aOrilla, banda, bultos, camina, corrige, estorba, libre, mira, planta, porSombra, revisaCosas, sanaCosas, sanaNiv, simplifica } from '../src/lugar/cosas';
import { Malla, P, altura, area, buscar, entreCasas } from '../src/lugar/calculo';
const malla = (g: (x: number, y: number) => number): Malla => { const n = 41, paso = 5, x0 = -50, y0 = -60; return { n, paso, x0, y0, z: Array.from({ length: n * n }, (_, i) => g(x0 + i % n * paso, y0 + Math.floor(i / n) * paso)) } };
const c = (o: Partial<Cosa>): Cosa => ({ t: 'roca', n: 'Roca 1', p: [[0, 0]], w: [], an: 4, la: 10, al: 6, az: 0, ...o }), rio = c({ t: 'agua', n: 'Cauce 1', p: [[0, 0], [100, 0]], w: [2, 6], al: 0 }), k = { c: [50, 40] as P, az: 0, w: 6, l: 8, alto: 5, t: 'la casa' };
it('cauce con ancho distinto en cada punto', () => {
  expect(area(banda(rio.p, rio.w))).toBeCloseTo(400, 6); expect(aOrilla(rio, [50, 10])).toBeCloseTo(8, 6); expect(aOrilla(rio, [50, 1])).toBeCloseTo(-1, 6); expect(aOrilla(rio, [110, 0])).toBeCloseTo(7, 6);
  expect(area(banda([[0, 0], [10, 0], [10, 10]], [2, 2, 2]))).toBeCloseTo(40, 1); expect(banda([[0, 0]], [2])).toEqual([]); for (const a of [[0, 0], [30, 5], [60, -10], [10, -30]] as P[]) expect(banda([[0, 0], a, [80, 0]], [2, 2, 2]).flat().every(isFinite)).toBe(true);
});
it('roca girada y árbol: distancia y sombra', () => {
  expect(aCosa(c({}), [7, 0])).toBeCloseTo(5, 6); expect(aCosa(c({}), [0, 7])).toBeCloseTo(2, 6); expect(aCosa(c({ az: 90 }), [7, 0])).toBeCloseTo(2, 6); expect(aCosa(c({}), [0, 0])).toBeCloseTo(-2, 6); expect(area(planta(c({ az: 33 })))).toBeCloseTo(40, 6);
  const m = malla(() => 100), t = entreCasas(() => 0, m, [0, -20], bultos([c({}), c({ t: 'arbol', p: [[30, -20]], an: 10, al: 26 }), rio])); expect(t(0)).toBeCloseTo(Math.atan2(5, 15) * 180 / Math.PI, 3); expect(t(90)).toBeCloseTo(45, 0); expect(t(180)).toBe(0);
});
it('el mejor lugar respeta agua, roca y copas', () => {
  const m = malla(() => 100), Q: P[] = [[0, -30], [100, -30], [100, 60], [0, 60]], l = [rio, c({ p: [[50, 40]], an: 20, la: 20 })], b = buscar(m, Array(72).fill(0), Q, -39.3, { w: 5, l: 8, retiro: 5, arb: 0, acc: null, no: (p, r) => estorba(l, p, r, 10) }); expect(b.length).toBeGreaterThan(5); const r = Math.hypot(5, 8) / 2;
  for (const x of b) { expect(aOrilla(rio, x.p)).toBeGreaterThanOrEqual(r + 10); expect(aCosa(l[1], x.p)).toBeGreaterThanOrEqual(r + 1) }
});
it('ángulos del celular a metros', () => {
  // parado y con la cámara al frente mira al horizonte; acostado boca arriba mira al suelo
  expect(mira(90, 0, true)).toBeCloseTo(0, 6); expect(mira(0, 0, true)).toBeCloseTo(-90, 6); expect(mira(120, 0, true)).toBeCloseTo(30, 6); expect(mira(60, 0, true)).toBeCloseTo(-30, 6); expect(mira(0, 90, true)).toBeCloseTo(0, 6); expect(mira(25, 60, false)).toBeCloseTo(25, 6);
  const a = altoDe(20, 45, -5); expect(a.h).toBeCloseTo(20 + 20 * Math.tan(5 * Math.PI / 180), 6); expect(a.e).toBeCloseTo(.78, 1); expect(altoDe(30, -2, 0, false).h).toBeCloseTo(-1.048, 2); expect(porSombra(12, 1.5, .9)).toBeCloseTo(20, 9);
});
it('las alturas medidas corrigen el relieve cerca y no lejos', () => {
  const m = malla(x => 100 + .1 * x), l = [{ p: [10, 0] as P, z: 0 }, { p: [31, 3] as P, z: 5 }, { p: [52, -7] as P, z: 1.5 }], q = corrige(m, l), z = (p: P) => altura(q, p) - altura(q, [10, 0]); expect(z([31, 3])).toBeCloseTo(5, 1); expect(z([52, -7])).toBeCloseTo(1.5, 1); expect(altura(q, [31, 80])).toBeCloseTo(altura(m, [31, 80]), 2); expect(m.z[0]).toBe(95); expect(corrige(m, l.slice(0, 1))).toBe(m); expect(q.z.every(isFinite)).toBe(true);
  // dos medidas que se contradicen en el mismo punto no rompen nada
  expect(corrige(m, [l[0], l[1], { p: [31, 3], z: 9 }]).z.every(v => v > 50 && v < 200)).toBe(true);
});
it('recorrido con GPS: descarta lecturas malas y quita el zigzag', () => {
  const l = Array.from({ length: 60 }, (_, i): [P, number] => [[i, i % 2 ? .8 : -.8], 4]); l.splice(30, 0, [[30, 90], 60]); const p = camina(l); expect(p.length).toBeLessThan(6); expect(p.every(x => Math.abs(x[1]) < 2)).toBe(true); expect(simplifica([[0, 0], [5, .1], [10, 0], [10, 10]], 1)).toEqual([0, 2, 3]); expect(camina([])).toEqual([]);
});
it('avisos', () => {
  const m = malla((_, y) => 100 + (y > 20 ? 3 : 0)), t = (l: Cosa[], kk = k, e: any[] = []) => revisaCosas(l, m, [kk], e, 10); expect(t([rio])).toEqual([{ ok: true, t: 'La casa queda 3 m más arriba que Cauce 1.' }]);
  expect(t([rio], { ...k, c: [50, 10] }).map(x => x.t).join()).toMatch(/menos que los 10 m.*casi al nivel/); expect(t([rio], { ...k, c: [50, 0] })[0].t).toMatch(/encima/); expect(libre(k, c({ p: [[50, 40]], an: 1, la: 1 }))).toBeLessThan(0);
  expect(t([c({ t: 'arbol', n: 'Coigüe', p: [[70, 40]], an: 6, al: 30 })])[0].t).toBe('Si cae, Coigüe alcanza a la casa: mide 30 m y está a 15 m. Hazlo revisar.'); expect(t([c({ t: 'arbol', p: [[95, 40]], an: 6, al: 30 })])).toEqual([]);
  expect(t([rio], k, [{ k: 'fos', p: [50, 12], n: 'la fosa' }, { k: 'tom', p: [50, 0], n: 'la toma' }]).filter(x => !x.ok).map(x => x.t)).toEqual(['La fosa queda a 10 m de Cauce 1. Déjala a 20 m o más, igual que del pozo.']);
});
it('lo dañado no entra', () => {
  expect(sanaCosas([{ t: 'constructor', p: [[0, 0]] }, { t: 'roca' }, null, { t: 'agua', p: [[0, 0], 'x', [1, 1]], w: ['a'] }, { t: 'arbol', p: [[1, 2]], al: 1e9, n: 5 }])).toMatchObject([{ t: 'agua', p: [[0, 0], [1, 1]], w: [2, 2] }, { t: 'arbol', al: 120, n: '5' }]); expect(sanaCosas('x')).toEqual([]); expect(sanaNiv([{ p: [0, 0], z: 2 }, { p: [1, 1], z: 5 }, { p: 1 }]).map(x => x.z)).toEqual([0, 3]);
});
