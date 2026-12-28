import { expect, it } from 'vitest';
import { DEF, Est, Obra, calcula, materiales } from '../src/instal/calculo';
import { origen } from '../src/comun/precios';
import { refe } from '../src/elige/precios';
import { refeIn } from '../src/instal/precios';
import { Fila, porMedida as pm } from '../src/comun/refes';
import { DEF as DEFC, Est as EstC, NOM, Sis, calcula as calculaC } from '../src/calor/calculo';
import { materiales as matC } from '../src/calor/fichas';
import { ENE, cuesta } from '../src/calor/energia';
import { refeCa } from '../src/calor/precios';
import { DEF as DEFH, Est as EstH, calcula as calculaH, materiales as matH } from '../src/huerta/calculo';
import { refeHu } from '../src/huerta/precios';
import { manual } from '../src/confort/casas';
const K: Obra = { piso: 36, alto: 4, dorm: 2, banos: 1, inc: 35, redondo: false, calor: 3200, ano: 5000, lat: -39.3 }, x = (nom: string) => refeIn({ id: '', nom, c: 1, u: '', det: '' });
it('todo lo que puede pedir la lista tiene precio de referencia', () => {
  const f = new Set<string>(); let n = 0; for (const ab of ['red', 'bomba', 'altura']) for (const ac of ['calefon', 'termo', 'no']) for (const des of ['red', 'dren', 'pozo', 'seco']) for (const pers of [1, 4, 12]) for (const src of ['red', 'solar']) for (const est of ['lena', 'pellet', 'gas', 'paraf', 'elec', 'no']) for (const kwe of [4, 12]) {
    const S: Est = { ...structuredClone(DEF), ab, ac, des, pers, src, est, kwe, fhid: 'si', feol: 'si', fgen: 'si', curvas: 2, lemp: 20 * pers }; S.art = { ino: 1, lav: 1, duc: 1, tin: 1, lvp: 1, lvd: 1, rie: 1 }; for (const i of materiales(S, K, calcula(S, K)).flatMap(g => g.i)) { n++; const p = refeIn(i)?.p ?? 0; if (!(p > 0 && Number.isFinite(p))) f.add(i.nom) } }
  expect([...f]).toEqual([]); expect(n).toBeGreaterThan(5000);
});
const porMedida = (F: Fila[], v: number) => pm(F, v, '28-12-2026');
it('precio por medida', () => { expect(porMedida([[10, 100, 'so'], [20, 200]], 10)).toMatchObject({ p: 100, l: 'Sodimac' }); expect(porMedida([[10, 100, 'so'], [20, 200]], 15)).toMatchObject({ p: 150, l: '' }); expect(porMedida([[10, 100], [20, 200]], 5).p).toBe(100); expect(porMedida([[10, 100], [20, 200]], 30).p).toBe(300) });
it('lee miles, decimales y no confunde nombres', () => { expect(x('Estanque de agua de 1000 L')).toEqual({ p: 159990, l: 'Sodimac', f: '28-12-2026' }); expect(x('Estanque de agua de 1.000 L')!.p).toBe(159990); expect(x('Cable libre de halógenos de 1,5 mm²')!.p).toBe(277); expect(x('Cable de 10 mm² de la turbina a las baterías')!.p).toBe(1800); expect(x('Inodoro seco compostero')!.p).toBe(350000); expect(x('Doble cañón de 10" en tramos de 1 m')!.p).toBe(30000) });
it('cada referencia dice que es estimativa, el lugar y la fecha', () => { const y = (nom: string) => refe({ id: '', nom, c: 1, u: '', det: '' })!; expect(origen(x('Enchufe doble de 10/16 A')!)).toBe('Precio estimativo: Sodimac, 28-12-2026'); expect(origen(x('Ducha')!)).toBe('Precio estimativo: cálculo propio, no de tienda, 28-12-2026'); expect(origen(y('Container de 20 pies'))).toBe('Precio estimativo: vendedores de containers, 26-12-2026'); expect(origen(y('Cemento'))).toMatch(/Sodimac, 26-12/) });
it('calefacción y huerta también tienen precio para todo', () => {
  const f = new Set<string>(); let n = 0; const ve = (l: { i: { nom: string }[] }[], g: typeof refeCa) => { for (const i of l.flatMap(g => g.i)) { n++; const p = g(i as never)?.p ?? 0; if (!(p > 0 && Number.isFinite(p))) f.add(i.nom) } };
  for (const [w, l] of [[4, 5], [8, 10]]) for (const apoyo of ['terreno', 'ventilado'] as const) for (const mat of ['hormigon', 'ladrillo', 'adobe', 'piedra']) for (const v of [0, 1]) { const S: EstC = { ...structuredClone(DEFC), casa: 'M', mat, vid: v ? 'dvh' : 'simple', sel: v ? 'selec' : 'negro', cub: v ? 'alv' : 'poli', hace: Object.keys(NOM) as Sis[] }; ve(matC(S, calculaC(S, { K: { ...manual(l, w, 2.5, [3, 3, 2, 1]), apoyo } as never, H: w * 30, Umuro: .5, Uven: 2.8, gven: .75, Te: -4, lat: -39.3 })), refeCa) }
  for (const pers of [1, 4, 12]) for (const cub of ['poli', 'alv']) for (const par of ['tabla', 'quila']) for (const nieve of [.5, 3]) { const S = { ...structuredClone(DEFH), pers, cub, par, nieve, gal: 12, frut: 4 } as EstH; for (const k in S.hace) (S.hace as any)[k] = true; ve(matH(S, calculaH(S, { n: '', aTecho: 80, techo: 'liso', lena: 8 })), refeHu) }
  expect([...f]).toEqual([]); expect(n).toBeGreaterThan(2000);
});
it('costo al año de cada energía', () => { expect(cuesta('lena', 2.8 * 450)).toBe(65000); expect(cuesta('pellet', 15 * 4.8 * .87)).toBe(5000); expect(cuesta('elec', 1000)).toBe(270000); expect(cuesta('bomba', 2700)).toBe(270000); expect(cuesta('gas', 45 * 12.8 * .8)).toBe(92000); expect(cuesta('paraf', 5500 / .622)).toBe(1386000); expect(cuesta('no', 5000)).toBe(0); for (const e of Object.values(ENE)) expect(origen(e.r)).toMatch(/^Precio estimativo: .+, .*2026$/) });
