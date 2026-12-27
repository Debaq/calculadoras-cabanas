import { describe, expect, it } from 'vitest';
import { SIE, ZONA, cuando, heladas, meses, porLat } from '../src/huerta/siembra';
import { CUL, DEF, Est, calcula, lugarDe, supuesto } from '../src/huerta/calculo';
/** Matriz de labores de cultivos por macro zonas, Odepa, mayo de 2017: cultivo, zona, meses de siembra (s) o trasplante (t) y meses de cosecha. */
const ODEPA = [
  'papa arica 8 8 s 11 11', 'papa osorno 10 11 s 3 4', 'lechuga arica 6 6 t 9 10', 'lechuga serena 4 4 t 6 6',
  'lechuga santiago 12 1 t 2 3', 'lechuga angeles 6 6 t 9 9', 'lechuga osorno 8 8 s 12 12', 'acelga arica 4 5 s 9 10',
  'acelga santiago 2 2 t 4 8', 'acelga angeles 2 2 s 5 7', 'acelga osorno 9 10 t 11 6', 'zanahoria serena 3 3 s 7 8',
  'zanahoria santiago 1 1 s 4 9', 'zanahoria angeles 9 9 s 1 2', 'zanahoria osorno 9 9 s 12 12', 'cebolla arica 4 5 t 9 10',
  'cebolla serena 9 9 t 2 3', 'cebolla santiago 9 10 t 2 3', 'cebolla angeles 9 9 s 1 3', 'ajo serena 2 3 s 11 11',
  'ajo santiago 3 3 s 11 12', 'ajo osorno 4 4 s 1 2', 'haba serena 4 4 s 10 10', 'haba santiago 5 5 s 9 9',
  'haba angeles 9 9 s 1 1', 'arveja arica 7 8 s 2 3', 'arveja santiago 5 6 s 9 10', 'arveja angeles 7 8 s 10 11',
  'poroto arica 5 5 s 9 9', 'poroto serena 9 11 s 4 4', 'poroto angeles 9 9 s 10 12', 'repollo arica 4 5 s 9 10',
  'repollo serena 5 5 s 8 8', 'repollo santiago 1 2 t 5 6', 'repollo osorno 9 10 t 2 2', 'betarraga arica 3 4 s 9 10',
  'betarraga santiago 1 1 s 4 5', 'betarraga angeles 1 1 s 4 6', 'zapallo arica 8 9 s 12 12', 'zapallo santiago 9 10 s 3 4',
  'zapallito arica 3 5 t 9 10', 'zapallito serena 10 10 t 12 1', 'zapallito santiago 9 9 t 12 1', 'zapallito angeles 7 8 t 10 11',
  'tomate arica 3 4 t 6 11', 'tomate serena 10 10 t 1 2', 'tomate santiago 10 10 t 1 2', 'tomate angeles 10 10 t 1 2',
  'pimenton arica 2 4 t 9 10', 'pimenton santiago 10 10 t 2 3', 'pepino arica 4 5 t 9 10', 'pepino santiago 10 10 t 1 2',
];
const M = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], van = (a: number, b: number) => M.filter(m => a <= b ? m >= a - 1 && m <= b - 1 : m >= a - 1 || m <= b - 1), K = { n: '', aTecho: 50, techo: 'liso', lena: 8 }, S = (x: Partial<Est> = {}): Est => ({ ...structuredClone(DEF), ...x });
describe('calendario por zona', () => {
  it('calza con la matriz de Odepa en nueve de cada diez casos', () => { let s = 0, c = 0; for (const f of ODEPA) { const [k, z, a, b, t, i, j] = f.split(' '), R = meses(k, ZONA[z]), al = t == 't' ? SIE[k].al ?? 0 : 0; if (van(+a, +b).some(m => R.s[(m - al + 12) % 12])) s++; if (van(+i, +j).some(m => R.c[m])) c++ } expect(ODEPA.length).toBe(52); expect(s).toBeGreaterThanOrEqual(47); expect(c).toBeGreaterThanOrEqual(47) });
  it('todo cultivo tiene datos y todo mes de siembra llega a cosecha', () => { expect(Object.keys(SIE).sort()).toEqual(Object.keys(CUL).sort()); for (const z of Object.values(ZONA)) { expect([z.tm.length, z.hel.length]).toEqual([12, 12]); for (const k in SIE) { const r = meses(k, z, CUL[k].inv); expect(r.c.includes(true)).toBe(r.s.includes(true)) } } });
  it('lo sensible no se siembra en mes con heladas, y más frío da menos meses', () => { for (const z of Object.values(ZONA)) for (const k of ['poroto', 'zapallo', 'zapallito']) meses(k, z).s.forEach((x, m) => { if (x) expect(heladas(z)[m]).toBe(z.hel[m] == .3) }); const n = (z: string) => Object.keys(SIE).filter(k => meses(k, ZONA[z]).s.includes(true)).length; expect(n('arenas')).toBeLessThan(n('coyhaique')); expect(n('coyhaique')).toBeLessThan(n('pucon')) });
  it('el invernadero adelanta y permite lo que afuera no madura', () => { expect(meses('tomate', ZONA.osorno, true).s.filter(Boolean).length).toBeGreaterThan(meses('tomate', ZONA.osorno).s.filter(Boolean).length); const x = cuando([{ id: 'poroto', n: 'Poroto' }], ZONA.coyhaique)[0]; expect(x.s.includes(true)).toBe(false); expect(x.plas).toBe(true) });
  it('lo que no madura no ocupa terreno', () => { const a = calcula(S(), K), b = calcula(S({ zona: 'arenas' }), K); expect(b.aHue).toBeLessThan(a.aHue); expect(b.cul.some(x => x.id == 'papa')).toBe(false); expect(b.sie.length).toBe(a.sie.length); expect(a.cul.length).toBe(a.sie.length) });
  it('hemisferio norte: medio año corrido', () => { const a = meses('papa', porLat(-39.28)), b = meses('papa', porLat(39.28)); expect(b.s).toEqual(M.map(m => a.s[(m + 6) % 12])) });
  it('manda el clima bajado; sin temperatura, la latitud; sin clima, la zona', () => { const c = { ...supuesto(1000, -33), tm: Array(12).fill(12) }; expect(lugarDe(S({ clima: c })).tm[0]).toBe(12); expect(lugarDe(S({ clima: supuesto(1000, -33) })).tm).toEqual(ZONA.santiago.tm); expect(lugarDe(S({ zona: 'arica' })).tm).toBe(ZONA.arica.tm); expect(calcula(S({ zona: 'x' }), K).L).toBe(ZONA.pucon) });
});
