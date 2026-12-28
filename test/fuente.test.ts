import { beforeEach, expect, it, vi } from 'vitest';
import { calcula as calculaI, DEF, materiales } from '../src/instal/calculo';
import { FUE, Fuente, calorDe, conFuente, fuenteDe } from '../src/calor/fuente';
import { gasto } from '../src/calor/calculo';
import { decide, obraCalor, otras } from '../src/calor/datos';
import { instalDe } from '../src/instal/guardado';
let M: Map<string, string>; beforeEach(() => { M = new Map(); vi.stubGlobal('localStorage', { getItem: (k: string) => M.get(k) ?? null, setItem: (k: string, v: string) => { M.set(k, v) }, removeItem: (k: string) => { M.delete(k) } }) });
const pon = (k: string, v: unknown) => M.set(k, JSON.stringify(v)), lee = (k: string) => JSON.parse(M.get(k)!);
it('lo guardado antes: manda lo marcado en Calefacción y después la estufa', () => { expect(fuenteDe('R')).toBeNull(); pon('instal', { casa: 'R', est: 'lena', por: { D: { est: 'pellet' } } }); expect([fuenteDe('R'), fuenteDe('D'), fuenteDe('Y')]).toEqual(['lena', 'pellet', null]); pon('calor', { casa: 'R', hace: ['masa', 'rusa', 'bomba'] }); expect(fuenteDe('R')).toBe('rusa'); pon('calor', { casa: 'R', fu: 'lena', hace: ['bomba'] }); expect(fuenteDe('R')).toBe('lena'); for (const x of [{ casa: 'R', fu: 'constructor', hace: 4 }, { casa: 'R', fu: 'geo', hace: [] }, 7]) { pon('calor', x); expect(fuenteDe('R')).toBe('lena') } });
it('cambiar de fuente conserva los apoyos', () => { expect(conFuente(['rusa', 'aire', 'losa'], 'rusa', 'bomba')).toEqual(['bomba', 'aire', 'losa']); expect(conFuente(['bomba', 'aire'], 'bomba', 'lena')).toEqual(['aire']); expect(conFuente(['bomba'], 'lena', 'pellet')).toEqual(['bomba']) });
it('se decide desde otra página sin tocar las demás casas', () => {
  decide('M', 'rusa'); expect(lee('calor')).toMatchObject({ casa: 'M', fu: 'rusa', hace: ['rusa'], por: {} }); expect(lee('calor').dentro.p[0].s).toBe('rusa'); expect(obraCalor('M')!.ca.rusa).toBeGreaterThan(0); expect(obraCalor('R')).toBeNull();
  pon('calor', { casa: 'D', fu: 'lena', hace: ['aire'], clima: { a: 1 }, por: { M: { fu: 'rusa', hace: ['rusa'] } } }); decide('M', 'pellet'); const g = lee('calor'); expect([g.casa, g.fu, g.hace, g.por.M.fu, g.por.M.hace]).toEqual(['D', 'lena', ['aire'], 'pellet', []]); expect(calorDe('M').clima).toEqual({ a: 1 }); expect(otras(g, 'M')).toMatchObject({ D: { fu: 'lena' } });
});
it('la estufa y la leña de instalaciones siguen la decisión', () => { pon('instal', { casa: 'R', est: 'lena', m3: 6 }); expect(instalDe('R')).toMatchObject({ est: 'lena', m3: 6 }); pon('calor', { casa: 'R', fu: 'bomba', hace: ['bomba'] }); expect(instalDe('R')).toMatchObject({ est: 'bomba', m3: 0 }); pon('calor', { casa: 'R', fu: 'rusa', hace: ['rusa'] }); expect(instalDe('R')).toMatchObject({ est: 'rusa', m3: 6 }) });
it('cada fuente compra y consume lo suyo', () => {
  const K = { piso: 36, alto: 4, dorm: 1, banos: 1, inc: 35, redondo: false, calor: 3200, lat: -39.3 }, r = (est: string) => { const S = { ...structuredClone(DEF), est }, D = calculaI(S, K); return { D, l: materiales(S, K, D).flatMap(g => g.i).map(x => x.nom) } };
  for (const f of Object.keys(FUE) as Fuente[]) { const { D, l } = r(f); expect(l.some(x => /^Cañón/.test(x)), f).toBe(f == 'lena'); expect(l.some(x => /^Estufa/.test(x)), f).toBe(f == 'lena' || f == 'pellet'); expect(D.eq.some(x => x.k == 'bcalor'), f).toBe(f == 'bomba' || f == 'geo'); expect(D.m3 > 0, f).toBe(!['bomba', 'geo', 'no'].includes(f)); expect(gasto(f, 1000)[0]).toBeGreaterThan(0) }
  expect(r('bomba').D.Wh - r('no').D.Wh).toBe(12 * 1200); expect(gasto('bomba', 2700)[0]).toBeCloseTo(1000, 6);
});
