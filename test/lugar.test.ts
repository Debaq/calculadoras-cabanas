import { expect, it } from 'vitest';
import { coordenadas, lee as leeSitios } from '../src/lugar/buscador';
import { Eq, Equipos, Malla, P, Suyo, aBorde, aparta, equiposDe, ordena, reune, aLocal, acerca, aMapa, altura, area, buscar, caida, cerco, conCasas, dentro, dist, ejes, entra, entreCasas, esquinas, gradiente, horasSol, horizonte, horizonteLejano, delante, luz, mancha, manchas, mejorFrente, parea, pegadas, sigue, sombraLado, perimetro, rayo, revisa, rumbo, separacion, separados, solCasa, ubica } from '../src/lugar/calculo';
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
it('varias casas: separación, sombra, lugar libre y avisos', () => {
  const m = malla((_, y) => 100 + .08 * y), k = (x: number, y: number, az = 0, redonda = false) => ({ c: [x, y] as P, az, w: 6, l: redonda ? 6 : 8, alto: 5, redonda }), a = k(50, 40);
  expect(separacion(a, k(60, 40))).toBeCloseTo(4); expect(separacion(a, k(60, 40, 90))).toBeCloseTo(3); expect(separacion(a, k(60, 40, 0, true))).toBeCloseTo(4, 1); expect(separacion(a, k(63, 52))).toBeCloseTo(Math.hypot(7, 4)); expect(separacion(a, k(52, 41, 45))).toBeLessThan(-1); expect(separacion({ ...a, w: 1, l: 20 }, { ...a, w: 1, l: 20, az: 90 })).toBeLessThan(-1);
  const t = conCasas(nada, m, [50, 28], [a]); expect(t(0)).toBeGreaterThan(20); expect(t(180)).toBe(0); expect(conCasas(nada, m, [50, 28])(0)).toBe(0);
  const o = { w: 6, l: 8, retiro: 5, arb: 0, acc: null }, l = buscar(m, cero, Q, -39.3, { ...o, otras: [a], sep: 6 }); expect(l.length).toBeGreaterThan(5); expect(l.length).toBeLessThan(buscar(m, cero, Q, -39.3, o).length); l.forEach(x => expect(separacion(a, { ...a, c: x.p, az: 45 })).toBeGreaterThanOrEqual(6));
  const dos = { retiro: 5, torre: 10, t: 'la casa 1', sep: 6 }, mal = (x: P, e = {}) => revisa(Q, m, a, e, { ...dos, otras: [{ ...k(...x), t: 'la casa 2' }] }).filter(r => !r.ok).map(r => r.t);
  expect(mal([70, 40])).toEqual([]); expect(mal([58, 40])[0]).toMatch(/casa 1 y la casa 2 hay 2 m/); expect(mal([52, 40])[0]).toMatch(/se montan/); expect(mal([98, 40])[0]).toMatch(/^La casa 2 se sale/);
  expect(mal([70, 40], { gen: [78, 40] })[0]).toMatch(/generador .* de la casa 2/); expect(mal([70, 15], { fos: [50, 25] })[0]).toMatch(/nivel de la casa 2/);
  const e: any = {}, otras = [k(66, 40), k(34, 40)]; for (const q of ['pan', 'gen', 'fos', 'hue', 'gal'] as const) { e[q] = ubica(q, m, cero, Q, -39.3, a, e, { arb: 0, torre: 10, otras }); expect(e[q], q).not.toBeNull(); for (const x of otras) expect(dist(e[q], x.c)).toBeGreaterThan(8) }
});
it('acercar: deja los metros pedidos de muro a muro, sin girar y por el lado en que está', () => {
  const m = malla(() => 100), o = { c: [50, 40] as P, az: 20, w: 6, l: 8, alto: 5 }; for (const redonda of [false, true]) for (const az of [20, 65, 110]) for (const c of [[75, 45], [30, 20], [50, 40]] as P[]) for (const d of [.1, 1, 2.5, 8]) { const k = { c, az, w: 5, l: 5, alto: 4, redonda }, q = acerca(k, o, d)!; expect(separacion({ ...k, c: q }, o)).toBeCloseTo(d, 3); if (dist(c, o.c) > 1) expect(rumbo(o.c, q)).toBeCloseTo(rumbo(o.c, c), 3) }
  const k = { c: [75, 45] as P, az: 0, w: 5, l: 5, alto: 4 }; expect(acerca(k, o, 2, p => p.c[0] < 50)![0]).toBeLessThan(50); expect(acerca(k, o, 2, () => false)).toBeNull();
  const mal = (cer: number | null) => revisa(Q, m, { ...k, c: acerca(k, o, 2)!, cer }, {}, { retiro: 5, torre: 10, sep: 6, otras: [{ ...o, t: 'la casa 2' }] }).filter(x => !x.ok).length; expect(mal(null)).toBe(1); expect(mal(2)).toBe(0); expect(mal(4)).toBe(1);
});
it('las pareadas siguen a la que se mueve o gira, como un bloque', () => {
  const a = { c: [50, 40] as P, az: 20, w: 6, l: 8, alto: 5 }, b = { ...a, w: 4, c: parea(a, 4, 8, 1) }, d = { ...b, w: 5, c: parea(b, 5, 8, 1) }, x = { ...a, c: [90, 40] as P }; expect(pegadas([a, b, d, x, null], 0)).toEqual([1, 2]); expect(pegadas([a, b, d, x], 3)).toEqual([]);
  for (const az of [20, 21, 110, 0, 359]) { const n = { ...a, c: [30, 55] as P, az }, m = [b, d].map(k => ({ ...k, ...sigue(k, a, n) })); expect(m[0].az).toBeCloseTo(az, 9); expect(dist(m[0].c, parea(n, 4, 8, 1))).toBeCloseTo(0, 9); expect(dist(m[1].c, parea(m[0], 5, 8, 1))).toBeCloseTo(0, 9); expect(pegadas([n, ...m], 2).sort()).toEqual([0, 1]) }
});
it('casas pareadas: se tocan sin montarse, con los frentes alineados y a cualquier distancia pedida', () => {
  const m = malla(() => 100); for (const az of [0, 37, 90, 215]) for (const l of [1, -1] as const) { const a = { c: [50, 40] as P, az, w: 6, l: 8, alto: 5 }, b = { ...a, w: 4, l: 10, c: parea(a, 4, 10, l) }; expect(separacion(a, b)).toBeCloseTo(0, 6); const fr = (k: typeof a) => { const { f } = ejes(az); return k.c[0] * f[0] + k.c[1] * f[1] + k.l / 2 }; expect(fr(b)).toBeCloseTo(fr(a), 6);
    for (const sep of [0, 2, 6]) { const r = revisa(Q, m, a, {}, { retiro: 5, torre: 10, t: 'la casa 1', sep, otras: [{ ...b, t: 'la casa 2' }] }); expect(r.filter(x => !x.ok)).toEqual([]); expect(r.some(x => /pareadas/.test(x.t))).toBe(true) } }
  const a = { c: [50, 40] as P, az: 0, w: 6, l: 8, alto: 5 }, b = { ...a, c: [59, 40] as P }, mal = (sep: number) => revisa(Q, m, a, {}, { retiro: 5, torre: 10, sep, otras: [{ ...b, t: 'la casa 2' }] }).filter(x => !x.ok).length; expect(mal(6)).toBe(1); expect(mal(3)).toBe(0); expect(mal(0)).toBe(0);
  const t = entreCasas(nada, m, a.c, [{ ...a, c: parea(a, 6, 8, 1) }]); expect(t(270)).toBeCloseTo(Math.atan2(4, 3) * 180 / Math.PI, 3); expect(t(0)).toBe(0); expect(t(90)).toBe(0); expect(t(180)).toBe(0);
});
it('equipos comunes y de una sola casa', () => {
  const u = (): Suyo => ({ suyo: [], pro: {} }), us = [u(), u()], com: Equipos = { fos: [50, 10], pan: [30, 30], emp: [10, 10], acc: [0, 0] };
  expect(equiposDe(com, us[0])).toEqual(com); expect(aparta(com, us, 1, 'fos')).toEqual(['fos']); us[1].pro.fos = [70, 10]; expect(equiposDe(com, us[0]).fos).toEqual([50, 10]); expect(equiposDe(com, us[1])).toEqual({ ...com, fos: [70, 10] });
  expect(aparta(com, us, 0, 'fos')).toEqual([]); expect(com.fos).toBeUndefined(); expect(us[0].pro.fos).toEqual([50, 10]); reune(com, us, 0, 'fos'); expect(com.fos).toEqual([50, 10]); expect(us[0]).toEqual(u());
  // la electricidad se aparta completa: el empalme común no llega a la casa que tiene paneles propios
  expect(aparta(com, us, 1, 'luz').sort()).toEqual(['emp', 'pan']); us[1].pro.pan = [80, 30]; const e = equiposDe(com, us[1]); expect(e.emp).toBeUndefined(); expect(e.pan).toEqual([80, 30]); expect(e.acc).toEqual([0, 0]);
  // al quedar una sola casa todo vuelve a ser común, con lo suyo
  const una = [us[1]]; ordena(com, una); expect(com).toEqual({ acc: [0, 0], fos: [70, 10], pan: [80, 30] }); expect(una[0]).toEqual(u());
});
it('avisos con equipos de cada casa', () => {
  const m = malla((_, y) => 100 + .08 * y), a = { c: [50, 60] as P, az: 0, w: 5, l: 8, alto: 5 }, b = { ...a, c: [80, 20] as P, t: 'la casa 2' }, o = { retiro: 5, torre: 10, t: 'la casa 1', otras: [b], sep: 6 }, com: Equipos = { fos: [50, 40], poz: [20, 75] }, t = (pro?: Suyo[]) => revisa(Q, m, a, com, { ...o, pro }).filter(x => !x.ok).map(x => x.t);
  expect(t().join()).toMatch(/fosa queda casi al nivel de la casa 2/); expect(t([{ suyo: [], pro: {} }, { suyo: ['fos'], pro: { fos: [80, 7] } }]).join()).toBe(''); expect(t([{ suyo: [], pro: {} }, { suyo: ['fos', 'poz'], pro: { fos: [80, 7], poz: [80, 12] } }])).toEqual(['Entre la fosa de la casa 2 y el pozo de la casa 2 hay 5 m. El mínimo es 20 m.']);
  const mas: [Eq, P][] = [['fos', [50, 45]]], p = ubica('fos', m, cero, Q, -39.3, a, {}, { arb: 0, torre: 10, sirve: [], mas })!; expect(p).not.toBeNull(); expect(dist(p, mas[0][1])).toBeGreaterThanOrEqual(4);
});
