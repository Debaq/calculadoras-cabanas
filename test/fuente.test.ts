import { manual } from '../src/confort/casas';
import { beforeEach, expect, it, vi } from 'vitest';
import { calcula as calculaI, DEF, materiales } from '../src/instal/calculo';
import { FUE, Fuente, calorDe, conFuente, fuenteDe, quema } from '../src/calor/fuente';
import { anual, calcula as calculaC, gasto } from '../src/calor/calculo';
import { ambiente, decide, deCasa, faltaDe, lenaDe, obraCalor, otras } from '../src/calor/datos';
import { instalDe, obraDe } from '../src/instal/guardado';
let M: Map<string, string>; beforeEach(() => { M = new Map(); vi.stubGlobal('localStorage', { getItem: (k: string) => M.get(k) ?? null, setItem: (k: string, v: string) => { M.set(k, v) }, removeItem: (k: string) => { M.delete(k) } }) });
const pon = (k: string, v: unknown) => M.set(k, JSON.stringify(v)), lee = (k: string) => JSON.parse(M.get(k)!);
it('lo guardado antes: manda lo marcado en Calefacción y después la estufa', () => { expect(fuenteDe('R')).toBeNull(); pon('instal', { casa: 'R', est: 'lena', por: { D: { est: 'pellet' } } }); expect([fuenteDe('R'), fuenteDe('D'), fuenteDe('Y')]).toEqual(['lena', 'pellet', null]); pon('calor', { casa: 'R', hace: ['masa', 'rusa', 'bomba'] }); expect(fuenteDe('R')).toBe('rusa'); pon('calor', { casa: 'R', fu: 'lena', hace: ['bomba'] }); expect(fuenteDe('R')).toBe('lena'); for (const x of [{ casa: 'R', fu: 'constructor', hace: 4 }, { casa: 'R', fu: 'geo', hace: [] }, 7]) { pon('calor', x); expect(fuenteDe('R')).toBe('lena') } });
it('cambiar de fuente conserva los apoyos', () => { expect(conFuente(['rusa', 'aire', 'losa'], 'rusa', 'bomba')).toEqual(['bomba', 'aire', 'losa']); expect(conFuente(['bomba', 'aire'], 'bomba', 'lena')).toEqual(['aire']); expect(conFuente(['bomba'], 'lena', 'pellet')).toEqual(['bomba']) });
it('se decide desde otra página sin tocar las demás casas', () => {
  decide('M', 'rusa'); expect(lee('calor')).toMatchObject({ casa: 'M', fu: 'rusa', hace: ['rusa'], por: {} }); expect(lee('calor').dentro.p[0].s).toBe('rusa'); expect(obraCalor('M')!.ca.rusa).toBeGreaterThan(0); expect(obraCalor('R')).toBeNull();
  pon('calor', { casa: 'D', fu: 'lena', hace: ['aire'], clima: { a: 1 }, por: { M: { fu: 'rusa', hace: ['rusa'] } } }); decide('M', 'pellet'); const g = lee('calor'); expect([g.casa, g.fu, g.hace, g.por.M.fu, g.por.M.hace]).toEqual(['D', 'lena', ['aire'], 'pellet', []]); expect(calorDe('M').clima).toEqual({ a: 1 }); expect(otras(g, 'M')).toMatchObject({ D: { fu: 'lena' } });
});
it('la estufa y la leña de instalaciones siguen la decisión', () => { pon('instal', { casa: 'R', est: 'lena' }); expect(instalDe('R')).toMatchObject({ est: 'lena' }); pon('calor', { casa: 'R', fu: 'bomba', hace: ['bomba'] }); expect(instalDe('R')).toMatchObject({ est: 'bomba' }); pon('calor', { casa: 'R', fu: 'rusa', hace: ['rusa'] }); expect(instalDe('R')).toMatchObject({ est: 'rusa' }) });
it('cada fuente compra y consume lo suyo', () => {
  const K = { piso: 36, alto: 4, dorm: 1, banos: 1, inc: 35, redondo: false, calor: 3200, ano: 5000, lat: -39.3 }, r = (est: string) => { const S = { ...structuredClone(DEF), est }, D = calculaI(S, K); return { D, l: materiales(S, K, D).flatMap(g => g.i).map(x => x.nom) } };
  for (const f of Object.keys(FUE) as Fuente[]) { const { D, l } = r(f); expect(l.some(x => /^Cañón/.test(x)), f).toBe(f == 'lena'); expect(l.some(x => /^Estufa/.test(x)), f).toBe(['lena', 'pellet', 'paraf'].includes(f)); expect(l.some(x => /^Calefactor/.test(x)), f).toBe(f == 'gas' || f == 'elec'); expect(D.eq.some(x => x.k == 'bcalor'), f).toBe(f == 'bomba' || f == 'geo'); expect(D.m3 > 0, f).toBe(quema(f)); expect([D.ano, D.uni]).toEqual(gasto(f, 5000)); expect(gasto(f, 1000)[0]).toBeGreaterThan(0) }
  expect(r('bomba').D.Wh - r('no').D.Wh).toBe(12 * 1200); expect(gasto('bomba', 2700)[0]).toBeCloseTo(1000, 6);
});
it('la leña al año es una sola cifra en toda la app', () => {
  const K = manual(8, 6, 2.5, [3, 3, 2, 1]); expect(lenaDe('M', K)).toBeNull(); decide('M', 'rusa'); const S = deCasa('M'), y = anual(calculaC(S, ambiente(S)).bS), o = obraDe('M', K), D = calculaI({ ...structuredClone(DEF), est: 'rusa' }, o); expect(y).toBeGreaterThan(500); expect(faltaDe('M', K)).toBeCloseTo(y, 6); expect(o.ano).toBeCloseTo(y, 6); expect(D.m3).toBeCloseTo(gasto('rusa', y)[0] / 450, 6); expect(lenaDe('M', K)).toBeCloseTo(D.m3, 6);
  pon('calor', { ...lee('calor'), hace: ['rusa', 'aire'] }); expect(obraDe('M', K).ano).toBeLessThan(y); decide('M', 'gas'); expect(lenaDe('M', K)).toBe(0);
});
it('calefactores eléctricos: uno por circuito y la energía de medio día frío', () => { const K = { piso: 36, alto: 4, dorm: 1, banos: 1, inc: 35, redondo: false, calor: 3200, ano: 5000, lat: -39.3 }, D = calculaI({ ...structuredClone(DEF), est: 'elec' }, K), e = D.eq.find(x => x.k == 'calefe')!; expect(e.q).toBe(2); expect(e.q * e.w * e.h).toBeCloseTo(12 * 3200, 6); expect(D.circ.filter(c => /^Calefactor \d/.test(c.n))).toHaveLength(2) });
