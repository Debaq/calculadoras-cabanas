import { describe, expect, it } from 'vitest';
import { CASAS9, K, arma } from '../src/elige/casas';
import { APARTE, refe } from '../src/elige/precios';
import { CLIMAS, DEF, Est, Fuentes, compara, elige, una } from '../src/elige/calculo';
import { termica } from '../src/confort/termica';
import { base, deCasa } from '../src/obra/datos';
const F: Fuentes = { precio: () => 0, termica, datos: (k, c, S) => deCasa(k, c, base(k, S)) }, KS = Object.keys(CASAS9) as K[], S = (x: Partial<Est> = {}): Est => ({ ...DEF, ...x });
describe('comparar casas', () => {
  it('todos los materiales de todos los modelos tienen precio de referencia', () => { const f = new Set<string>(); for (const k of KS) for (const m of CASAS9[k].mods) for (const x of arma(k, m.s).mat.flatMap(g => g.i)) if (!x.own && !APARTE.test(x.nom) && !((refe(x)?.p ?? 0) > 0)) f.add(x.nom); expect([...f]).toEqual([]) });
  it('entrega nueve resultados finitos y sin errores de estructura', () => { const r = compara(S(), F); expect(r).toHaveLength(9); for (const x of r) { for (const v of [x.total, x.sem, x.lena, x.hh, x.piso]) expect(v, x.n).toBeGreaterThan(0); expect(x.sinPrecio).toEqual([]); expect(x.total).toBeCloseTo((x.mat + x.mano + x.inst) * 1.1, 0) } });
  it('las casas que se pueden alargar se acercan a los m² pedidos', () => { for (const m2 of [20, 35, 60]) for (const k of ['R', 'A', 'K', 'D', 'Y'] as K[]) { const e = elige(k, S({ m2 })), a = arma(k, e.s); expect(a.mal, k).toBe(0); expect(a.K.piso / m2, `${k} ${m2}`).toBeGreaterThan(.8); expect(a.K.piso / m2, `${k} ${m2}`).toBeLessThan(1.25) } });
  it('la nieve se calcula y no baja el costo', () => { for (const k of ['R', 'A', 'Y', 'D'] as K[]) { const e = elige(k, S({ nieve: true })); expect(arma(k, e.s).S.nieve).toBe(1.5); expect(una(k, S({ nieve: true }), F).mat, k).toBeGreaterThanOrEqual(una(k, S(), F).mat * .999) } });
  it('deja fuera lo que no se puede hacer', () => { const g = (x: Partial<Est>, k: K) => una(k, S(x), F).grupo; expect(g({}, 'B')).toBe(2); expect(g({ ter: 'bosque', plata: 1e9 }, 'B')).toBe(0); expect(g({ acc: 'cta' }, 'C')).toBe(2); expect(g({ ter: 'agua' }, 'R')).toBe(2); expect(g({ ter: 'agua', plata: 1e9 }, 'P')).toBe(0); expect(g({ mueve: true }, 'A')).toBe(2); expect(g({ plata: 1000 }, 'R')).toBe(1); expect(g({ plata: 0 }, 'R')).toBe(0) });
  it('ordena por lo que más importa dentro de cada grupo', () => { for (const [p, v] of [['costo', 'total'], ['plazo', 'sem'], ['lena', 'lena']] as const) { const r = compara(S({ prio: p, plata: 0 }), F).filter(x => x.grupo == 0); for (let i = 1; i < r.length; i++) expect(r[i][v]).toBeGreaterThanOrEqual(r[i - 1][v]) } });
  it('más gente termina antes, sin experiencia tarda más y el frío pide más leña', () => { const u = (x: Partial<Est>) => una('R', S(x), F); expect(u({ gente: 5 }).sem).toBeLessThan(u({ gente: 1 }).sem); expect(u({ exp: 'nada' }).hh).toBeCloseTo(u({}).hh * 1.5, 0); expect(u({ cli: 'arenas' }).lena).toBeGreaterThan(u({ cli: 'pucon' }).lena); expect(u({ cli: 'serena' }).lena).toBeLessThan(u({ cli: 'pucon' }).lena) });
  it('el precio de la persona manda sobre el de referencia', () => { const r = una('R', S(), { ...F, precio: x => /^Cemento/.test(x.nom) ? 1e6 : 0 }); expect(r.items.find(i => /^Cemento/.test(i.x.nom))).toMatchObject({ p: 1e6, de: 'tuyo' }) });
  it('los climas tienen doce meses y el invierno del sur', () => { for (const c of Object.values(CLIMAS)) { expect(c.T).toHaveLength(12); expect(c.H).toHaveLength(12); expect(c.T[6]).toBeLessThan(c.T[0]); expect(c.H[5]).toBeLessThan(c.H[0]) } });
});
