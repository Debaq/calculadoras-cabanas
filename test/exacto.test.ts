import { expect, it } from 'vitest';
import { P, aLocal, aMapa, area, dist } from '../src/lugar/calculo';
import { Cota, aUtm, alLado, angulo, cambiaLado, convergencia, corre, cruza, deUtm, dosMedidas, escala, husoDe, lista, numero, polar, punto, puntas, renumera, rumboDe } from '../src/lugar/exacto';
const C: P[] = [[0, 0], [0, 40], [30, 40], [30, 0]];
it('UTM: punto conocido, ida y vuelta y huso', () => {
  const t = aUtm(-33.4372, -70.6506); expect(t.h).toBe(19); expect(husoDe(-73)).toBe(18); const c = aUtm(-40, -69); expect(c.e).toBeCloseTo(5e5, 3); // en el meridiano central el norte es el arco por 0,9996
  expect(1e7 - c.n).toBeCloseTo(4429529.030 * .9996, 1); for (const [a, o] of [[-18.4, -70.3], [-39.28, -71.95], [-42.48, -73.76], [-54.9, -67.6], [40, -3]]) { const [x, y] = deUtm(aUtm(a, o)); expect(x).toBeCloseTo(a, 7); expect(y).toBeCloseTo(o, 7) } const [x, y] = deUtm(aUtm(-39.3, -71.9, 18)); expect(x).toBeCloseTo(-39.3, 7); expect(y).toBeCloseTo(-71.9, 7);
});
it('metros del mapa contra UTM: menos de 5 mm en 100 m', () => {
  for (const lat of [-20, -39.3, -53]) { const o = { lat, lon: -71.9 }, k = (() => { const a = aUtm(lat, -71.9), b = aUtm(...aMapa(o, [.5, 0]), a.h); return Math.hypot(a.e - b.e, a.n - b.n) / .5 })(); for (const q of [[100, 0], [0, 100], [-70, 70]] as P[]) { const a = aUtm(lat, -71.9), b = aUtm(...aMapa(o, q), a.h); expect(Math.abs(Math.hypot(a.e - b.e, a.n - b.n) / k - Math.hypot(...q))).toBeLessThan(.005); const v = aLocal(o, ...aMapa(o, q)); expect(dist(v, q)).toBeLessThan(1e-6) } } expect(escala(0)[0]).toBeCloseTo(111319.5, 0); expect(escala(-39.3)[1]).toBeGreaterThan(111000);
});
it('convergencia: cero en el centro del huso y con signo al alejarse', () => { expect(convergencia(-39, -69)).toBeCloseTo(0, 5); expect(convergencia(-39.3, -71.9)).toBeCloseTo(-(-2.9) * Math.sin(-39.3 * Math.PI / 180), 1) });
it('números y rumbos como vienen en los planos', () => {
  for (const [t, v] of [['5.650.123,45', 5650123.45], ['5,650,123.45', 5650123.45], ['5650123.45', 5650123.45], ['35,2', 35.2], ['5.650.123', 5650123], ['-39.3', -39.3]] as const) expect(numero(t)).toBeCloseTo(v, 6); expect(numero('x')).toBeNaN();
  for (const [t, v] of [['87,5', 87.5], ["87°30'", 87.5], ["N 45°30' E", 45.5], ['N10W', 350], ['s 10 o', 190], ["S 20°15'36\" E", 159.74], ['-10', 350], ['360', 0]] as const) expect(rumboDe(t)).toBeCloseTo(v, 6); for (const t of ['', 'N 95 E', 'abc', '9999']) expect(rumboDe(t)).toBeNull();
});
it('lee puntos en cada formato', () => {
  const g: [number, number] = [-39.3012, -71.9034], u = aUtm(...g), cerca = (t: string) => { const p = punto(t, u.h); expect(p, t).not.toBeNull(); expect(p![0]).toBeCloseTo(g[0], 5); expect(p![1]).toBeCloseTo(g[1], 5) }, e = u.e.toFixed(2), n = u.n.toFixed(2), miles = (x: string) => x.replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.');
  for (const t of ['-39.3012, -71.9034', '-39.3012,-71.9034', '-71.9034 -39.3012', '-39,3012 -71,9034', `V1 ${e} ${n}`, `1 ${e} ${n} 312.40`, `${n},${e}`, `${e}\t${n}`, `A) ${miles(e)}  ${miles(n)}`, `39°18'4.32"S 71°54'12.24"W`, `71° 54' 12,24" O, 39° 18' 4,32" S`]) cerca(t); for (const t of ['1 2', '35,2 87', 'hola', '99.5 200.1']) expect(punto(t, 18)).toBeNull();
});
it('lista pegada y KML, sin repetir el cierre', () => {
  const r = lista('Vértice  Este  Norte\nV1 249000 5645000\nV2 249100 5645000\nnota 3\nV3 249100 5645080\nV1 249000 5645000', 19); expect(r.p.length).toBe(3); expect(r.malas).toEqual(['nota 3']); const o = { lat: r.p[0][0], lon: r.p[0][1] }; expect(area(r.p.map(p => aLocal(o, ...p)))).toBeCloseTo(4000, -1);
  expect(lista('<kml><coordinates>-71.9,-39.3,0 </coordinates><coordinates>\n-71.9,-39.3,0 -71.8,-39.3,0 -71.8,-39.2,0 -71.9,-39.3,0</coordinates></kml>', 19).p).toEqual([[-39.3, -71.9], [-39.3, -71.8], [-39.2, -71.8]]);
});
it('puntos por medidas', () => {
  expect(polar([1, 1], 10, 90)[0]).toBeCloseTo(11); const p = dosMedidas([0, 0], 5, [10, 0], Math.sqrt(65), true)!; expect(p[0]).toBeCloseTo(3); expect(p[1]).toBeCloseTo(4); expect(dosMedidas([0, 0], 5, [10, 0], Math.sqrt(65), false)![1]).toBeCloseTo(-4); expect(dosMedidas([0, 0], 2, [10, 0], 3, true)).toBeNull(); expect(dosMedidas([0, 0], 2, [0, 0], 2, true)).toBeNull();
  const d = cambiaLado(C, 0, 50, 0); expect(d[1][1]).toBeCloseTo(50); expect(dist(d[1], d[2])).toBeCloseTo(30); expect(dist(d[2], d[3])).toBeCloseTo(40); for (const x of [C, [...C].reverse()]) for (let i = 0; i < 4; i++) expect(angulo(x, i)).toBeCloseTo(90); expect(cruza(C)).toBe(false); expect(cruza([C[0], C[2], C[1], C[3]])).toBe(true);
});
it('la casa queda a las distancias pedidas de dos lados', () => { for (const d of [C, [...C].reverse()]) { const k: P[] = [[10, 10], [16, 10], [16, 18], [10, 18]], lado = (x: number) => d.findIndex((a, i) => a[0] == x && d[(i + 1) % 4][0] == x), s = d.findIndex((a, i) => a[1] == 0 && d[(i + 1) % 4][1] == 0); expect(alLado(d, lado(0), k).m).toBeCloseTo(10); const t = corre(d, k, [{ i: lado(0), m: 3 }, { i: s, m: 5.25 }])!; expect(t[0]).toBeCloseTo(-7); expect(t[1]).toBeCloseTo(-4.75); expect(corre(d, k, [{ i: lado(0), m: 3 }, { i: lado(30), m: 3 }])).toBeNull(); expect(corre(d, k, [{ i: lado(30), m: 4 }])![0]).toBeCloseTo(10) } });
it('las cotas siguen a lo que miden', () => {
  const c: Cota = [{ a: 'c0', p: [5, 5] }, { a: 'l0', p: [0, 5] }]; expect(puntas(c, C, () => [12, 20])).toEqual([[12, 20], [0, 20]]); expect(puntas(c, C, () => null)[0]).toEqual([5, 5]); const q: Cota[] = [[{ a: 'd2', p: [1, 1] }, { a: 'l3', p: [2, 2] }]];
  expect(renumera(q, 'd', 1, 1)[0].map(x => x.a)).toEqual(['d3', 'l4']); expect(renumera(q, 'd', 2, -1)[0].map(x => x.a)).toEqual(['', 'l2']); expect(renumera(q, 'c', 0, -1)).toEqual(q); expect(renumera([[{ a: 'c1:2', p: [0, 0] }, { a: 'e-1:fos', p: [0, 0] }]], 'c', 0, -1)[0].map(x => x.a)).toEqual(['c0:2', 'e-1:fos']);
});
