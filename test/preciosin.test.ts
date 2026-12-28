import { expect, it } from 'vitest';
import { DEF, Est, Obra, calcula, materiales } from '../src/instal/calculo';
import { porMedida, refeIn } from '../src/instal/precios';
const K: Obra = { piso: 36, alto: 4, dorm: 2, banos: 1, inc: 35, redondo: false, calor: 3200, lat: -39.3 }, x = (nom: string) => refeIn({ id: '', nom, c: 1, u: '', det: '' });
it('todo lo que puede pedir la lista tiene precio de referencia', () => {
  const f = new Set<string>(); let n = 0; for (const ab of ['red', 'bomba', 'altura']) for (const ac of ['calefon', 'termo', 'no']) for (const des of ['red', 'dren', 'pozo', 'seco']) for (const pers of [1, 4, 12]) for (const src of ['red', 'solar']) for (const est of ['lena', 'pellet', 'no']) for (const kwe of [4, 12]) {
    const S: Est = { ...structuredClone(DEF), ab, ac, des, pers, src, est, kwe, fhid: 'si', feol: 'si', fgen: 'si', curvas: 2, lemp: 20 * pers }; S.art = { ino: 1, lav: 1, duc: 1, tin: 1, lvp: 1, lvd: 1, rie: 1 }; for (const i of materiales(S, K, calcula(S, K)).flatMap(g => g.i)) { n++; const p = refeIn(i)?.p ?? 0; if (!(p > 0 && Number.isFinite(p))) f.add(i.nom) } }
  expect([...f]).toEqual([]); expect(n).toBeGreaterThan(5000);
});
it('precio por medida', () => { expect(porMedida([[10, 100, 't'], [20, 200]], 10)).toEqual({ p: 100, t: true }); expect(porMedida([[10, 100, 't'], [20, 200]], 15)).toEqual({ p: 150, t: false }); expect(porMedida([[10, 100], [20, 200]], 5).p).toBe(100); expect(porMedida([[10, 100], [20, 200]], 30).p).toBe(300) });
it('lee miles, decimales y no confunde nombres', () => { expect(x('Estanque de agua de 1000 L')).toEqual({ p: 159990, t: true }); expect(x('Estanque de agua de 1.000 L')!.p).toBe(159990); expect(x('Cable libre de halógenos de 1,5 mm²')!.p).toBe(277); expect(x('Cable de 10 mm² de la turbina a las baterías')!.p).toBe(1800); expect(x('Inodoro seco compostero')!.p).toBe(350000); expect(x('Doble cañón de 10" en tramos de 1 m')!.p).toBe(30000) });
