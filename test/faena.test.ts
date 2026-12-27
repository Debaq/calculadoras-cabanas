import { describe, expect, it } from 'vitest';
import { CASAS9, K, arma } from '../src/elige/casas';
import { ajusta, cortes, cuando, espera, faltan, horas, listas, materiales, medidas, ritmo, sana } from '../src/faena/calculo';
import { ficha } from '../src/faena/pasos';
import { Datos, aDia, programa, tareas } from '../src/obra/calculo';
import { DEF, base, deCasa, sana as sanaObra } from '../src/obra/datos';
const KS = Object.keys(CASAS9) as K[], D = (k: K, i = 0) => { const a = arma(k, CASAS9[k].mods[i].s); return { a, d: deCasa(k, a.K, base(k, a.S)) } }, HU = { llu: 1, hue: 10, inv: 8, gal: 3, mal: 12, com: 2, fru: 3, len: 2 }, CA = Object.fromEntries(['trombe', 'agua', 'aire', 'inver', 'piso', 'cohete', 'chica', 'rusa', 'campana', 'cocina', 'masa', 'tubos', 'serp', 'losa', 'bomba', 'geo'].map(k => [k, 2]));
const ESC: Datos = { k: 'E', n: 'x', tipo: 'Escalera o terraza', piso: 0, muro: 0, techo: 0, vanos: 0, banos: 0, dorm: 0, apoyos: 4, losa: 0, kg: 100, kgF: 100, ter: 10, pel: 5, bar: 6 };
describe('modo obra', () => {
  it('toda etapa de toda casa trae pasos, herramientas y revisión', () => { const l = [ESC, ...KS.flatMap(k => CASAS9[k].mods.map((_, i) => ({ ...D(k, i).d, hu: HU, ca: CA })))]; for (const d of l) for (const t of tareas(d)) { const f = ficha(t.id, d); expect(f.p.length, `${d.tipo} ${t.id}`).toBeGreaterThan(2); expect(f.h.length, t.id).toBeGreaterThan(0); expect(f.r.length, t.id).toBeGreaterThan(1); expect(f.r.length).toBeLessThan(10) } });
  it('las etapas de estructura traen cortes o materiales de la casa', () => { for (const k of KS) { const { a, d } = D(k); for (const t of tareas(d)) if (['pil', 'losa', 'remo', 'mont', 'corte', 'piso', 'est', 'muro', 'techo', 'van', 'pint'].includes(t.id)) expect(cortes(t.id, a.M.piezas, () => '').length + materiales(t.id, a.mat).length, `${k} ${t.id}`).toBeGreaterThan(0) } });
  it('ninguna pieza cortada se queda sin etapa', () => { for (const k of KS) CASAS9[k].mods.forEach((m, i) => { const { a, d } = D(k, i), ids = tareas(d).map(t => t.id), re = a.M.piezas.filter((p: any) => !ids.some(t => cortes(t, [p], () => '').length)).map((p: any) => p.nom); expect([...new Set(re)], `${k} ${m.id}`).toEqual([]) }) });
  it('junta los cortes iguales sin perder ninguno', () => { const c = cortes('piso', [{ nom: 'Viga de piso', s: '2x6', n: 3, l: 2 }, { nom: 'Viga de piso', s: '2x6', n: 2, l: 2 }, { nom: 'Cabio', s: '2x6', n: 9, l: 3 }], () => ''); expect(c).toHaveLength(1); expect(c[0].n).toBe(5) });
  it('ofrece solo lo que ya se puede empezar', () => { const { d } = D('R', 1), P = programa({ ...DEF, ini: '2027-10-04' }, d); expect(listas(P, []).map(t => t.id)).toEqual(['faena']); expect(listas(P, ['faena'])[0].id).toBe('pil'); const m = P.T.find(t => t.id == 'muro')!; expect(faltan(P, m, ['faena']).map(t => t.id)).toEqual(['piso']); expect(listas(P, P.T.map(t => t.id))).toEqual([]) });
  it('el hormigón espera desde el día en que se terminó', () => { const { d } = D('R', 1), P = programa({ ...DEF, ini: '2027-10-04' }, d), p = P.T.find(t => t.id == 'piso')!, h = { pil: { ok: [], n: [], fin: '2027-10-10' } }; expect(espera(P, p, h, aDia('2027-10-12'))).toBe(aDia('2027-10-17')); expect(espera(P, p, h, aDia('2027-10-17'))).toBeNull(); expect(cuando(p, p.fin + 2)).toMatch(/Atrasada 2 días/); expect(cuando(p, p.ini - 1)).toMatch(/Adelantada/) });
  it('limpia bitácoras dañadas', () => { expect(sana(null)).toEqual({}); expect(sana({ R: { pil: { ok: ['p1', 'x', 5], n: [{ f: '2027-01-02', t: 'a' }, { f: 'z', t: 'b' }, null], fin: 'ayer' } }, __x: 3, 'a b': {} })).toEqual({ R: { pil: { ok: ['p1'], n: [{ f: '2027-01-02', t: 'a' }] } } }); expect(sanaObra({ gente: 99, hecho: ['a', 3] })).toMatchObject({ gente: 12, hecho: ['a'] }) });
});
describe('horas reales', () => {
  it('compara, ajusta lo que falta y no vuelve a ajustar', () => {
    const d = D('R').d, S = { ...DEF, casa: 'R' }, P = programa(S, d), [a, b, c] = P.T, h = (x: number) => ({ ok: [], n: [], hr: [{ f: '2026-12-01', p: 2, h: x / 2 }] }), B = { [a.id]: h(a.hh * 1.5), [b.id]: h(b.hh * 1.5), [c.id]: h(5) }, hecho = [a.id, b.id], m = medidas(P, hecho, B); expect(m.length).toBe(2); expect(ritmo(m)).toBeCloseTo(1.5, 9);
    const r = ajusta(P, hecho, B, {}), Q = programa({ ...S, r }, d); expect(Q.T.find(t => t.id == c.id)!.hh / c.hh).toBeCloseTo(1.5, 1); expect(horas(B[a.id]) / Q.T.find(t => t.id == a.id)!.hh).toBeCloseTo(1, 2); expect(ritmo(medidas(Q, hecho, B))).toBeCloseTo(1, 2); expect(ritmo([])).toBe(1);
  });
  it('limpia jornadas dañadas', () => { expect(sana({ R: { pil: { hr: [{ f: '2026-12-01', p: 2, h: 7 }, { f: 'x', p: 1, h: 1 }, { f: '2026-12-01', p: 0, h: 1 }, { f: '2026-12-01', p: 1, h: 99 }, null] } } }).R.pil.hr).toEqual([{ f: '2026-12-01', p: 2, h: 7 }]) });
});
